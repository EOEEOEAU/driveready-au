/**
 * Real-Time Local Webcam Head-Movement Tracker (100% browser-local, zero cloud upload).
 *
 * Combines:
 *   1. Native browser FaceDetector API when available (Chrome/Edge)
 *   2. Calibrated Face-Centroid + Gradient Optical-Flow Sensor Fusion (works offline on all webcams)
 *
 * Mirrored coordinates (natural selfie view):
 *   - Look UP    (pitch < -threshold) -> "rear-mirror"       (Rear-View Mirror Check)
 *   - Turn RIGHT (yaw   > +threshold) -> "blind-spot-right"  (Right Blind-Spot Head Check)
 *   - Turn LEFT  (yaw   < -threshold) -> "blind-spot-left"   (Left Mirror / Left Blind-Spot Check)
 *   - Straight                        -> "center"
 */

export type HeadLookZone =
  | "center"
  | "rear-mirror"
  | "blind-spot-right"
  | "blind-spot-left";

export type HeadSensitivity = "normal" | "high";

export interface HeadPoseReading {
  /** -1 (looking far left) to +1 (looking far right) in mirrored view */
  yaw: number;
  /** -1 (looking up at rear-view mirror) to +1 (looking down at dash) */
  pitch: number;
  zone: HeadLookZone;
  calibrated: boolean;
  confidence: number; // 0..1
}

interface NativeDetectedFace {
  boundingBox: DOMRectReadOnly;
}

interface NativeFaceDetector {
  detect(image: CanvasImageSource): Promise<NativeDetectedFace[]>;
}

declare global {
  interface Window {
    FaceDetector?: new (options?: {
      fastMode?: boolean;
      maxDetectedFaces?: number;
    }) => NativeFaceDetector;
  }
}

const PROC_W = 96;
const PROC_H = 72;

export class WebcamHeadTracker {
  private procCanvas: HTMLCanvasElement | null = null;
  private procCtx: CanvasRenderingContext2D | null = null;
  private prevGray: Float32Array | null = null;
  private nativeDetector: NativeFaceDetector | null = null;
  private nativeBusy = false;
  private lastNativeOffset: { x: number; y: number; seenAt: number } | null = null;

  // Calibration baseline
  private calibFrames = 0;
  private baseR = 160;
  private baseG = 125;
  private baseB = 105;
  private baseX = 0.5;
  private baseY = 0.46;
  private baseNativeX = 0.5;
  private baseNativeY = 0.46;
  private baseNativeW = 0.3;

  // Fused state
  private flowYaw = 0;
  private flowPitch = 0;
  private smoothYaw = 0;
  private smoothPitch = 0;
  private activeZone: HeadLookZone = "center";
  private zoneHoldFrames = 0;
  private sensitivity: HeadSensitivity = "normal";

  constructor() {
    if (typeof document !== "undefined") {
      this.procCanvas = document.createElement("canvas");
      this.procCanvas.width = PROC_W;
      this.procCanvas.height = PROC_H;
      this.procCtx = this.procCanvas.getContext("2d", {
        willReadFrequently: true,
      });
    }
    if (typeof window !== "undefined" && typeof window.FaceDetector === "function") {
      try {
        this.nativeDetector = new window.FaceDetector({
          fastMode: true,
          maxDetectedFaces: 1,
        });
      } catch {
        this.nativeDetector = null;
      }
    }
  }

  setSensitivity(mode: HeadSensitivity) {
    this.sensitivity = mode;
  }

  recenter() {
    this.calibFrames = 0;
    this.flowYaw = 0;
    this.flowPitch = 0;
    this.smoothYaw = 0;
    this.smoothPitch = 0;
    this.activeZone = "center";
    this.zoneHoldFrames = 0;
    this.prevGray = null;
    this.lastNativeOffset = null;
  }

