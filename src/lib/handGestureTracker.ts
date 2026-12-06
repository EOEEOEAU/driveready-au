"use client";

export type HandGestureCommand =
  | "neutral"
  | "accelerate" // Stone / Closed Fist
  | "left" // Left Hand raised
  | "right" // Right Hand raised
  | "stop"; // Two Hands raised

export interface HandGestureReading {
  command: HandGestureCommand;
  handsDetected: number;
  confidence: number;
  engine: "mediapipe" | "local-vision";
  debugLabel: string;
}

interface LandmarkPoint {
  x: number;
  y: number;
  z?: number;
}

interface HandLandmarkerResultLike {
  landmarks?: LandmarkPoint[][];
  handednesses?: Array<Array<{ categoryName?: string; score?: number }>>;
}

interface HandLandmarkerLike {
  detectForVideo: (
    video: HTMLVideoElement,
    timestampMs: number
  ) => HandLandmarkerResultLike;
  close?: () => void;
}

const MEDIAPIPE_VISION_CDN =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";
const MEDIAPIPE_WASM_ROOT =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const HAND_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

function dist2D(a: LandmarkPoint, b: LandmarkPoint): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

/**
 * Classifies whether a single 21-point hand landmark set is a closed fist ("Stone").
 * Compares finger tip-to-wrist distance against PIP-to-wrist distance for index, middle, ring, pinky.
 */
function isClosedFistStone(landmarks: LandmarkPoint[]): boolean {
  if (landmarks.length < 21) return false;
  const wrist = landmarks[0];
  const fingerPairs: Array<[number, number]> = [
    [8, 6], // Index tip vs PIP
    [12, 10], // Middle tip vs PIP
    [16, 14], // Ring tip vs PIP
    [20, 18], // Pinky tip vs PIP
  ];

  let curledCount = 0;
  for (const [tipIdx, pipIdx] of fingerPairs) {
    const tipD = dist2D(landmarks[tipIdx], wrist);
    const pipD = dist2D(landmarks[pipIdx], wrist);
    if (tipD < pipD * 1.14) {
      curledCount += 1;
    }
  }
  return curledCount >= 3;
}

/**
 * Browser-local Hand Gesture Driving Tracker:
 * - Stone (Closed Fist ✊)  -> Accelerate (Gas)
 * - Left Hand raised (🖐️)   -> Turn Left
 * - Right Hand raised (🖐️)  -> Turn Right
 * - Two Hands raised (✋✋)  -> Stop (Brake)
 *
 * Uses Google MediaPipe HandLandmarker (WebGL/WASM on-device) when available,
 * with a zero-dependency local canvas skin/motion zone fallback so it never blocks.
 */
export class HandGestureTracker {
  private landmarker: HandLandmarkerLike | null = null;
  private initStarted = false;
  private engine: "mediapipe" | "local-vision" = "local-vision";

  // Local canvas fallback buffers
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private baselineZones: { left: number; center: number; right: number } | null =
    null;
  private calibFrames = 0;
  private calibSums = { left: 0, center: 0, right: 0 };

  // Stability smoothing (prevents single-frame flicker)
  private history: HandGestureCommand[] = [];