  processFrame(video: HTMLVideoElement): HeadPoseReading {
    if (
      !this.procCanvas ||
      !this.procCtx ||
      video.readyState < 2 ||
      video.videoWidth === 0
    ) {
      return {
        yaw: 0,
        pitch: 0,
        zone: "center",
        calibrated: false,
        confidence: 0,
      };
    }

    const ctx = this.procCtx;
    // Draw mirrored horizontally so real-world right turn -> +X
    ctx.save();
    ctx.translate(PROC_W, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, PROC_W, PROC_H);
    ctx.restore();

    const frame = ctx.getImageData(0, 0, PROC_W, PROC_H);
    const data = frame.data;
    const gray = new Float32Array(PROC_W * PROC_H);

    for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
      gray[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
    }

    // Optional async native FaceDetector boost (non-blocking)
    if (this.nativeDetector && !this.nativeBusy) {
      this.nativeBusy = true;
      this.nativeDetector
        .detect(this.procCanvas)
        .then((faces) => {
          if (faces.length > 0) {
            const b = faces[0].boundingBox;
            const nx = (b.x + b.width / 2) / PROC_W;
            const ny = (b.y + b.height / 2) / PROC_H;
            const nw = Math.max(0.14, b.width / PROC_W);
            if (this.calibFrames <= 10) {
              this.baseNativeX = nx;
              this.baseNativeY = ny;
              this.baseNativeW = nw;
            }
            this.lastNativeOffset = {
              x: (nx - this.baseNativeX) / (this.baseNativeW * 0.45),
              y: (ny - this.baseNativeY) / (this.baseNativeW * 0.42),
              seenAt: performance.now(),
            };
          }
        })
        .catch(() => {
          this.nativeDetector = null;
        })
        .finally(() => {
          this.nativeBusy = false;
        });
    }

    // 1. Calibrate neutral face appearance & center over first 10 frames
    if (this.calibFrames < 10) {
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let count = 0;
      const x0 = Math.floor(PROC_W * 0.36);
      const x1 = Math.floor(PROC_W * 0.64);
      const y0 = Math.floor(PROC_H * 0.26);
      const y1 = Math.floor(PROC_H * 0.66);

      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const p = (y * PROC_W + x) * 4;
          sumR += data[p];
          sumG += data[p + 1];
          sumB += data[p + 2];
          count++;
        }
      }
      const alpha = this.calibFrames === 0 ? 1 : 0.25;
      if (count > 0) {
        this.baseR = this.baseR * (1 - alpha) + (sumR / count) * alpha;
        this.baseG = this.baseG * (1 - alpha) + (sumG / count) * alpha;
        this.baseB = this.baseB * (1 - alpha) + (sumB / count) * alpha;
      }

      const centroid = this.computeFaceCentroid(data);
      if (centroid.weight > 15) {
        this.baseX = this.baseX * (1 - alpha) + centroid.x * alpha;
        this.baseY = this.baseY * (1 - alpha) + centroid.y * alpha;
      }

      this.calibFrames++;
      this.prevGray = gray;
      return {
        yaw: 0,
        pitch: 0,
        zone: "center",
        calibrated: this.calibFrames >= 10,
        confidence: this.calibFrames / 10,
      };
    }

    // 2. Signal A: Weighted Face-Color & Skin Centroid Offset
    const centroid = this.computeFaceCentroid(data);
    const centroidYaw = clamp((centroid.x - this.baseX) * 6.8, -1, 1);
    const centroidPitch = clamp((centroid.y - this.baseY) * 7.2, -1, 1);

    // 3. Signal B: Gradient Optical Flow inside central face window
    // Catches pure in-place head rotation (turning head left/right or glancing up)
    if (this.prevGray) {
      const { vx, vy } = this.computeOpticalFlow(this.prevGray, gray);
      // Integrate flow velocity with natural spring decay toward centroid
      this.flowYaw = clamp(this.flowYaw * 0.87 + vx * 0.55, -1, 1);
      this.flowPitch = clamp(this.flowPitch * 0.86 + vy * 0.62, -1, 1);
    }
    this.prevGray = gray;

    // 4. Fuse Native FaceDetector (if fresh), Optical Flow, and Face Centroid
    let targetYaw = this.flowYaw * 0.58 + centroidYaw * 0.42;
    let targetPitch = this.flowPitch * 0.58 + centroidPitch * 0.42;

    if (
      this.lastNativeOffset &&
      performance.now() - this.lastNativeOffset.seenAt < 350
    ) {
      targetYaw =
        clamp(this.lastNativeOffset.x, -1, 1) * 0.55 + targetYaw * 0.45;
      targetPitch =
        clamp(this.lastNativeOffset.y, -1, 1) * 0.55 + targetPitch * 0.45;
    }

    // Smooth with fast response
    this.smoothYaw += (targetYaw - this.smoothYaw) * 0.36;
    this.smoothPitch += (targetPitch - this.smoothPitch) * 0.36;

    // 5. Zone classification with hysteresis
    const yawThresh = this.sensitivity === "high" ? 0.17 : 0.25;
    const pitchUpThresh = this.sensitivity === "high" ? -0.15 : -0.22;

    let candidate: HeadLookZone = "center";
    if (
      Math.abs(this.smoothYaw) >= yawThresh &&
      Math.abs(this.smoothYaw) >= Math.abs(this.smoothPitch) * 0.9
    ) {
      candidate =
        this.smoothYaw > 0 ? "blind-spot-right" : "blind-spot-left";
    } else if (this.smoothPitch <= pitchUpThresh) {
      candidate = "rear-mirror";
    }

    if (candidate === this.activeZone) {
      this.zoneHoldFrames = Math.min(20, this.zoneHoldFrames + 1);
    } else if (candidate !== "center") {
      // Require 2 consecutive frames (~90ms) to confirm head gesture
      this.zoneHoldFrames++;
      if (this.zoneHoldFrames >= 2) {
        this.activeZone = candidate;
        this.zoneHoldFrames = 0;
      }
    } else {
      // Return to center swiftly once head comes back near neutral
      if (
        Math.abs(this.smoothYaw) < yawThresh * 0.65 &&
        this.smoothPitch > pitchUpThresh * 0.65
      ) {
        this.activeZone = "center";
        this.zoneHoldFrames = 0;
      }
    }

    return {
      yaw: this.smoothYaw,
      pitch: this.smoothPitch,
      zone: this.activeZone,
      calibrated: true,
      confidence: Math.min(1, centroid.weight / 80),
    };
  }

  private computeFaceCentroid(data: Uint8ClampedArray): {
    x: number;
    y: number;
    weight: number;
  } {
    let sumX = 0;
    let sumY = 0;
    let sumW = 0;

    const x0 = Math.floor(PROC_W * 0.14);
    const x1 = Math.floor(PROC_W * 0.86);
    const y0 = Math.floor(PROC_H * 0.08);
    const y1 = Math.floor(PROC_H * 0.86);

    for (let y = y0; y < y1; y += 2) {
      const ny = y / PROC_H;
      for (let x = x0; x < x1; x += 2) {
        const nx = x / PROC_W;
        const p = (y * PROC_W + x) * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];

        // Distance to user's calibrated face color
        const dr = r - this.baseR;
        const dg = g - this.baseG;
        const db = b - this.baseB;
        const distSq = dr * dr + dg * dg + db * db;
        const colorScore = Math.exp(-distSq / (2 * 52 * 52));

        // Standard YCbCr skin-tone bonus
        const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
        const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
        const isSkin = cb >= 77 && cb <= 130 && cr >= 130 && cr <= 178 ? 1 : 0.35;

        // Soft center prior so background walls/lamps don't pull the centroid
        const dxCenter = nx - 0.5;
        const dyCenter = ny - 0.46;
        const spatialPrior = Math.exp(
          -(dxCenter * dxCenter) / 0.14 - (dyCenter * dyCenter) / 0.16
        );

        const w = colorScore * isSkin * spatialPrior;
        if (w > 0.18) {
          sumX += nx * w;
          sumY += ny * w;
          sumW += w;
        }
      }
    }

    if (sumW < 1) {
      return { x: this.baseX, y: this.baseY, weight: 0 };
    }
    return { x: sumX / sumW, y: sumY / sumW, weight: sumW };
  }

  /**
   * Horn-Schunck / Lucas-Kanade style global head velocity inside the face ROI.
   */
  private computeOpticalFlow(
    prev: Float32Array,
    curr: Float32Array
  ): { vx: number; vy: number } {
    let sIx2 = 0;
    let sIy2 = 0;
    let sIxIy = 0;
    let sIxIt = 0;
    let sIyIt = 0;

    const x0 = Math.floor(PROC_W * 0.24);
    const x1 = Math.floor(PROC_W * 0.76);
    const y0 = Math.floor(PROC_H * 0.18);
    const y1 = Math.floor(PROC_H * 0.76);

    for (let y = y0; y < y1; y += 2) {
      const row = y * PROC_W;
      for (let x = x0; x < x1; x += 2) {
        const idx = row + x;
        const ix = (curr[idx + 1] - curr[idx - 1]) * 0.5;
        const iy = (curr[idx + PROC_W] - curr[idx - PROC_W]) * 0.5;
        const it = curr[idx] - prev[idx];

        // Skip tiny sensor noise
        if (Math.abs(ix) + Math.abs(iy) < 6) continue;

        sIx2 += ix * ix;
        sIy2 += iy * iy;
        sIxIy += ix * iy;
        sIxIt += ix * it;
        sIyIt += iy * it;
      }
    }

    // Solve 2x2 regularized normal equations for average (u, v)
    const reg = 4500;
    const a = sIx2 + reg;
    const d = sIy2 + reg;
    const b = sIxIy;
    const det = a * d - b * b;
    if (Math.abs(det) < 1e-3) return { vx: 0, vy: 0 };

    const u = (-d * sIxIt + b * sIyIt) / det;
    const v = (b * sIxIt - a * sIyIt) / det;

    // Deadzone tiny jitter
    const vx = Math.abs(u) < 0.08 ? 0 : clamp(u * 0.45, -0.5, 0.5);
    const vy = Math.abs(v) < 0.08 ? 0 : clamp(v * 0.52, -0.5, 0.5);
    return { vx, vy };
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