  async initMediaPipe(): Promise<boolean> {
    if (this.initStarted) return this.engine === "mediapipe";
    this.initStarted = true;

    try {
      // Dynamic runtime ESM import from CDN so Next.js doesn't bundle WASM binaries
      const dynamicImport = new Function(
        "url",
        "return import(url)"
      ) as (url: string) => Promise<{
        FilesetResolver: {
          forVisionTasks: (wasmRoot: string) => Promise<unknown>;
        };
        HandLandmarker: {
          createFromOptions: (
            vision: unknown,
            opts: Record<string, unknown>
          ) => Promise<HandLandmarkerLike>;
        };
      }>;

      const visionMod = await dynamicImport(MEDIAPIPE_VISION_CDN);
      const vision = await visionMod.FilesetResolver.forVisionTasks(
        MEDIAPIPE_WASM_ROOT
      );
      this.landmarker = await visionMod.HandLandmarker.createFromOptions(
        vision,
        {
          baseOptions: {
            modelAssetPath: HAND_MODEL_URL,
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numHands: 2,
          minHandDetectionConfidence: 0.52,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        }
      );
      this.engine = "mediapipe";
      return true;
    } catch {
      // Cleanly stay on fast local vision fallback
      this.engine = "local-vision";
      return false;
    }
  }

  recalibrateFallback() {
    this.baselineZones = null;
    this.calibFrames = 0;
    this.calibSums = { left: 0, center: 0, right: 0 };
    this.history = [];
  }

  dispose() {
    try {
      this.landmarker?.close?.();
    } catch {
      // ignore
    }
    this.landmarker = null;
  }

  private stabilize(raw: HandGestureCommand): HandGestureCommand {
    this.history.push(raw);
    if (this.history.length > 3) this.history.shift();
    // Immediate priority for STOP (safety first!)
    if (raw === "stop") return "stop";
    const counts = new Map<HandGestureCommand, number>();
    for (const item of this.history) {
      counts.set(item, (counts.get(item) ?? 0) + 1);
    }
    let best: HandGestureCommand = raw;
    let bestCount = 0;
    for (const [k, v] of counts.entries()) {
      if (v > bestCount) {
        best = k;
        bestCount = v;
      }
    }
    return best;
  }

  processFrame(video: HTMLVideoElement): HandGestureReading {
    if (video.readyState < 2 || video.videoWidth === 0) {
      return {
        command: "neutral",
        handsDetected: 0,
        confidence: 0,
        engine: this.engine,
        debugLabel: "Waiting for camera...",
      };
    }

    // 1. High-accuracy 21-point MediaPipe HandLandmarker path
    if (this.landmarker && this.engine === "mediapipe") {
      try {
        const res = this.landmarker.detectForVideo(video, performance.now());
        const hands = res.landmarks ?? [];

        if (hands.length === 0) {
          const cmd = this.stabilize("neutral");
          return {
            command: cmd,
            handsDetected: 0,
            confidence: 0,
            engine: "mediapipe",
            debugLabel: "Show Stone (Gas), L/R Hand (Steer) or 2 Hands (Stop)",
          };
        }

        // TWO HANDS RAISED -> STOP (Brake!)
        if (hands.length >= 2) {
          const cmd = this.stabilize("stop");
          return {
            command: cmd,
            handsDetected: hands.length,
            confidence: 0.96,
            engine: "mediapipe",
            debugLabel: "TWO HANDS -> STOP",
          };
        }

        // SINGLE HAND: Check Stone (Closed Fist) -> ACCELERATE
        const lm = hands[0];
        if (isClosedFistStone(lm)) {
          const cmd = this.stabilize("accelerate");
          return {
            command: cmd,
            handsDetected: 1,
            confidence: 0.94,
            engine: "mediapipe",
            debugLabel: "STONE (FIST) -> ACCELERATE",
          };
        }

        // SINGLE OPEN HAND: Determine Left vs Right hand in mirrored selfie view
        // Mirror x so user's physical left hand sits on left side (< 0.5)
        const wristMirroredX = 1 - lm[0].x;
        const rawHandedness =
          res.handednesses?.[0]?.[0]?.categoryName?.toLowerCase() ?? "";

        // MediaPipe front-camera handedness is mirrored relative to selfie preview:
        // Use mirrored screen side primarily, assisted by handedness near center
        let dir: "left" | "right";
        if (wristMirroredX < 0.45) {
          dir = "left";
        } else if (wristMirroredX > 0.55) {
          dir = "right";
        } else if (rawHandedness === "right") {
          // On mirrored selfie input, MediaPipe's "Right" corresponds to user's physical Left hand
          dir = "left";
        } else if (rawHandedness === "left") {
          dir = "right";
        } else {
          dir = wristMirroredX < 0.5 ? "left" : "right";
        }

        const cmd = this.stabilize(dir);
        return {
          command: cmd,
          handsDetected: 1,
          confidence: 0.9,
          engine: "mediapipe",
          debugLabel:
            dir === "left"
              ? "LEFT HAND -> TURN LEFT"
              : "RIGHT HAND -> TURN RIGHT",
        };
      } catch {
        // Fall through to local canvas vision if WebGL context hiccups
      }
    }

    // 2. Fast Zero-Dependency Local Canvas Skin-Zone Fallback
    return this.processLocalVisionFallback(video);
  }

  private processLocalVisionFallback(
    video: HTMLVideoElement
  ): HandGestureReading {
    const W = 96;
    const H = 72;
    if (!this.canvas) {
      this.canvas = document.createElement("canvas");
      this.canvas.width = W;
      this.canvas.height = H;
      this.ctx = this.canvas.getContext("2d", { willReadFrequently: true });
    }
    if (!this.ctx) {
      return {
        command: "neutral",
        handsDetected: 0,
        confidence: 0,
        engine: "local-vision",
        debugLabel: "Camera ready",
      };
    }

    // Draw mirrored so left half of canvas = user's physical left side
    this.ctx.save();
    this.ctx.translate(W, 0);
    this.ctx.scale(-1, 1);
    this.ctx.drawImage(video, 0, 0, W, H);
    this.ctx.restore();

    const frame = this.ctx.getImageData(0, 0, W, H).data;

    let leftSkin = 0;
    let centerSkin = 0;
    let rightSkin = 0;

    // Sample upper & mid bands (avoid very bottom where chest/table sits)
    for (let y = 6; y < H - 8; y += 2) {
      for (let x = 4; x < W - 4; x += 2) {
        const i = (y * W + x) * 4;
        const r = frame[i];
        const g = frame[i + 1];
        const b = frame[i + 2];

        // YCbCr skin-tone heuristic (lighting invariant across skin tones)
        const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
        const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
        const isSkin =
          r > 55 &&
          g > 35 &&
          b > 20 &&
          cb >= 77 &&
          cb <= 127 &&
          cr >= 133 &&
          cr <= 175;

        if (!isSkin) continue;

        if (x < W * 0.34) leftSkin += 1;
        else if (x > W * 0.66) rightSkin += 1;
        else if (y > H * 0.38) centerSkin += 1; // Lower center = fist held in front
      }
    }

    // Calibrate baseline (face / room) during first 10 frames
    if (!this.baselineZones) {
      this.calibSums.left += leftSkin;
      this.calibSums.center += centerSkin;
      this.calibSums.right += rightSkin;
      this.calibFrames += 1;
      if (this.calibFrames >= 10) {
        this.baselineZones = {
          left: this.calibSums.left / 10,
          center: this.calibSums.center / 10,
          right: this.calibSums.right / 10,
        };
      }
      return {
        command: "neutral",
        handsDetected: 0,
        confidence: 0,
        engine: "local-vision",
        debugLabel: "Calibrating hands...",
      };
    }

    const dLeft = Math.max(0, leftSkin - this.baselineZones.left);
    const dCenter = Math.max(0, centerSkin - this.baselineZones.center);
    const dRight = Math.max(0, rightSkin - this.baselineZones.right);

    const sideThreshold = 26;
    const centerThreshold = 30;

    let raw: HandGestureCommand = "neutral";
    let handsDetected = 0;

    if (dLeft >= sideThreshold && dRight >= sideThreshold) {
      raw = "stop";
      handsDetected = 2;
    } else if (dLeft >= sideThreshold && dLeft > dRight * 1.35) {
      raw = "left";
      handsDetected = 1;
    } else if (dRight >= sideThreshold && dRight > dLeft * 1.35) {
      raw = "right";
      handsDetected = 1;
    } else if (dCenter >= centerThreshold) {
      raw = "accelerate";
      handsDetected = 1;
    }

    const cmd = this.stabilize(raw);
    const labels: Record<HandGestureCommand, string> = {
      neutral: "Show Stone (Gas), L/R Hand or 2 Hands",
      accelerate: "STONE -> ACCELERATE",
      left: "LEFT HAND -> TURN LEFT",
      right: "RIGHT HAND -> TURN RIGHT",
      stop: "TWO HANDS -> STOP",
    };

    return {
      command: cmd,
      handsDetected,
      confidence: handsDetected > 0 ? 0.78 : 0,
      engine: "local-vision",
      debugLabel: labels[cmd],
    };
  }
}
