"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Hand,
  Play,
  RotateCcw,
} from "lucide-react";
import {
  PdaAssessorMachine,
  PdaSnapshot,
  RoadScenarioId,
  SIM_SCENARIOS,
} from "@/lib/pdaScoring";
import { AssessorHUD, LiveTelemetry, LiveWarningAlert } from "./AssessorHUD";
import { HeadCamOverlay } from "./HeadCamOverlay";
import { HandGestureOverlay } from "./HandGestureOverlay";
import { HeadLookZone, HeadPoseReading } from "@/lib/headTracker";
import { HandGestureCommand, HandGestureReading } from "@/lib/handGestureTracker";
import { openBestCameraStream } from "@/lib/cameraHelper";
import { Button } from "@/components/ui/Button";
import { DrivingSoundEngine } from "@/lib/simAudio";

interface DrivingCanvasProps {
  scenarioId: RoadScenarioId;
  onRunComplete: (result: {
    scenarioId: RoadScenarioId;
    scenarioTitle: string;
    snapshot: PdaSnapshot;
    durationSeconds: number;
  }) => void;
  onNextScenario: () => void;
}

/**
 * Lateral road coordinates (Australian Left-Hand-Drive):
 *   -1.45  = Left kerb edge (gravel/grass)
 *   -1.00  = Centre of Left Eastbound Lane (normal cruising lane!)
 *   -0.50  = Dashed white divider between Left & Right Eastbound lanes
 *    0.00  = Centre of Right Eastbound Lane (overtaking / merge lane)
 *   +0.52  = Double Solid White Centre Dividing Line (do not cross!)
 *   +1.05  = Oncoming Traffic Lane (cars heading toward you!)
 */
const CANVAS_W = 800;
const CANVAS_H = 500;
const HORIZON_Y = 195;
const DASH_Y = 385;
const ROAD_HALF_W_BOTTOM = 440;
const ROAD_HALF_W_HORIZON = 34;

// Perspective projection: maps longitudinal distance ahead (distM: 0..170m) & lateral laneX (-1.6..+1.6) to screen (x, y, scale)
function projectPoint(
  distM: number,
  laneX: number,
  playerLaneX: number,
  curveOffset = 0
): { x: number; y: number; scale: number } | null {
  if (distM < -4 || distM > 175) return null;
  const depth = Math.max(2.5, distM + 7);
  const scale = 12 / depth; // 1.0 near bonnet, ~0.06 at horizon
  const y = HORIZON_Y + (DASH_Y - HORIZON_Y) * Math.min(1.25, scale * 1.12);
  const roadHalfW =
    ROAD_HALF_W_HORIZON +
    (ROAD_HALF_W_BOTTOM - ROAD_HALF_W_HORIZON) * Math.min(1.3, scale * 1.12);
  const relLane = laneX - playerLaneX;
  const curveShift = curveOffset * Math.pow(1 - Math.min(1, scale), 2) * 180;
  const x = CANVAS_W / 2 + (relLane / 1.55) * roadHalfW + curveShift;
  return { x, y, scale };
}

interface TurnSegment {
  id: string;
  startM: number;
  endM: number;
  direction: "left" | "right";
  curveStrength: number; // negative = bends left, positive = bends right
  maxSafeSpeedKmh: number;
  label: string;
  turnWindowSec: number;
}

interface ScenarioConfig {
  totalLengthM: number;
  baseSpeedLimit: number;
  timeLimitSec: number;
  turns: TurnSegment[];
  stopLineM?: number;
  roundaboutGiveWayM?: number;
  roundaboutExitM?: number;
  schoolStartM?: number;
  schoolEndM?: number;
  parkedVanM?: number;
  zebraCrossingM?: number;
}

function getScenarioConfig(id: RoadScenarioId): ScenarioConfig {
  switch (id) {
    case "pda-full-mock":
      return {
        totalLengthM: 640,
        baseSpeedLimit: 50,
        timeLimitSec: 95,
        turns: [
          {
            id: "mock-right-1",
            startM: 135,
            endM: 205,
            direction: "right",
            curveStrength: 1.15,
            maxSafeSpeedKmh: 36,
            label: "RIGHT TURN AFTER STOP",
            turnWindowSec: 9,
          },
          {
            id: "mock-left-2",
            startM: 278,
            endM: 350,
            direction: "left",
            curveStrength: -0.95,
            maxSafeSpeedKmh: 38,
            label: "SCHOOL ZONE LEFT BEND",
            turnWindowSec: 9,
          },
          {
            id: "mock-right-3",
            startM: 575,
            endM: 632,
            direction: "right",
            curveStrength: 1.05,
            maxSafeSpeedKmh: 38,
            label: "FINAL RIGHT TURN TO FINISH",
            turnWindowSec: 8,
          },
        ],
        stopLineM: 125,
        schoolStartM: 255,
        schoolEndM: 375,
        parkedVanM: 455,
        zebraCrossingM: 565,
      };
    case "suburban-stop":
      return {
        totalLengthM: 260,
        baseSpeedLimit: 50,
        timeLimitSec: 50,
        turns: [
          {
            id: "stop-right-turn",
            startM: 142,
            endM: 222,
            direction: "right",
            curveStrength: 1.2,
            maxSafeSpeedKmh: 35,
            label: "INTERSECTION RIGHT TURN",
            turnWindowSec: 9,
          },
        ],
        stopLineM: 135,
      };
    case "roundabout":
      return {
        totalLengthM: 310,
        baseSpeedLimit: 50,
        timeLimitSec: 55,
        turns: [
          {
            id: "rb-sweep-right",
            startM: 130,
            endM: 196,
            direction: "right",
            curveStrength: 1.1,
            maxSafeSpeedKmh: 35,
            label: "ROUNDABOUT CLOCKWISE SWEEP",
            turnWindowSec: 8,
          },
          {
            id: "rb-exit-left",
            startM: 205,
            endM: 278,
            direction: "left",
            curveStrength: -1.15,
            maxSafeSpeedKmh: 38,
            label: "ROUNDABOUT LEFT EXIT TURN",
            turnWindowSec: 8,
          },
        ],
        roundaboutGiveWayM: 125,
        roundaboutExitM: 235,
      };
    case "school-merge":
      return {
        totalLengthM: 330,
        baseSpeedLimit: 60,
        timeLimitSec: 60,
        turns: [
          {
            id: "school-left-bend",
            startM: 126,
            endM: 190,
            direction: "left",
            curveStrength: -0.95,
            maxSafeSpeedKmh: 38,
            label: "40 KM/H SCHOOL LEFT BEND",
            turnWindowSec: 8,
          },
          {
            id: "merge-right-bend",
            startM: 252,
            endM: 318,
            direction: "right",
            curveStrength: 0.95,
            maxSafeSpeedKmh: 42,
            label: "RIGHT SWEEP TO FINISH",
            turnWindowSec: 8,
          },
        ],
        schoolStartM: 115,
        schoolEndM: 325,
        parkedVanM: 225,
      };
    default:
      return {
        totalLengthM: 640,
        baseSpeedLimit: 50,
        timeLimitSec: 95,
        turns: [],
        stopLineM: 105,
      };
  }
}

export function DrivingCanvas({
  scenarioId,
  onRunComplete,
  onNextScenario,
}: DrivingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const soundRef = useRef<DrivingSoundEngine>(new DrivingSoundEngine());
  const assessorRef = useRef<PdaAssessorMachine>(new PdaAssessorMachine());

  const [runState, setRunState] = useState<
    "ready" | "running" | "passed" | "failed"
  >("ready");
  const runStateRef = useRef<"ready" | "running" | "passed" | "failed">("ready");

  const [muted, setMuted] = useState(false);
  const [headCamEnabled, setHeadCamEnabled] = useState(false);
  const headCamEnabledRef = useRef(false);
  const [handGestureEnabled, setHandGestureEnabled] = useState(false);
  const [gestureCameraStream, setGestureCameraStream] =
    useState<MediaStream | null>(null);
  const handGestureEnabledRef = useRef(false);
  const [activeGesture, setActiveGesture] =
    useState<HandGestureCommand>("neutral");
  const gestureRef = useRef({
    gas: false,
    brake: false,
    left: false,
    right: false,
    command: "neutral" as HandGestureCommand,
  });
  const autoSignalEnabledRef = useRef(true);
  const [, setHeadZone] = useState<HeadLookZone>("center");
  const headPoseRef = useRef<HeadPoseReading>({
    yaw: 0,
    pitch: 0,
    zone: "center",
    calibrated: false,
    confidence: 0,
  });

  useEffect(() => {
    headCamEnabledRef.current = headCamEnabled;
  }, [headCamEnabled]);

  const [snapshot, setSnapshot] = useState<PdaSnapshot>(() =>
    assessorRef.current.getSnapshot()
  );

  const [telemetry, setTelemetry] = useState<LiveTelemetry>({
    speedKmh: 0,
    speedLimitKmh: scenarioId === "school-merge" ? 60 : 50,
    indicator: "none",
    mirrorAgeSec: 99,
    headCheckAgeSec: 99,
    stopHoldSec: 0,
    stopCompleted: false,
    elapsedSec: 0,
    statusHint: "Press Start Drive or hold W / GAS to pull away!",
  });

  const keysRef = useRef({
    gas: false,
    brake: false,
    left: false,
    right: false,
  });

  const simRef = useRef({
    distM: 0,
    laneX: -1.0, // Starts centered in Australian Left Lane!
    steerVisual: 0, // -1..+1 steering wheel angle
    roadCurve: 0, // Dynamic road curvature (-1.2 left .. +1.2 right)
    activeTurnId: null as string | null,
    turnTimerLeftSec: 0,
    turnSteerScoreSec: 0,
    completedTurnIds: {} as Record<string, boolean>,
    warnedFastTurnIds: {} as Record<string, boolean>,
    speedKmh: 0,
    indicator: "none" as "none" | "left" | "right",
    indicatorTickTimer: 0,
    indicatorBlinkOn: false,
    elapsedSec: 0,
    lastMirrorSec: -99,
    lastHeadCheckSec: -99,
    mirrorPopupTimer: 0,
    headCheckTimer: 0,
    leftCheckTimer: 0,
    stopHoldSec: 0,
    stopCompleted: false,
    roundaboutYieldChecked: false,
    roundaboutExitSignalled: false,
    schoolCleared: false,
    zebraCleared: false,
    prevLane: "left" as "left" | "right",
    // Dynamic actors
    crossTrafficX: 1.9, // moves right -> left across Stop / Roundabout
    blindSpotCyclistM: 0, // longitudinal position relative to player
    oncomingCarM: 180,
    zebraPedLaneX: -1.6,
    zebraPedDir: 1 as 1 | -1,
    // Alerts & SFX cooldowns
    activeAlert: null as LiveWarningAlert | null,
    alertTimer: 0,
    lastSpeedAlarmSec: -10,
    lastCautionAlarmSec: -10,
    lastProximityAlarmSec: -10,
    lastBrakeSfxSec: -10,
    lastHudSync: 0,
  });

  const scenarioMeta =
    SIM_SCENARIOS.find((s) => s.id === scenarioId) ?? SIM_SCENARIOS[0];
  const cfg = getScenarioConfig(scenarioId);

  const resetWorld = useCallback(
    (autoStart = false) => {
      assessorRef.current.reset();
      const s = simRef.current;
      s.distM = 0;
      s.laneX = -1.0;
      s.steerVisual = 0;
      s.roadCurve = 0;
      s.activeTurnId = null;
      s.turnTimerLeftSec = 0;
      s.turnSteerScoreSec = 0;
      s.completedTurnIds = {};
      s.warnedFastTurnIds = {};
      s.speedKmh = scenarioId === "school-merge" ? 32 : 0;
      s.indicator = "none";
      s.indicatorTickTimer = 0;
      s.indicatorBlinkOn = false;
      s.elapsedSec = 0;
      s.lastMirrorSec = -99;
      s.lastHeadCheckSec = -99;
      s.mirrorPopupTimer = 0;
      s.headCheckTimer = 0;
      s.leftCheckTimer = 0;
      s.stopHoldSec = 0;
      s.stopCompleted = false;
      s.roundaboutYieldChecked = false;
      s.roundaboutExitSignalled = false;
      s.schoolCleared = false;
      s.zebraCleared = false;
      s.prevLane = "left";
      s.crossTrafficX = 1.6;
      s.blindSpotCyclistM = (cfg.parkedVanM ?? 200) - 58;
      s.oncomingCarM = 140;
      s.zebraPedLaneX = -1.5;
      s.zebraPedDir = 1;
      s.activeAlert = null;
      s.alertTimer = 0;
      s.lastSpeedAlarmSec = -10;
      s.lastCautionAlarmSec = -10;
      s.lastProximityAlarmSec = -10;
      s.lastBrakeSfxSec = -10;
      s.lastHudSync = 0;

      if (autoStart) {
        soundRef.current.startEngine();
      } else {
        soundRef.current.stopEngine();
      }

      const nextRunState = autoStart ? "running" : "ready";
      runStateRef.current = nextRunState;
      setRunState(nextRunState);
      setSnapshot(assessorRef.current.getSnapshot());
      setTelemetry({
        speedKmh: s.speedKmh,
        speedLimitKmh: cfg.baseSpeedLimit,
        indicator: "none",
        mirrorAgeSec: 99,
        headCheckAgeSec: 99,
        stopHoldSec: 0,
        stopCompleted: false,
        elapsedSec: 0,
        timeLeftSec: cfg.timeLimitSec,
        checkpointProgress:
          scenarioId === "pda-full-mock"
            ? { current: 1, total: 4, label: "STOP Line & Cross Traffic" }
            : undefined,
        statusHint: headCamEnabledRef.current
          ? "Hold W / ↑ to drive · A/D to steer · Look UP for Mirror & turn head RIGHT for Blind Spot!"
          : "Hold W / ↑ to drive · A/D to steer · Enable Head Cam or click mirrors on screen to check!",
      });
    },
    [cfg.baseSpeedLimit, cfg.parkedVanM, scenarioId]
  );

  useEffect(() => {
    resetWorld(false);
  }, [resetWorld]);

  useEffect(() => {
    soundRef.current.setMuted(muted);
    if (!muted && runStateRef.current === "running") {
      soundRef.current.startEngine();
    }
  }, [muted]);

  useEffect(() => {
    const sfx = soundRef.current;
    return () => {
      sfx.stopEngine();
    };
  }, []);

  const triggerMirror = useCallback((source: "cam" | "key" | "click" = "key") => {
    if (runStateRef.current !== "running") return;
    const s = simRef.current;
    s.lastMirrorSec = s.elapsedSec;
    s.mirrorPopupTimer = 2.6;
    assessorRef.current.recordGoodObservation(
      "Look Behind",
      source === "cam"
        ? "Checked Rear-View Mirror via Head Cam."
        : "Checked Rear-View Mirror.",
      s.elapsedSec,
      "mirror_ok",
      5
    );
    soundRef.current.playMirrorCheck();
  }, []);

  const triggerHeadCheck = useCallback(
    (source: "cam" | "key" | "click" = "key") => {
      if (runStateRef.current !== "running") return;
      const s = simRef.current;
      s.lastHeadCheckSec = s.elapsedSec;
      s.headCheckTimer = 2.6;
      assessorRef.current.recordGoodObservation(
        "Look Behind",
        source === "cam"
          ? "Performed Right Blind-Spot Head Check via Head Cam."
          : "Performed Blind-Spot Shoulder Head Check.",
        s.elapsedSec,
        "headcheck_ok",
        4
      );
      soundRef.current.playHeadCheck();
    },
    []
  );

  const triggerLeftCheck = useCallback(
    (source: "cam" | "click" = "cam") => {
      if (runStateRef.current !== "running") return;
      const s = simRef.current;
      s.lastMirrorSec = s.elapsedSec;
      s.lastHeadCheckSec = s.elapsedSec;
      s.leftCheckTimer = 2.4;
      assessorRef.current.recordGoodObservation(
        "Look Behind",
        source === "cam"
          ? "Checked Left Side Mirror / Left Blind Spot via Head Cam."
          : "Checked Left Side Mirror.",
        s.elapsedSec,
        "leftcheck_ok",
        4
      );
      soundRef.current.playMirrorCheck();
    },
    []
  );

  const handleHeadPoseUpdate = useCallback((pose: HeadPoseReading) => {
    headPoseRef.current = pose;
    setHeadZone((prev) => (prev === pose.zone ? prev : pose.zone));
  }, []);

  const handleHeadZoneTriggered = useCallback(
    (zone: HeadLookZone) => {
      if (zone === "rear-mirror") {
        triggerMirror("cam");
      } else if (zone === "blind-spot-right") {
        triggerHeadCheck("cam");
      } else if (zone === "blind-spot-left") {
        triggerLeftCheck("cam");
      }
    },
    [triggerMirror, triggerHeadCheck, triggerLeftCheck]
  );

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (runStateRef.current !== "running") return;
      const rect = e.currentTarget.getBoundingClientRect();
      const xRatio = (e.clientX - rect.left) / rect.width;
      const yRatio = (e.clientY - rect.top) / rect.height;

      if (yRatio < 0.28 && xRatio >= 0.3 && xRatio <= 0.7) {
        triggerMirror("click");
      } else if (xRatio > 0.68) {
        triggerHeadCheck("click");
      } else if (xRatio < 0.32) {
        triggerLeftCheck("click");
      }
    },
    [triggerMirror, triggerHeadCheck, triggerLeftCheck]
  );

  const toggleIndicator = useCallback((side: "left" | "right") => {
    if (runStateRef.current !== "running") return;
    const s = simRef.current;
    s.indicator = s.indicator === side ? "none" : side;
    soundRef.current.playIndicatorTick(true);
  }, []);

  useEffect(() => {
    handGestureEnabledRef.current = handGestureEnabled;
  }, [handGestureEnabled]);

  const enableHandGesturesFromTap = useCallback(async (startRun = false) => {
    setHeadCamEnabled(false);
    // Request camera directly inside user tap gesture (required by iOS Safari & strict mobile browsers)
    const camRes = await openBestCameraStream();
    setGestureCameraStream(camRes.ok && camRes.stream ? camRes.stream : null);
    setHandGestureEnabled(true);
    if (startRun) {
      resetWorld(true);
    }
  }, [resetWorld]);

  const handleToggleHandGesture = useCallback(() => {
    if (handGestureEnabledRef.current) {
      setHandGestureEnabled(false);
      setGestureCameraStream((prev) => {
        prev?.getTracks().forEach((t) => t.stop());
        return null;
      });
      gestureRef.current = {
        gas: false,
        brake: false,
        left: false,
        right: false,
        command: "neutral",
      };
      setActiveGesture("neutral");
      return;
    }
    enableHandGesturesFromTap(false);
  }, [enableHandGesturesFromTap]);

  const handleHandGestureUpdate = useCallback((reading: HandGestureReading) => {
    const cmd = reading.command;
    setActiveGesture(cmd);

    // Auto-start drive when user shows Stone (Fist) in ready state
    if (cmd === "accelerate" && runStateRef.current === "ready") {
      runStateRef.current = "running";
      setRunState("running");
      soundRef.current.startEngine();
    }

    // Two Hands Stop also logs a rear-mirror glance in hands-free mobile mode
    if (cmd === "stop" && runStateRef.current === "running") {
      simRef.current.lastMirrorSec = simRef.current.elapsedSec;
    }

    gestureRef.current = {
      gas: cmd === "accelerate",
      brake: cmd === "stop",
      left: cmd === "left",
      right: cmd === "right",
      command: cmd,
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(
          code
        )
      ) {
        e.preventDefault();
      }
      if (
        runStateRef.current === "ready" &&
        (code === "KeyW" || code === "ArrowUp")
      ) {
        runStateRef.current = "running";
        setRunState("running");
        soundRef.current.startEngine();
      }
      if (code === "KeyW" || code === "ArrowUp") keysRef.current.gas = true;
      if (code === "KeyS" || code === "ArrowDown") keysRef.current.brake = true;
      if (code === "KeyA" || code === "ArrowLeft") keysRef.current.left = true;
      if (code === "KeyD" || code === "ArrowRight") keysRef.current.right = true;
      if (code === "KeyQ" && !e.repeat) toggleIndicator("left");
      if (code === "KeyE" && !e.repeat) toggleIndicator("right");
      if (code === "KeyM" && !e.repeat) triggerMirror();
      if ((code === "Space" || code === "KeyH") && !e.repeat) triggerHeadCheck();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === "KeyW" || code === "ArrowUp") keysRef.current.gas = false;
      if (code === "KeyS" || code === "ArrowDown") keysRef.current.brake = false;
      if (code === "KeyA" || code === "ArrowLeft") keysRef.current.left = false;
      if (code === "KeyD" || code === "ArrowRight") keysRef.current.right = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [toggleIndicator, triggerMirror, triggerHeadCheck]);

  // 60 FPS First-Person Windshield Cockpit Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const finishRun = (status: "passed" | "failed") => {
      if (runStateRef.current !== "running") return;
      runStateRef.current = status;
      setRunState(status);
      soundRef.current.stopEngine();
      const snap = assessorRef.current.getSnapshot();
      setSnapshot(snap);
      if (status === "passed") {
        soundRef.current.playPassFanfare();
      } else {
        soundRef.current.playCrashAlarm();
      }
      onRunComplete({
        scenarioId,
        scenarioTitle: scenarioMeta.title,
        snapshot: snap,
        durationSeconds: Math.round(simRef.current.elapsedSec),
      });
    };

    const updatePhysics = (dt: number) => {
      const s = simRef.current;
      const assessor = assessorRef.current;
      if (runStateRef.current !== "running") return;

      s.elapsedSec += dt;
      const timeLeftSec = Math.max(0, cfg.timeLimitSec - s.elapsedSec);
      if (timeLeftSec <= 0) {
        assessor.triggerInstantFail(
          "Flow",
          `Scenario timer (${cfg.timeLimitSec}s) expired before completing the route.`,
          s.elapsedSec
        );
        finishRun("failed");
        return;
      }

      if (s.mirrorPopupTimer > 0)
        s.mirrorPopupTimer = Math.max(0, s.mirrorPopupTimer - dt);
      if (s.headCheckTimer > 0)
        s.headCheckTimer = Math.max(0, s.headCheckTimer - dt);
      if (s.leftCheckTimer > 0)
        s.leftCheckTimer = Math.max(0, s.leftCheckTimer - dt);
      if (s.alertTimer > 0) {
        s.alertTimer = Math.max(0, s.alertTimer - dt);
        if (s.alertTimer === 0) s.activeAlert = null;
      }

      const pushWarning = (alert: LiveWarningAlert, durationSec = 1.4) => {
        if (
          s.activeAlert &&
          s.activeAlert.severity === "danger" &&
          alert.severity !== "danger" &&
          s.alertTimer > 0.3
        ) {
          return;
        }
        s.activeAlert = alert;
        s.alertTimer = durationSec;
      };

      // Indicator relay tick
      if (s.indicator !== "none") {
        s.indicatorTickTimer += dt;
        if (s.indicatorTickTimer >= 0.42) {
          s.indicatorTickTimer = 0;
          s.indicatorBlinkOn = !s.indicatorBlinkOn;
          soundRef.current.playIndicatorTick(s.indicatorBlinkOn);
        }
      } else {
        s.indicatorBlinkOn = false;
      }

      // Smooth responsive Gas & Brake (Keyboard + Mobile Touch + Camera Hand Gestures)
      const gasPressed = keysRef.current.gas || gestureRef.current.gas;
      const brakePressed = keysRef.current.brake || gestureRef.current.brake;
      const leftPressed = keysRef.current.left || gestureRef.current.left;
      const rightPressed = keysRef.current.right || gestureRef.current.right;
      const gestureTurnCruise =
        !brakePressed &&
        !gasPressed &&
        (gestureRef.current.left || gestureRef.current.right) &&
        s.speedKmh < 24;

      if (gasPressed) {
        s.speedKmh = Math.min(76, s.speedKmh + 34 * dt);
      } else if (brakePressed) {
        if (s.speedKmh > 28 && s.elapsedSec - s.lastBrakeSfxSec > 1.1) {
          s.lastBrakeSfxSec = s.elapsedSec;
          soundRef.current.playBrakeScreech(190);
        }
        if (
          !handGestureEnabledRef.current &&
          s.speedKmh > 20 &&
          s.elapsedSec - s.lastMirrorSec > 4.5
        ) {
          assessor.recordBrakedWithoutMirror(s.elapsedSec);
          if (s.elapsedSec - s.lastCautionAlarmSec > 2.5) {
            s.lastCautionAlarmSec = s.elapsedSec;
            soundRef.current.playCautionAlert();
            pushWarning({
              severity: "warning",
              title: "MIRROR GLANCE REMINDER",
              detail: headCamEnabledRef.current
                ? "Glance UP at the Rear-View Mirror before braking!"
                : "Tap the Rear-View Mirror before braking!",
            });
          }
        }
        s.speedKmh = Math.max(0, s.speedKmh - 62 * dt);
      } else if (gestureTurnCruise) {
        s.speedKmh = Math.min(24, s.speedKmh + 20 * dt);
      } else {
        s.speedKmh = Math.max(0, s.speedKmh - 10 * dt);
      }

      soundRef.current.updateEngine(s.speedKmh);

      // Intuitive Arcade/Sim Lane Steering + Real Curve Centrifugal Force!
      const steerInput = (rightPressed ? 1 : 0) - (leftPressed ? 1 : 0);
      s.steerVisual += (steerInput - s.steerVisual) * Math.min(1, dt * 10);

      // Compute active & upcoming scenario turns
      const activeTurn =
        cfg.turns.find((t) => s.distM >= t.startM && s.distM <= t.endM) ?? null;
      const upcomingTurn =
        !activeTurn
          ? cfg.turns.find(
              (t) => t.startM - s.distM > 0 && t.startM - s.distM <= 58
            ) ?? null
          : null;

      const targetCurve = activeTurn
        ? activeTurn.curveStrength
        : upcomingTurn && upcomingTurn.startM - s.distM <= 34
        ? upcomingTurn.curveStrength *
          (1 - (upcomingTurn.startM - s.distM) / 34) *
          0.6
        : 0;
      s.roadCurve += (targetCurve - s.roadCurve) * Math.min(1, dt * 3.2);

      // Realistic centrifugal push through bends (steer into the turn to hold your lane!)
      if (Math.abs(s.roadCurve) > 0.06 && s.speedKmh > 6) {
        const pushFactor = (s.speedKmh / 48) * 0.68;
        s.laneX -= s.roadCurve * pushFactor * dt;
      }

      if (s.speedKmh > 1.5 && steerInput !== 0) {
        const lateralSpeed = 1.38 * Math.min(1.2, 0.6 + s.speedKmh / 45);
        s.laneX += steerInput * lateralSpeed * dt;
        // Auto-Signal Assist: automatically flick indicator when changing lanes
        if (autoSignalEnabledRef.current) {
          if (steerInput > 0 && s.laneX > -0.82 && s.indicator !== "right") {
            s.indicator = "right";
            soundRef.current.playIndicatorTick(true);
          } else if (
            steerInput < 0 &&
            s.laneX < -0.18 &&
            s.indicator !== "left"
          ) {
            s.indicator = "left";
            soundRef.current.playIndicatorTick(true);
          }
        }
      } else if (s.speedKmh > 4 && steerInput === 0 && Math.abs(s.roadCurve) < 0.15) {
        // Subtle helpful lane-centering assist on straight stretches only
        const nearestCenter = s.laneX < -0.5 ? -1.0 : 0.0;
        if (Math.abs(s.laneX - nearestCenter) < 0.22) {
          s.laneX += (nearestCenter - s.laneX) * Math.min(1, dt * 2.5);
        }
      }

      // Timed Turn Execution Tracking
      if (activeTurn) {
        if (s.activeTurnId !== activeTurn.id) {
          s.activeTurnId = activeTurn.id;
          s.turnTimerLeftSec = activeTurn.turnWindowSec;
          s.turnSteerScoreSec = 0;
          if (
            autoSignalEnabledRef.current &&
            s.indicator !== activeTurn.direction
          ) {
            s.indicator = activeTurn.direction;
            soundRef.current.playIndicatorTick(true);
          }
        } else {
          s.turnTimerLeftSec = Math.max(0, s.turnTimerLeftSec - dt);
        }

        // Check cornering speed
        if (
          s.speedKmh > activeTurn.maxSafeSpeedKmh + 6 &&
          !s.warnedFastTurnIds[activeTurn.id]
        ) {
          s.warnedFastTurnIds[activeTurn.id] = true;
          soundRef.current.playCautionAlert();
          pushWarning({
            severity: "warning",
            title: `SLOW DOWN FOR ${activeTurn.direction.toUpperCase()} TURN!`,
            detail: `Ease below ${activeTurn.maxSafeSpeedKmh} km/h through the bend!`,
          });
        }

        // Credit steering into the turn
        const steeringRightWay =
          (activeTurn.direction === "right" && steerInput > 0) ||
          (activeTurn.direction === "left" && steerInput < 0);
        if (steeringRightWay && s.speedKmh > 4) {
          s.turnSteerScoreSec += dt;
        }

        if (
          !s.completedTurnIds[activeTurn.id] &&
          s.turnSteerScoreSec >= 0.55
        ) {
          s.completedTurnIds[activeTurn.id] = true;
          assessor.recordGoodObservation(
            "Path",
            `Executed clean timed ${activeTurn.direction.toUpperCase()} turn: ${activeTurn.label}`,
            s.elapsedSec,
            `turn_${activeTurn.id}`,
            10
          );
          soundRef.current.playSuccessChime();
          pushWarning(
            {
              severity: "success",
              title: `CLEAN ${activeTurn.direction.toUpperCase()} TURN!`,
              detail: `${activeTurn.label} controlled within timer.`,
            },
            1.4
          );
        }
      } else {
        s.activeTurnId = null;
        s.turnTimerLeftSec = 0;
      }

      // Forward progress in metres (1 km/h = 0.278 m/s, scaled 1.45x for crisp game pacing)
      const speedMs = (s.speedKmh / 3.6) * 1.45;
      s.distM += speedMs * dt;

      // Animate traffic actors
      s.crossTrafficX -= 1.05 * dt; // Right-to-Left cross car
      if (s.crossTrafficX < -2.4) s.crossTrafficX = 2.6;

      s.oncomingCarM -= 22 * dt;
      if (s.oncomingCarM < s.distM - 15) s.oncomingCarM = s.distM + 150 + Math.random() * 60;

      if (cfg.parkedVanM !== undefined) {
        s.blindSpotCyclistM += 8.2 * dt;
        if (s.blindSpotCyclistM > cfg.parkedVanM + 65) {
          s.blindSpotCyclistM = cfg.parkedVanM - 95;
        }
      }

      if (cfg.zebraCrossingM !== undefined) {
        s.zebraPedLaneX += s.zebraPedDir * 0.62 * dt;
        if (s.zebraPedLaneX > 0.6) s.zebraPedDir = -1;
        if (s.zebraPedLaneX < -1.65) s.zebraPedDir = 1;
      }

      // Road edge & solid centre dividing line checks
      if (s.laneX < -1.52) {
        assessor.recordCollision("left roadside kerb", s.elapsedSec);
        finishRun("failed");
        return;
      }
      if (s.laneX > 0.58) {
        assessor.recordSolidLineCross(s.elapsedSec);
        finishRun("failed");
        return;
      }
      if (s.laneX > 0.32) {
        if (s.elapsedSec - s.lastCautionAlarmSec > 1.4) {
          s.lastCautionAlarmSec = s.elapsedSec;
          soundRef.current.playSpeedWarning();
        }
        pushWarning({
          severity: "danger",
          title: "DRIFTING ONTO SOLID CENTRE LINE!",
          detail: "Steer LEFT (A) — stay left of the double white dividing line!",
        });
      }

      // Current Speed Limit Calculation
      const inSchoolZone =
        cfg.schoolStartM !== undefined &&
        cfg.schoolEndM !== undefined &&
        s.distM >= cfg.schoolStartM &&
        s.distM <= cfg.schoolEndM;
      const speedLimit = inSchoolZone ? 40 : cfg.baseSpeedLimit;
      assessor.checkSpeed(s.speedKmh, speedLimit, s.elapsedSec);

      if (s.speedKmh > speedLimit + 1.8) {
        if (s.elapsedSec - s.lastSpeedAlarmSec > 1.3) {
          s.lastSpeedAlarmSec = s.elapsedSec;
          soundRef.current.playSpeedWarning();
        }
        pushWarning(
          {
            severity: "danger",
            title: `SPEEDING ALERT: ${Math.round(s.speedKmh)} / ${speedLimit} km/h`,
            detail: "Brake / Ease off gas now — +5 km/h over is an Instant Fail!",
          },
          0.9
        );
      }

      // Detect lane change across dashed divider (laneX = -0.5)
      const currentLane: "left" | "right" = s.laneX < -0.5 ? "left" : "right";
      if (currentLane !== s.prevLane) {
        const headAge = s.elapsedSec - s.lastHeadCheckSec;
        if (headAge > 3.2) {
          assessor.recordLaneChangeWithoutHeadCheck(s.elapsedSec);
          finishRun("failed");
          return;
        } else {
          assessor.recordGoodObservation(
            "Look Behind",
            "Clean lane change backed by Head Check!",
            s.elapsedSec,
            "lc_ok",
            3
          );
          soundRef.current.playSuccessChime();
          pushWarning(
            {
              severity: "success",
              title: "CLEAN LANE CHANGE!",
              detail: "Mirror, signal & blind-spot head check verified.",
            },
            1.6
          );
        }
        if (currentLane === "right" && s.indicator !== "right") {
          assessor.recordMissingSignal(
            "Changed into right lane without Right Indicator (E).",
            s.elapsedSec
          );
        }
        s.prevLane = currentLane;
      }

      // Scenario-specific checks & guidance
      let statusHint = "Cruise smoothly in the LEFT lane within the speed limit.";
      if (activeTurn) {
        statusHint = `${
          activeTurn.direction === "right" ? "↱" : "↰"
        } ${activeTurn.label} — Hold ${
          activeTurn.direction === "right" ? "RIGHT (D/→)" : "LEFT (A/←)"
        } at ≤${activeTurn.maxSafeSpeedKmh} km/h (${s.turnTimerLeftSec.toFixed(
          1
        )}s left)`;
      } else if (upcomingTurn) {
        const dTurn = Math.round(upcomingTurn.startM - s.distM);
        statusHint = `${
          upcomingTurn.direction === "right" ? "↱" : "↰"
        } ${upcomingTurn.label} in ${dTurn}m — prepare to slow to ≤${
          upcomingTurn.maxSafeSpeedKmh
        } km/h & steer ${upcomingTurn.direction.toUpperCase()}!`;
      }
      let checkpointProgress: LiveTelemetry["checkpointProgress"] = undefined;

      // 1. STOP Line logic (Full Road Mock & Suburban Stop)
      if (cfg.stopLineM !== undefined && !s.stopCompleted) {
        const distToStop = cfg.stopLineM - s.distM;
        if (scenarioId === "pda-full-mock") {
          checkpointProgress = { current: 1, total: 4, label: "STOP Line Hold" };
        }
        if (distToStop <= 14 && distToStop >= -2) {
          if (s.speedKmh < 1.5) {
            s.stopHoldSec += dt;
            statusHint = `Holding at STOP line: ${s.stopHoldSec.toFixed(1)}s / 1.5s`;
            if (s.stopHoldSec >= 1.5) {
              s.stopCompleted = true;
              if (
                scenarioId === "suburban-stop" &&
                autoSignalEnabledRef.current &&
                s.indicator !== "right"
              ) {
                s.indicator = "right";
                soundRef.current.playIndicatorTick(true);
              }
              assessor.recordGoodObservation(
                "Movement",
                "Executed complete >=1.5s full stop behind STOP line!",
                s.elapsedSec
              );
              soundRef.current.playSuccessChime();
              pushWarning(
                {
                  severity: "success",
                  title: "FULL STOP VERIFIED!",
                  detail:
                    scenarioId === "suburban-stop"
                      ? "Wait for cross traffic to clear, signal Right (E), and accelerate!"
                      : "Cross traffic clear — proceed ahead to Checkpoint 2!",
                },
                2.2
              );
            }
          } else {
            s.stopHoldSec = 0;
            statusHint = "BRAKE (S) to 0 km/h right behind the white STOP line!";
          }
        } else if (distToStop < -3.5) {
          assessor.recordRollingStop(s.elapsedSec);
          finishRun("failed");
          return;
        } else if (distToStop < 55) {
          statusHint = `STOP sign in ${Math.round(distToStop)}m — Mirror (M) & brake smoothly to 0 km/h!`;
          if (distToStop < 32 && s.speedKmh > 30) {
            if (s.elapsedSec - s.lastCautionAlarmSec > 1.6) {
              s.lastCautionAlarmSec = s.elapsedSec;
              soundRef.current.playCautionAlert();
            }
            pushWarning({
              severity: "warning",
              title: `STOP LINE IN ${Math.round(distToStop)}m!`,
              detail: "Press S (BRAKE) now for a full 1.5s stop!",
            });
          }
        } else {
          statusHint = `Drive forward in left lane — STOP intersection ${Math.round(distToStop)}m ahead.`;
        }
      }

      // Cross-traffic collision right past STOP line
      if (cfg.stopLineM !== undefined) {
        const distPastStop = s.distM - cfg.stopLineM;
        if (distPastStop > 2 && distPastStop < 16) {
          if (Math.abs(s.crossTrafficX - s.laneX) < 0.65) {
            assessor.recordCollision("cross-traffic vehicle", s.elapsedSec);
            finishRun("failed");
            return;
          }
        }
      }

      // 2. Roundabout Give Way & Left Exit Signal logic
      if (
        cfg.roundaboutGiveWayM !== undefined &&
        cfg.roundaboutExitM !== undefined
      ) {
        const distToGiveWay = cfg.roundaboutGiveWayM - s.distM;
        const distToExit = cfg.roundaboutExitM - s.distM;
        if (distToGiveWay > 0) {
          statusHint = `Roundabout in ${Math.round(distToGiveWay)}m — yield to circulating cars crossing from your RIGHT!`;
        } else if (distToExit > 0) {
          if (
            Math.abs(s.distM - (cfg.roundaboutGiveWayM + 10)) < 7 &&
            Math.abs(s.crossTrafficX - s.laneX) < 0.65
          ) {
            assessor.recordCollision("circulating roundabout vehicle", s.elapsedSec);
            finishRun("failed");
            return;
          }
          if (distToExit < 55 && autoSignalEnabledRef.current && s.indicator !== "left") {
            s.indicator = "left";
            soundRef.current.playIndicatorTick(true);
          }
          if (distToExit < 55 && s.indicator === "left") {
            s.roundaboutExitSignalled = true;
          }
          statusHint = s.roundaboutExitSignalled
            ? "Left Exit Indicator active! Exit smoothly ahead to finish."
            : `Inside roundabout (${Math.round(distToExit)}m to exit) — tap Q (LEFT INDICATOR) before exiting!`;
        } else {
          if (!s.roundaboutExitSignalled && s.indicator !== "left") {
            assessor.recordMissingSignal(
              "Exited roundabout without Left Indicator (Q).",
              s.elapsedSec
            );
          }
          statusHint = "Exiting roundabout smoothly — straight ahead to Finish!";
        }
      }

      // 3. School Zone Advance Warning & Checkpoint 2
      if (cfg.schoolStartM !== undefined && cfg.schoolEndM !== undefined) {
        const distToSchool = cfg.schoolStartM - s.distM;
        if (
          scenarioId === "pda-full-mock" &&
          s.stopCompleted &&
          s.distM <= cfg.schoolEndM
        ) {
          checkpointProgress = { current: 2, total: 4, label: "40 km/h School Zone" };
        }
        if (distToSchool > 0 && distToSchool < 65) {
          statusHint = `40 km/h SCHOOL ZONE in ${Math.round(distToSchool)}m — drop below 40 km/h BEFORE the sign!`;
          if (s.speedKmh > 41) {
            if (s.elapsedSec - s.lastCautionAlarmSec > 1.7) {
              s.lastCautionAlarmSec = s.elapsedSec;
              soundRef.current.playCautionAlert();
            }
            pushWarning({
              severity: "warning",
              title: `40 SCHOOL ZONE IN ${Math.round(distToSchool)}m!`,
              detail: "Ease off gas / Brake below 40 km/h BEFORE the yellow sign!",
            });
          }
        } else if (inSchoolZone) {
          statusHint = "Inside 40 km/h School Zone — keep <= 40 km/h!";
          if (
            s.distM > cfg.schoolEndM - 18 &&
            !s.schoolCleared &&
            scenarioId === "pda-full-mock"
          ) {
            s.schoolCleared = true;
            assessor.recordGoodObservation(
              "Vehicle Management",
              "CP2 Passed: Clean 40 km/h School Zone speed control!",
              s.elapsedSec
            );
            soundRef.current.playSuccessChime();
            pushWarning(
              {
                severity: "success",
                title: "CP2 COMPLETE — SCHOOL ZONE!",
                detail: "Parked hazard van ahead — prepare Mirror, Signal & Head Check.",
              },
              2.0
            );
          }
        }
      }

      // 4. Parked Hazard Van + Blind-Spot Cyclist Merge (CP3 & School Merge)
      if (cfg.parkedVanM !== undefined) {
        const distToVan = cfg.parkedVanM - s.distM;
        if (
          scenarioId === "pda-full-mock" &&
          s.distM > (cfg.schoolEndM ?? 0) &&
          s.distM < (cfg.parkedVanM + 35)
        ) {
          checkpointProgress = { current: 3, total: 4, label: "Blind-Spot Hazard Merge" };
        }

        // Collision with parked van in left lane (laneX < -0.52)
        if (Math.abs(distToVan) < 6.5 && s.laneX < -0.52) {
          assessor.recordCollision("parked hazard van", s.elapsedSec);
          finishRun("failed");
          return;
        }
        // Collision with blind-spot cyclist in right lane (laneX > -0.35)
        if (
          Math.abs(s.blindSpotCyclistM - s.distM) < 5.5 &&
          s.laneX > -0.4 &&
          s.laneX < 0.35
        ) {
          assessor.recordCollision("blind-spot cyclist", s.elapsedSec);
          finishRun("failed");
          return;
        }

        if (distToVan > 6 && distToVan < 72 && s.laneX < -0.5) {
          statusHint = headCamEnabledRef.current
            ? `Parked van in ${Math.round(distToVan)}m — Turn head RIGHT to check Blind Spot, then steer RIGHT (D)!`
            : `Parked van in ${Math.round(distToVan)}m — Click right window (or Space) to check Blind Spot, then steer RIGHT (D)!`;
          if (distToVan < 30 && s.speedKmh > 14) {
            if (s.elapsedSec - s.lastProximityAlarmSec > 1.7) {
              s.lastProximityAlarmSec = s.elapsedSec;
              soundRef.current.playHorn();
            }
            pushWarning({
              severity: "danger",
              title: `HAZARD VAN CLOSE (${Math.round(distToVan)}m)!`,
              detail: headCamEnabledRef.current
                ? "Turn head RIGHT (Blind Spot) & steer RIGHT (D)!"
                : "Click right window / Space (Blind Spot) & steer RIGHT (D)!",
            });
          }
        }
      }

      // 5. Active Zebra Pedestrian Crossing (CP4 in Full Road Mock)
      if (cfg.zebraCrossingM !== undefined) {
        const distToZebra = cfg.zebraCrossingM - s.distM;
        if (
          scenarioId === "pda-full-mock" &&
          s.distM >= (cfg.parkedVanM ?? 0) + 35
        ) {
          checkpointProgress = {
            current: 4,
            total: 4,
            label: "Zebra Crossing & Finish",
          };
        }

        const pedOnEastbound = s.zebraPedLaneX > -1.35 && s.zebraPedLaneX < 0.45;
        if (pedOnEastbound && distToZebra < 3 && distToZebra > -6) {
          assessor.triggerInstantFail(
            "Responsiveness",
            "Failed to stop for pedestrian on active Zebra Crossing!",
            s.elapsedSec
          );
          finishRun("failed");
          return;
        }
        if (distToZebra > 3 && distToZebra < 58) {
          if (pedOnEastbound) {
            statusHint = `Pedestrian on Zebra Crossing (${Math.round(distToZebra)}m) — BRAKE & wait until they clear!`;
            if (distToZebra < 34 && s.speedKmh > 12) {
              if (s.elapsedSec - s.lastCautionAlarmSec > 1.4) {
                s.lastCautionAlarmSec = s.elapsedSec;
                soundRef.current.playCautionAlert();
              }
              pushWarning({
                severity: "danger",
                title: "PEDESTRIAN ON ZEBRA CROSSING!",
                detail: "STOP (S) before the white stripes until they step clear!",
              });
            }
          } else {
            statusHint = "Zebra crossing clear! Continue smoothly to the Finish Gate!";
          }
        } else if (distToZebra <= -6 && !s.zebraCleared) {
          s.zebraCleared = true;
          assessor.recordGoodObservation(
            "Responsiveness",
            "CP4: Cleared Zebra Crossing safely!",
            s.elapsedSec
          );
          soundRef.current.playSuccessChime();
          statusHint = "Final stretch! Keep steady speed into the green Finish Gate!";
        }
      }

      // Finish Line Check!
      if (s.distM >= cfg.totalLengthM) {
        if (scenarioId === "suburban-stop" && s.indicator !== "right") {
          assessor.recordMissingSignal(
            "Completed Stop scenario without activating Right Indicator (E).",
            s.elapsedSec
          );
        }
        assessor.recordGoodObservation(
          "Flow",
          `Completed ${scenarioMeta.shortTitle} route!`,
          s.elapsedSec
        );
        finishRun(assessor.getSnapshot().passed ? "passed" : "failed");
        return;
      }

      if (s.elapsedSec - s.lastHudSync >= 0.08) {
        s.lastHudSync = s.elapsedSec;
        setSnapshot(assessor.getSnapshot());
        setTelemetry({
          speedKmh: s.speedKmh,
          speedLimitKmh: speedLimit,
          indicator: s.indicator,
          mirrorAgeSec: s.elapsedSec - s.lastMirrorSec,
          headCheckAgeSec: s.elapsedSec - s.lastHeadCheckSec,
          stopHoldSec: s.stopHoldSec,
          stopCompleted: s.stopCompleted,
          elapsedSec: s.elapsedSec,
          timeLeftSec,
          statusHint,
          checkpointProgress,
          activeAlert: s.activeAlert,
        });
      }
    };

    const drawProjectedCar = (
      ctx: CanvasRenderingContext2D,
      distM: number,
      laneX: number,
      playerLaneX: number,
      color: string,
      opts?: {
        isVan?: boolean;
        isCyclist?: boolean;
        oncoming?: boolean;
        hazardBlink?: boolean;
        label?: string;
        curve?: number;
      }
    ) => {
      const pt = projectPoint(distM, laneX, playerLaneX, opts?.curve ?? 0);
      if (!pt) return;
      const w = (opts?.isCyclist ? 24 : opts?.isVan ? 82 : 70) * pt.scale * 1.48;
      const h = (opts?.isCyclist ? 42 : opts?.isVan ? 70 : 48) * pt.scale * 1.48;
      if (w < 4) return;

      ctx.save();
      ctx.translate(pt.x, pt.y);

      // Soft multi-layered ground contact shadow
      const shGrad = ctx.createRadialGradient(0, 2, w * 0.1, 0, 2, w * 0.65);
      shGrad.addColorStop(0, "rgba(0,0,0,0.68)");
      shGrad.addColorStop(0.7, "rgba(0,0,0,0.32)");
      shGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.ellipse(0, 2, w * 0.65, h * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();

      if (opts?.isCyclist) {
        // Detailed cyclist rear silhouette: thin tyre, frame, hi-vis jersey, helmet & pulsing tail LED
        ctx.fillStyle = "#090D16";
        ctx.fillRect(-w * 0.08, -h * 0.45, w * 0.16, h * 0.46);
        // Rider legs & jersey
        ctx.fillStyle = "#1E293B";
        ctx.fillRect(-w * 0.22, -h * 0.52, w * 0.44, h * 0.2);
        const jerseyGrad = ctx.createLinearGradient(-w * 0.3, -h * 0.85, w * 0.3, -h * 0.48);
        jerseyGrad.addColorStop(0, "#BEF264");
        jerseyGrad.addColorStop(1, color);
        ctx.fillStyle = jerseyGrad;
        ctx.beginPath();
        ctx.roundRect(-w * 0.28, -h * 0.78, w * 0.56, h * 0.34, Math.max(2, 6 * pt.scale));
        ctx.fill();
        // Aero helmet
        ctx.fillStyle = "#F8FAFC";
        ctx.beginPath();
        ctx.arc(0, -h * 0.88, w * 0.25, 0, Math.PI * 2);
        ctx.fill();
        // Pulsing red bike tail LED
        ctx.save();
        ctx.shadowColor = "#FB7185";
        ctx.shadowBlur = 10 * pt.scale;
        ctx.fillStyle = "#FB7185";
        ctx.beginPath();
        ctx.arc(0, -h * 0.38, Math.max(1.5, w * 0.12), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Wide racing-game tyres tucked under wheel arches
        ctx.fillStyle = "#05070C";
        ctx.beginPath();
        ctx.roundRect(-w * 0.49, -h * 0.28, w * 0.2, h * 0.3, Math.max(1, 3 * pt.scale));
        ctx.roundRect(w * 0.29, -h * 0.28, w * 0.2, h * 0.3, Math.max(1, 3 * pt.scale));
        ctx.fill();

        // Lower diffuser / bumper skirt
        ctx.fillStyle = "#0F172A";
        ctx.beginPath();
        ctx.roundRect(-w * 0.48, -h * 0.32, w * 0.96, h * 0.22, Math.max(2, 5 * pt.scale));
        ctx.fill();

        // Sculpted metallic main chassis body with vertical specular gradient
        const bodyGrad = ctx.createLinearGradient(0, -h, 0, -h * 0.14);
        bodyGrad.addColorStop(0, "#FFFFFF");
        bodyGrad.addColorStop(0.14, color);
        bodyGrad.addColorStop(0.68, color);
        bodyGrad.addColorStop(1, "#0F172A");
        ctx.fillStyle = bodyGrad;
        ctx.strokeStyle = "rgba(15, 23, 42, 0.85)";
        ctx.lineWidth = Math.max(1, 1.8 * pt.scale);

        // Lower wide fenders
        ctx.beginPath();
        ctx.roundRect(-w * 0.5, -h * 0.64, w, h * 0.46, Math.max(3, 8 * pt.scale));
        ctx.fill();
        ctx.stroke();

        // Tapered greenhouse cabin roof
        const roofW = opts?.isVan ? w * 0.88 : w * 0.76;
        const roofTop = opts?.isVan ? -h * 1.02 : -h * 0.98;
        ctx.beginPath();
        ctx.moveTo(-w * 0.44, -h * 0.58);
        ctx.lineTo(-roofW / 2, roofTop + h * 0.06);
        ctx.quadraticCurveTo(0, roofTop - h * 0.04, roofW / 2, roofTop + h * 0.06);
        ctx.lineTo(w * 0.44, -h * 0.58);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Tinted windscreen / rear glass with sky reflection streak
        const glassW = roofW * 0.82;
        const glassGrad = ctx.createLinearGradient(-glassW / 2, roofTop, glassW / 2, -h * 0.56);
        glassGrad.addColorStop(0, "#38BDF8");
        glassGrad.addColorStop(0.32, "#1E293B");
        glassGrad.addColorStop(0.55, "#090D16");
        glassGrad.addColorStop(1, "#334155");
        ctx.fillStyle = glassGrad;
        ctx.beginPath();
        ctx.roundRect(-glassW / 2, roofTop + h * 0.1, glassW, h * 0.3, Math.max(2, 4 * pt.scale));
        ctx.fill();

        // Side mirrors
        ctx.fillStyle = color;
        ctx.fillRect(-w * 0.56, -h * 0.64, w * 0.1, h * 0.09);
        ctx.fillRect(w * 0.46, -h * 0.64, w * 0.1, h * 0.09);

        // Crisp Australian white number plate
        if (w > 22) {
          ctx.fillStyle = "#F8FAFC";
          ctx.fillRect(-w * 0.13, -h * 0.34, w * 0.26, h * 0.11);
          ctx.fillStyle = "#1E293B";
          ctx.fillRect(-w * 0.1, -h * 0.3, w * 0.2, h * 0.03);
        }

        // Volumetric Headlights (oncoming) vs LED Tail/Hazard Bars with bloom!
        if (opts?.oncoming) {
          ctx.save();
          // Ground light pool
          const beam = ctx.createRadialGradient(0, -h * 0.1, w * 0.1, 0, h * 0.2, w * 1.1);
          beam.addColorStop(0, "rgba(254, 249, 195, 0.38)");
          beam.addColorStop(1, "rgba(254, 249, 195, 0)");
          ctx.fillStyle = beam;
          ctx.beginPath();
          ctx.ellipse(0, h * 0.06, w * 0.95, h * 0.32, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.shadowColor = "#FEF08A";
          ctx.shadowBlur = 16 * pt.scale;
          ctx.fillStyle = "#FEF9C3";
          ctx.beginPath();
          ctx.roundRect(-w * 0.44, -h * 0.48, w * 0.2, h * 0.12, 2);
          ctx.roundRect(w * 0.24, -h * 0.48, w * 0.2, h * 0.12, 2);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.save();
          const lightHex = opts?.hazardBlink ? "#FACC15" : "#FF2A55";
          ctx.shadowColor = lightHex;
          ctx.shadowBlur = (opts?.hazardBlink ? 18 : 12) * pt.scale;
          ctx.fillStyle = lightHex;
          ctx.beginPath();
          ctx.roundRect(-w * 0.45, -h * 0.48, w * 0.22, h * 0.12, 2);
          ctx.roundRect(w * 0.23, -h * 0.48, w * 0.22, h * 0.12, 2);
          ctx.fill();
          // Modern LED center tail bar
          if (!opts?.isVan) {
            ctx.fillStyle = "rgba(255, 42, 85, 0.55)";
            ctx.fillRect(-w * 0.23, -h * 0.45, w * 0.46, Math.max(1, h * 0.04));
          }
          ctx.restore();
        }
      }

      if (opts?.label && pt.scale > 0.12) {
        const fontSize = Math.max(9, Math.round(11 * pt.scale * 1.45));
        ctx.font = `900 ${fontSize}px monospace`;
        const tw = ctx.measureText(opts.label).width + 12;
        ctx.fillStyle = "rgba(9, 14, 26, 0.85)";
        ctx.strokeStyle = "#FACC15";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-tw / 2, -h - fontSize - 12, tw, fontSize + 6, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#FACC15";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(opts.label, 0, -h - fontSize / 2 - 9);
      }

      ctx.restore();
    };

    const drawRoadSign = (
      ctx: CanvasRenderingContext2D,
      distM: number,
      laneX: number,
      playerLaneX: number,
      kind: "STOP" | "SCHOOL_40" | "ROUNDABOUT" | "FINISH",
      curve = 0
    ) => {
      const pt = projectPoint(distM, laneX, playerLaneX, curve);
      if (!pt || pt.scale < 0.06) return;
      const s = pt.scale * 1.5;
      const poleH = 85 * s;

      ctx.save();
      ctx.translate(pt.x, pt.y);

      // Sign post
      ctx.strokeStyle = "#94A3B8";
      ctx.lineWidth = Math.max(1.5, 4 * s);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -poleH);
      ctx.stroke();

      if (kind === "STOP") {
        const r = 24 * s;
        ctx.translate(0, -poleH);
        ctx.fillStyle = "#E11D48";
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = Math.max(1, 3 * s);
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4 + Math.PI / 8;
          const rx = Math.cos(a) * r;
          const ry = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (r > 7) {
          ctx.fillStyle = "#FFFFFF";
          ctx.font = `bold ${Math.max(8, Math.round(r * 0.65))}px sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("STOP", 0, 1);
        }
      } else if (kind === "SCHOOL_40") {
        const w = 44 * s;
        const h = 58 * s;
        ctx.translate(0, -poleH - h * 0.35);
        ctx.fillStyle = "#FACC15";
        ctx.strokeStyle = "#0F172A";
        ctx.lineWidth = Math.max(1, 2 * s);
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, Math.max(2, 4 * s));
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = "#E11D48";
        ctx.lineWidth = Math.max(1.5, 3.5 * s);
        ctx.beginPath();
        ctx.arc(0, 0, w * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (w > 14) {
          ctx.fillStyle = "#0F172A";
          ctx.font = `bold ${Math.max(8, Math.round(w * 0.35))}px monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("40", 0, 1);
        }
      } else if (kind === "ROUNDABOUT") {
        const r = 24 * s;
        ctx.translate(0, -poleH);
        ctx.fillStyle = "#FACC15";
        ctx.strokeStyle = "#0F172A";
        ctx.lineWidth = Math.max(1, 2.5 * s);
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (r > 8) {
          ctx.fillStyle = "#0F172A";
          ctx.font = `bold ${Math.max(8, Math.round(r * 0.85))}px sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("↻", 0, 1);
        }
      } else if (kind === "FINISH") {
        const w = 68 * s;
        const h = 30 * s;
        ctx.translate(0, -poleH);
        ctx.fillStyle = "#16A34A";
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = Math.max(1, 2.5 * s);
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, 5 * s);
        ctx.fill();
        ctx.stroke();
        if (w > 16) {
          ctx.fillStyle = "#FFFFFF";
          ctx.font = `bold ${Math.max(8, Math.round(w * 0.2))}px monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("FINISH", 0, 1);
        }
      }

      ctx.restore();
    };

    const drawCheckpointGantry = (
      ctx: CanvasRenderingContext2D,
      distM: number,
      playerLaneX: number,
      curve: number,
      title: string,
      accentColor: string,
      checkered = false
    ) => {
      if (distM < 2 || distM > 155) return;
      const pL = projectPoint(distM, -1.68, playerLaneX, curve);
      const pR = projectPoint(distM, 1.68, playerLaneX, curve);
      if (!pL || !pR || pL.scale < 0.07) return;
      const s = pL.scale * 1.45;
      const archH = 122 * s;
      const barH = Math.max(8, 24 * s);
      const midX = (pL.x + pR.x) / 2;
      const topY = pL.y - archH;

      ctx.save();
      // Left & right metallic gantry pillars
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = Math.max(2, 6 * s);
      ctx.beginPath();
      ctx.moveTo(pL.x, pL.y);
      ctx.lineTo(pL.x, topY);
      ctx.moveTo(pR.x, pR.y);
      ctx.lineTo(pR.x, topY);
      ctx.stroke();

      // Overhead LED gantry header bar
      ctx.fillStyle = "#090D16";
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = Math.max(1.5, 2.5 * s);
      ctx.beginPath();
      ctx.roundRect(pL.x - 4 * s, topY - barH / 2, pR.x - pL.x + 8 * s, barH, Math.max(2, 5 * s));
      ctx.fill();
      ctx.stroke();

      if (checkered && barH > 10) {
        const cols = 12;
        const cw = (pR.x - pL.x) / cols;
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = c % 2 === 0 ? "#F8FAFC" : "#0F172A";
          ctx.fillRect(pL.x + c * cw, topY - barH / 2 + 2, cw, barH * 0.25);
        }
      }

      if (barH > 11) {
        ctx.fillStyle = accentColor;
        ctx.font = `900 ${Math.max(8, Math.round(barH * 0.56))}px monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(title, midX, topY + (checkered ? barH * 0.12 : 1));
      }
      ctx.restore();
    };

    const renderFrame = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.round(CANVAS_W * dpr);
      const targetH = Math.round(CANVAS_H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const s = simRef.current;
      const hazardBlink = Math.floor(s.elapsedSec * 2.6) % 2 === 0;
      const headLookShift = headCamEnabledRef.current
        ? -headPoseRef.current.yaw * 0.22
        : 0;
      const curve = s.roadCurve + headLookShift;
      const activeTurnRender =
        cfg.turns.find((t) => s.distM >= t.startM && s.distM <= t.endM) ?? null;
      const upcomingTurnRender = !activeTurnRender
        ? cfg.turns.find(
            (t) => t.startM - s.distM > 0 && t.startM - s.distM <= 65
          ) ?? null
        : null;

      // Subtle racing suspension micro-vibration & cockpit body roll
      const speedRatio = Math.min(1, s.speedKmh / 65);
      const roadBobY =
        runStateRef.current === "running"
          ? Math.sin(s.distM * 0.9) * 1.1 * speedRatio
          : 0;

      // 1. Rich Racing-Game Golden-Hour Australian Sky + Sun Lens Flare + Layered Clouds
      const skyGrad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
      skyGrad.addColorStop(0, "#050E24");
      skyGrad.addColorStop(0.32, "#0F2B5B");
      skyGrad.addColorStop(0.68, "#2563EB");
      skyGrad.addColorStop(0.88, "#F59E0B");
      skyGrad.addColorStop(1, "#FEF08A");
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, CANVAS_W, HORIZON_Y + 4);

      // Golden setting sun + atmospheric volumetric bloom
      const sunX = 610 - curve * 52;
      const sunY = 122;
      const sunOuter = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 155);
      sunOuter.addColorStop(0, "rgba(255, 251, 235, 0.98)");
      sunOuter.addColorStop(0.18, "rgba(253, 224, 71, 0.72)");
      sunOuter.addColorStop(0.45, "rgba(249, 115, 22, 0.26)");
      sunOuter.addColorStop(1, "rgba(249, 115, 22, 0)");
      ctx.fillStyle = sunOuter;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 155, 0, Math.PI * 2);
      ctx.fill();

      // Lit golden-rim cumulus clouds
      for (const cl of [
        { bx: 120, y: 52, r: 34 },
        { bx: 340, y: 38, r: 28 },
        { bx: 530, y: 62, r: 32 },
        { bx: 750, y: 46, r: 26 },
      ]) {
        const cx = ((cl.bx - curve * 42 + s.elapsedSec * 3.2) % (CANVAS_W + 160)) - 80;
        const cGrad = ctx.createLinearGradient(cx, cl.y - cl.r * 0.7, cx, cl.y + cl.r * 0.6);
        cGrad.addColorStop(0, "rgba(255, 255, 255, 0.36)");
        cGrad.addColorStop(1, "rgba(253, 186, 116, 0.18)");
        ctx.fillStyle = cGrad;
        ctx.beginPath();
        ctx.ellipse(cx, cl.y, cl.r * 2.1, cl.r * 0.56, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + cl.r * 0.9, cl.y - 7, cl.r * 1.35, cl.r * 0.48, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - cl.r * 0.75, cl.y - 3, cl.r * 1.1, cl.r * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Layer 1: Distant Blue Mountains ridge
      const mtnGrad = ctx.createLinearGradient(0, HORIZON_Y - 58, 0, HORIZON_Y);
      mtnGrad.addColorStop(0, "#1E2952");
      mtnGrad.addColorStop(1, "#0F172A");
      ctx.fillStyle = mtnGrad;
      ctx.beginPath();
      ctx.moveTo(0, HORIZON_Y);
      ctx.lineTo(0, HORIZON_Y - 18);
      ctx.quadraticCurveTo(140 - curve * 34, HORIZON_Y - 62, 290 - curve * 34, HORIZON_Y - 22);
      ctx.quadraticCurveTo(450 - curve * 34, HORIZON_Y - 54, 620 - curve * 34, HORIZON_Y - 18);
      ctx.quadraticCurveTo(730 - curve * 34, HORIZON_Y - 46, CANVAS_W, HORIZON_Y - 16);
      ctx.lineTo(CANVAS_W, HORIZON_Y);
      ctx.closePath();
      ctx.fill();

      // Layer 2: Subtle distant Australian coastal skyline silhouettes
      ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
      for (const b of [
        { x: 255, w: 14, h: 28 },
        { x: 273, w: 11, h: 20 },
        { x: 288, w: 18, h: 36 },
        { x: 310, w: 12, h: 24 },
        { x: 515, w: 16, h: 26 },
        { x: 534, w: 12, h: 19 },
      ]) {
        ctx.fillRect(b.x - curve * 24, HORIZON_Y - b.h, b.w, b.h);
      }

      // Layer 3: Closer sunlit eucalyptus rolling hills
      const hillGrad = ctx.createLinearGradient(0, HORIZON_Y - 28, 0, HORIZON_Y);
      hillGrad.addColorStop(0, "#14532D");
      hillGrad.addColorStop(1, "#062012");
      ctx.fillStyle = hillGrad;
      ctx.beginPath();
      ctx.moveTo(0, HORIZON_Y);
      ctx.quadraticCurveTo(160 - curve * 18, HORIZON_Y - 26, 370 - curve * 18, HORIZON_Y - 6);
      ctx.quadraticCurveTo(600 - curve * 18, HORIZON_Y - 30, CANVAS_W, HORIZON_Y - 6);
      ctx.lineTo(CANVAS_W, HORIZON_Y);
      ctx.closePath();
      ctx.fill();

      // 2. OutRun-Style Alternating Perspective Turf Strips (Intense Racing Speed Sense!)
      const SLICES = 36;
      const MAX_ROAD_M = 165;
      const slicePts: Array<{
        d: number;
        l: { x: number; y: number; scale: number };
        r: { x: number; y: number; scale: number };
        c1: { x: number; y: number; scale: number };
        c2: { x: number; y: number; scale: number };
      }> = [];

      for (let i = 0; i <= SLICES; i++) {
        const t = i / SLICES;
        // Exponential slice spacing: dense near bonnet, smooth to horizon!
        const d = Math.pow(t, 1.45) * MAX_ROAD_M;
        const l = projectPoint(d, -1.52, s.laneX, curve)!;
        const r = projectPoint(d, 1.52, s.laneX, curve)!;
        const c1 = projectPoint(d, 0.49, s.laneX, curve)!;
        const c2 = projectPoint(d, 0.56, s.laneX, curve)!;
        slicePts.push({ d, l, r, c1, c2 });
      }

      // Base ground fill
      ctx.fillStyle = "#0A2816";
      ctx.fillRect(0, HORIZON_Y, CANVAS_W, CANVAS_H - HORIZON_Y);

      // Draw scrolling alternating turf bands + textured asphalt + 3D kerbs back-to-front!
      const isCurvingRoad = Math.abs(s.roadCurve) > 0.14;
      for (let i = SLICES - 1; i >= 0; i--) {
        const far = slicePts[i + 1];
        const near = slicePts[i];
        const worldBand = Math.floor((s.distM + near.d) / 10);
        const alt = worldBand % 2 === 0;

        // Scrolling grass horizon strips
        ctx.fillStyle = alt ? "#14532D" : "#0F3D21";
        ctx.fillRect(0, far.l.y, CANVAS_W, Math.max(1, near.l.y - far.l.y + 1));

        // Subtle dirt shoulder verge beside kerbs
        const vergeFar = Math.max(3, 24 * far.l.scale);
        const vergeNear = Math.max(5, 34 * near.l.scale);
        ctx.fillStyle = alt ? "#3F3A2F" : "#332E24";
        ctx.beginPath();
        ctx.moveTo(far.l.x - vergeFar, far.l.y);
        ctx.lineTo(far.l.x, far.l.y);
        ctx.lineTo(near.l.x, near.l.y);
        ctx.lineTo(near.l.x - vergeNear, near.l.y);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(far.r.x, far.r.y);
        ctx.lineTo(far.r.x + vergeFar, far.r.y);
        ctx.lineTo(near.r.x + vergeNear, near.r.y);
        ctx.lineTo(near.r.x, near.r.y);
        ctx.closePath();
        ctx.fill();

        // Rich dark racing-lab asphalt slice
        ctx.fillStyle = alt ? "#1F2937" : "#161F2E";
        ctx.beginPath();
        ctx.moveTo(far.l.x, far.l.y);
        ctx.lineTo(far.r.x, far.r.y);
        ctx.lineTo(near.r.x, near.r.y);
        ctx.lineTo(near.l.x, near.l.y);
        ctx.closePath();
        ctx.fill();

        // Subtle sunlit sheen down the centre of eastbound lanes
        if (i < 22) {
          ctx.fillStyle = alt
            ? "rgba(255, 255, 255, 0.035)"
            : "rgba(56, 189, 248, 0.02)";
          const midFarX = (far.l.x + far.c1.x) / 2;
          const midNearX = (near.l.x + near.c1.x) / 2;
          const shineWFar = (far.c1.x - far.l.x) * 0.25;
          const shineWNear = (near.c1.x - near.l.x) * 0.25;
          ctx.beginPath();
          ctx.moveTo(midFarX - shineWFar, far.l.y);
          ctx.lineTo(midFarX + shineWFar, far.l.y);
          ctx.lineTo(midNearX + shineWNear, near.l.y);
          ctx.lineTo(midNearX - shineWNear, near.l.y);
          ctx.closePath();
          ctx.fill();
        }

        // Crisp 3D Motorsport Red/White Rumble Kerbs on Turns & Slate Kerbs on Straights
        const kerbWFar = Math.max(2, 12 * far.l.scale);
        const kerbWNear = Math.max(4, 18 * near.l.scale);
        ctx.fillStyle = isCurvingRoad
          ? alt
            ? "#E11D48"
            : "#F8FAFC"
          : alt
          ? "#CBD5E1"
          : "#475569";
        ctx.beginPath();
        ctx.moveTo(far.l.x - kerbWFar, far.l.y);
        ctx.lineTo(far.l.x, far.l.y);
        ctx.lineTo(near.l.x, near.l.y);
        ctx.lineTo(near.l.x - kerbWNear, near.l.y);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(far.r.x, far.r.y);
        ctx.lineTo(far.r.x + kerbWFar, far.r.y);
        ctx.lineTo(near.r.x + kerbWNear, near.r.y);
        ctx.lineTo(near.r.x, near.r.y);
        ctx.closePath();
        ctx.fill();
      }

      // Warm golden horizon atmospheric glow
      const hazeGrad = ctx.createLinearGradient(0, HORIZON_Y - 14, 0, HORIZON_Y + 26);
      hazeGrad.addColorStop(0, "rgba(253, 224, 71, 0)");
      hazeGrad.addColorStop(0.5, "rgba(253, 224, 71, 0.22)");
      hazeGrad.addColorStop(1, "rgba(253, 224, 71, 0)");
      ctx.fillStyle = hazeGrad;
      ctx.fillRect(0, HORIZON_Y - 14, CANVAS_W, 40);

      // AR DRIVING-LAB IDEAL RACING LINE CHEVRONS projected onto legal AU lane!
      const idealLaneX =
        cfg.parkedVanM !== undefined &&
        cfg.parkedVanM - s.distM > -8 &&
        cfg.parkedVanM - s.distM < 62
          ? 0.0 // Smooth merge right around parked van
          : -1.0; // Legal Keep-Left AU lane
      const offLineErr = Math.abs(s.laneX - idealLaneX);
      const chevronColor =
        s.laneX > 0.35
          ? "rgba(244, 63, 94, 0.72)"
          : offLineErr > 0.45
          ? "rgba(250, 204, 21, 0.55)"
          : "rgba(34, 197, 94, 0.48)";
      const chevSpacing = 14;
      const firstAR = chevSpacing - (s.distM % chevSpacing);
      for (let d = firstAR; d < 95; d += chevSpacing) {
        const pTip = projectPoint(d + 4.5, idealLaneX, s.laneX, curve);
        const pBL = projectPoint(d, idealLaneX - 0.28, s.laneX, curve);
        const pBR = projectPoint(d, idealLaneX + 0.28, s.laneX, curve);
        if (pTip && pBL && pBR && pTip.scale > 0.12) {
          ctx.strokeStyle = chevronColor;
          ctx.lineWidth = Math.max(1.5, 4.2 * pTip.scale);
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.beginPath();
          ctx.moveTo(pBL.x, pBL.y);
          ctx.lineTo(pTip.x, pTip.y);
          ctx.lineTo(pBR.x, pBR.y);
          ctx.stroke();
        }
      }

      // High-speed subtle radial motion-blur speed lines at edge of windscreen (>42 km/h)
      if (s.speedKmh > 42 && runStateRef.current === "running") {
        const intensity = Math.min(0.28, ((s.speedKmh - 42) / 35) * 0.28);
        ctx.save();
        ctx.strokeStyle = `rgba(224, 242, 254, ${intensity.toFixed(2)})`;
        ctx.lineWidth = 1.5;
        for (let k = 0; k < 10; k++) {
          const ang = (k / 10) * Math.PI * 2 + s.elapsedSec * 4;
          const r1 = 230 + ((k * 37) % 70);
          const r2 = r1 + 65;
          ctx.beginPath();
          ctx.moveTo(CANVAS_W / 2 + Math.cos(ang) * r1, HORIZON_Y + 40 + Math.sin(ang) * r1 * 0.55);
          ctx.lineTo(CANVAS_W / 2 + Math.cos(ang) * r2, HORIZON_Y + 40 + Math.sin(ang) * r2 * 0.55);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Apply subtle suspension vertical shift to foreground world elements
      void roadBobY;

      // Reflective Cat's-Eye Road Studs along the centre dividing line
      const studSpacing = 20;
      const firstStud = studSpacing - (s.distM % studSpacing);
      for (let d = firstStud; d < 140; d += studSpacing) {
        const sp = projectPoint(d, 0.525, s.laneX, curve);
        if (sp && sp.scale > 0.1) {
          ctx.fillStyle = "#FACC15";
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, Math.max(1.2, 2.8 * sp.scale), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Subtle School Zone golden tarmac tint when inside/approaching
      if (cfg.schoolStartM !== undefined && cfg.schoolEndM !== undefined) {
        const d1 = Math.max(0, cfg.schoolStartM - s.distM);
        const d2 = Math.min(165, cfg.schoolEndM - s.distM);
        if (d2 > d1 && d2 > 0) {
          const steps = 6;
          for (let i = 0; i < steps; i++) {
            const sd1 = d1 + ((d2 - d1) * i) / steps;
            const sd2 = d1 + ((d2 - d1) * (i + 1)) / steps;
            const aL = projectPoint(sd1, -1.5, s.laneX, curve);
            const aR = projectPoint(sd1, 0.5, s.laneX, curve);
            const bL = projectPoint(sd2, -1.5, s.laneX, curve);
            const bR = projectPoint(sd2, 0.5, s.laneX, curve);
            if (aL && aR && bL && bR) {
              ctx.fillStyle = "rgba(250, 204, 21, 0.12)";
              ctx.beginPath();
              ctx.moveTo(bL.x, bL.y);
              ctx.lineTo(bR.x, bR.y);
              ctx.lineTo(aR.x, aR.y);
              ctx.lineTo(aL.x, aL.y);
              ctx.closePath();
              ctx.fill();
            }
          }
        }
      }

      // Curved outer white kerbs
      ctx.strokeStyle = "#94A3B8";
      ctx.lineWidth = 4;
      ctx.beginPath();
      slicePts.forEach((pt, idx) =>
        idx === 0 ? ctx.moveTo(pt.l.x, pt.l.y) : ctx.lineTo(pt.l.x, pt.l.y)
      );
      slicePts.forEach((pt, idx) =>
        idx === 0 ? ctx.moveTo(pt.r.x, pt.r.y) : ctx.lineTo(pt.r.x, pt.r.y)
      );
      ctx.stroke();

      // Curved Double Solid White Centre Dividing Line at laneX = +0.52
      ctx.strokeStyle = "#F8FAFC";
      ctx.lineWidth = 3;
      ctx.beginPath();
      slicePts.forEach((pt, idx) =>
        idx === 0 ? ctx.moveTo(pt.c1.x, pt.c1.y) : ctx.lineTo(pt.c1.x, pt.c1.y)
      );
      slicePts.forEach((pt, idx) =>
        idx === 0 ? ctx.moveTo(pt.c2.x, pt.c2.y) : ctx.lineTo(pt.c2.x, pt.c2.y)
      );
      ctx.stroke();

      // Yellow Australian Chevron Turn Boards (>>> / <<<) along outer bend edge!
      const chevronTurn = activeTurnRender ?? upcomingTurnRender;
      if (chevronTurn) {
        const outsideLaneX = chevronTurn.direction === "right" ? -1.82 : 1.82;
        const chevArrow = chevronTurn.direction === "right" ? "»" : "«";
        for (
          let m = chevronTurn.startM;
          m <= chevronTurn.endM;
          m += 22
        ) {
          const dChev = m - s.distM;
          if (dChev < 3 || dChev > 145) continue;
          const cp = projectPoint(dChev, outsideLaneX, s.laneX, curve);
          if (!cp || cp.scale < 0.08) continue;
          const sz = cp.scale * 1.4;
          const bw = 34 * sz;
          const bh = 22 * sz;
          ctx.save();
          ctx.translate(cp.x, cp.y - 36 * sz);
          ctx.fillStyle = "#FACC15";
          ctx.strokeStyle = "#0F172A";
          ctx.lineWidth = Math.max(1, 2 * sz);
          ctx.beginPath();
          ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 3 * sz);
          ctx.fill();
          ctx.stroke();
          if (bw > 10) {
            ctx.fillStyle = "#0F172A";
            ctx.font = `900 ${Math.max(9, Math.round(bh * 0.85))}px sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(chevArrow, 0, 1);
          }
          ctx.restore();
        }
      }

      // Scrolling Dashed Lane Divider between Left & Right Eastbound lanes (laneX = -0.50)
      const dashSpacing = 18;
      const firstDash = dashSpacing - (s.distM % dashSpacing);
      for (let d = firstDash; d < 160; d += dashSpacing) {
        const p1 = projectPoint(d, -0.5, s.laneX, curve);
        const p2 = projectPoint(d + 7, -0.5, s.laneX, curve);
        if (p1 && p2) {
          ctx.strokeStyle = "#CBD5E1";
          ctx.lineWidth = Math.max(1.5, 4.5 * p1.scale);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      }

      // Scrolling Australian Roadside Guideposts + Layered Sunlit Eucalyptus Gum Trees!
      const postSpacing = 22;
      const firstPost = postSpacing - (s.distM % postSpacing);
      for (let d = 148; d >= firstPost; d -= postSpacing) {
        for (const sideLane of [-1.68, 1.68]) {
          const gp = projectPoint(d, sideLane, s.laneX, curve);
          if (!gp || gp.scale < 0.06) continue;
          const sz = gp.scale * 1.35;
          ctx.fillStyle = "#E2E8F0";
          ctx.fillRect(gp.x - 2 * sz, gp.y - 22 * sz, 4 * sz, 22 * sz);
          // Real AU guidepost reflectors: red on left, white on right!
          ctx.fillStyle = sideLane < 0 ? "#EF4444" : "#F8FAFC";
          ctx.fillRect(gp.x - 2 * sz, gp.y - 19 * sz, 4 * sz, 5 * sz);
        }
      }

      const treeSpacing = 30;
      const firstTree = treeSpacing - (s.distM % treeSpacing);
      for (let d = 158; d >= firstTree; d -= treeSpacing) {
        for (const sideLane of [-2.22, 2.3]) {
          const tp = projectPoint(d, sideLane, s.laneX, curve);
          if (!tp || tp.scale < 0.05) continue;
          const sz = tp.scale * 1.5;

          // Cast shadow on grass verge
          ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
          ctx.beginPath();
          ctx.ellipse(tp.x - 8 * sz, tp.y + 1, 24 * sz, 6 * sz, 0, 0, Math.PI * 2);
          ctx.fill();

          // Tapered eucalyptus trunk + Y-branch
          ctx.fillStyle = "#6B4F3B";
          ctx.beginPath();
          ctx.moveTo(tp.x - 5 * sz, tp.y);
          ctx.lineTo(tp.x - 2.5 * sz, tp.y - 46 * sz);
          ctx.lineTo(tp.x + 2.5 * sz, tp.y - 46 * sz);
          ctx.lineTo(tp.x + 5 * sz, tp.y);
          ctx.closePath();
          ctx.fill();

          // Multi-cluster sunlit canopy (dark shade base + mid eucalyptus + golden highlight)
          ctx.fillStyle = "#0F3D24";
          ctx.beginPath();
          ctx.arc(tp.x - 10 * sz, tp.y - 50 * sz, 18 * sz, 0, Math.PI * 2);
          ctx.arc(tp.x + 11 * sz, tp.y - 52 * sz, 17 * sz, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#166534";
          ctx.beginPath();
          ctx.arc(tp.x, tp.y - 62 * sz, 22 * sz, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#22C55E";
          ctx.beginPath();
          ctx.arc(tp.x + 6 * sz, tp.y - 68 * sz, 11 * sz, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 4. Painted Road Features + Overhead Racing-Lab Checkpoint Gantries!
      if (cfg.stopLineM !== undefined) {
        const dStop = cfg.stopLineM - s.distM;
        if (dStop > -2 && dStop < 160) {
          const sL = projectPoint(dStop, -1.48, s.laneX, curve);
          const sR = projectPoint(dStop, 0.48, s.laneX, curve);
          if (sL && sR) {
            ctx.strokeStyle = s.stopCompleted ? "#22C55E" : "#FFFFFF";
            ctx.lineWidth = Math.max(2, 12 * sL.scale);
            ctx.beginPath();
            ctx.moveTo(sL.x, sL.y);
            ctx.lineTo(sR.x, sR.y);
            ctx.stroke();
          }
          drawCheckpointGantry(
            ctx,
            dStop,
            s.laneX,
            curve,
            s.stopCompleted ? "✓ STOP CLEARED" : "CHECKPOINT · FULL STOP",
            s.stopCompleted ? "#4ADE80" : "#FB7185"
          );
          drawRoadSign(ctx, dStop, -1.72, s.laneX, "STOP", curve);
        }
        // Cross-traffic vehicle gliding right-to-left just past STOP line!
        const dCross = cfg.stopLineM + 8 - s.distM;
        if (dCross > 0 && dCross < 160) {
          drawProjectedCar(ctx, dCross, s.crossTrafficX, s.laneX, "#38BDF8", {
            label: "CROSS TRAFFIC",
            curve,
          });
        }
      }

      if (cfg.roundaboutGiveWayM !== undefined) {
        const dRb = cfg.roundaboutGiveWayM - s.distM;
        if (dRb > -2 && dRb < 160) {
          const gL = projectPoint(dRb, -1.48, s.laneX, curve);
          const gR = projectPoint(dRb, 0.48, s.laneX, curve);
          if (gL && gR) {
            ctx.strokeStyle = "#FFFFFF";
            ctx.lineWidth = Math.max(2, 8 * gL.scale);
            ctx.setLineDash([12, 8]);
            ctx.beginPath();
            ctx.moveTo(gL.x, gL.y);
            ctx.lineTo(gR.x, gR.y);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          drawCheckpointGantry(
            ctx,
            dRb,
            s.laneX,
            curve,
            "ROUNDABOUT · GIVE WAY RIGHT",
            "#FACC15"
          );
          drawRoadSign(ctx, dRb, -1.72, s.laneX, "ROUNDABOUT", curve);
        }
        const dCirc = cfg.roundaboutGiveWayM + 10 - s.distM;
        if (dCirc > 0 && dCirc < 160) {
          drawProjectedCar(ctx, dCirc, s.crossTrafficX, s.laneX, "#FB7185", {
            label: "GIVE WAY RIGHT",
            curve,
          });
        }
      }

      if (cfg.schoolStartM !== undefined) {
        const dSch = cfg.schoolStartM - s.distM;
        if (dSch > -2 && dSch < 165) {
          const yL = projectPoint(dSch, -1.48, s.laneX, curve);
          const yR = projectPoint(dSch, 0.48, s.laneX, curve);
          if (yL && yR) {
            ctx.strokeStyle = "#FACC15";
            ctx.lineWidth = Math.max(2, 9 * yL.scale);
            ctx.beginPath();
            ctx.moveTo(yL.x, yL.y);
            ctx.lineTo(yR.x, yR.y);
            ctx.stroke();
          }
          drawCheckpointGantry(
            ctx,
            dSch,
            s.laneX,
            curve,
            "40 KM/H SCHOOL ZONE",
            "#FACC15"
          );
          drawRoadSign(ctx, dSch, -1.75, s.laneX, "SCHOOL_40", curve);
        }
      }

      if (cfg.zebraCrossingM !== undefined) {
        const dZeb = cfg.zebraCrossingM - s.distM;
        if (dZeb > -4 && dZeb < 160) {
          for (let lx = -1.35; lx <= 0.35; lx += 0.32) {
            const z1 = projectPoint(dZeb, lx, s.laneX, curve);
            const z2 = projectPoint(dZeb + 6, lx, s.laneX, curve);
            if (z1 && z2) {
              ctx.strokeStyle = "#FFFFFF";
              ctx.lineWidth = Math.max(2, 16 * z1.scale);
              ctx.beginPath();
              ctx.moveTo(z1.x, z1.y);
              ctx.lineTo(z2.x, z2.y);
              ctx.stroke();
            }
          }
          // Animated striding pedestrian walking across zebra crossing
          const pedPt = projectPoint(dZeb + 2, s.zebraPedLaneX, s.laneX, curve);
          if (pedPt && pedPt.scale > 0.06) {
            const ps = pedPt.scale * 1.65;
            const stride = Math.sin(s.elapsedSec * 9) * 5 * ps;
            // Shadow
            ctx.fillStyle = "rgba(0,0,0,0.4)";
            ctx.beginPath();
            ctx.ellipse(pedPt.x, pedPt.y + 1, 10 * ps, 3 * ps, 0, 0, Math.PI * 2);
            ctx.fill();
            // Legs
            ctx.strokeStyle = "#0F172A";
            ctx.lineWidth = Math.max(1.5, 4 * ps);
            ctx.beginPath();
            ctx.moveTo(pedPt.x - 3 * ps, pedPt.y - 14 * ps);
            ctx.lineTo(pedPt.x - 3 * ps - stride, pedPt.y);
            ctx.moveTo(pedPt.x + 3 * ps, pedPt.y - 14 * ps);
            ctx.lineTo(pedPt.x + 3 * ps + stride, pedPt.y);
            ctx.stroke();
            // Hi-vis jacket torso
            ctx.fillStyle = "#F97316";
            ctx.beginPath();
            ctx.roundRect(pedPt.x - 8 * ps, pedPt.y - 34 * ps, 16 * ps, 21 * ps, 4 * ps);
            ctx.fill();
            ctx.fillStyle = "#FEF08A";
            ctx.fillRect(pedPt.x - 8 * ps, pedPt.y - 24 * ps, 16 * ps, 3.5 * ps);
            // Head
            ctx.fillStyle = "#FDE68A";
            ctx.beginPath();
            ctx.arc(pedPt.x, pedPt.y - 42 * ps, 6.5 * ps, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Checkered Racing-Lab Finish Gate Arch!
      const dFinish = cfg.totalLengthM - s.distM;
      if (dFinish > 0 && dFinish < 165) {
        const fL = projectPoint(dFinish, -1.48, s.laneX, curve);
        const fR = projectPoint(dFinish, 0.48, s.laneX, curve);
        if (fL && fR) {
          ctx.strokeStyle = "#22C55E";
          ctx.lineWidth = Math.max(3, 12 * fL.scale);
          ctx.beginPath();
          ctx.moveTo(fL.x, fL.y);
          ctx.lineTo(fR.x, fR.y);
          ctx.stroke();
        }
        drawCheckpointGantry(
          ctx,
          dFinish,
          s.laneX,
          curve,
          "ROAD TEST FINISH",
          "#4ADE80",
          true
        );
        drawRoadSign(ctx, dFinish, -1.72, s.laneX, "FINISH", curve);
      }

      // 5. Render 3D-Projected Vehicles (sorted far to near)
      const actors: Array<{ dist: number; draw: () => void }> = [];

      const dOncoming = s.oncomingCarM - s.distM;
      if (dOncoming > 1 && dOncoming < 165) {
        actors.push({
          dist: dOncoming,
          draw: () =>
            drawProjectedCar(ctx, dOncoming, 1.05, s.laneX, "#94A3B8", {
              oncoming: true,
              curve,
            }),
        });
      }

      if (cfg.parkedVanM !== undefined) {
        const dVan = cfg.parkedVanM - s.distM;
        if (dVan > 0 && dVan < 165) {
          actors.push({
            dist: dVan,
            draw: () =>
              drawProjectedCar(ctx, dVan, -1.0, s.laneX, "#F97316", {
                isVan: true,
                hazardBlink,
                label: "PARKED HAZARD",
                curve,
              }),
          });
        }
        const dCyc = s.blindSpotCyclistM - s.distM;
        if (dCyc > 1 && dCyc < 165) {
          actors.push({
            dist: dCyc,
            draw: () =>
              drawProjectedCar(ctx, dCyc, 0.0, s.laneX, "#22D3EE", {
                isCyclist: true,
                label: s.headCheckTimer > 0 ? "CYCLIST" : undefined,
                curve,
              }),
          });
        }
      }

      actors.sort((a, b) => b.dist - a.dist);
      for (const a of actors) a.draw();

      // 6. AUSTRALIAN RIGHT-HAND-DRIVE COCKPIT & WINDSCREEN INTERIOR OVERLAY
      // A-pillars (left & right windscreen frame)
      ctx.fillStyle = "#0B1120";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(44, 0);
      ctx.lineTo(18, DASH_Y);
      ctx.lineTo(0, DASH_Y);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(CANVAS_W, 0);
      ctx.lineTo(CANVAS_W - 44, 0);
      ctx.lineTo(CANVAS_W - 18, DASH_Y);
      ctx.lineTo(CANVAS_W, DASH_Y);
      ctx.closePath();
      ctx.fill();

      // Metallic Car Bonnet with subtle sheen & power-bulge lines peeking over dashboard
      const bonnetGrad = ctx.createLinearGradient(0, DASH_Y - 22, 0, DASH_Y + 26);
      bonnetGrad.addColorStop(0, "#EAB308");
      bonnetGrad.addColorStop(0.55, "#CA8A04");
      bonnetGrad.addColorStop(1, "#854D0E");
      ctx.fillStyle = bonnetGrad;
      ctx.beginPath();
      ctx.moveTo(132, DASH_Y + 6);
      ctx.quadraticCurveTo(CANVAS_W / 2, DASH_Y - 24, CANVAS_W - 132, DASH_Y + 6);
      ctx.lineTo(CANVAS_W - 88, DASH_Y + 28);
      ctx.lineTo(88, DASH_Y + 28);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(254, 240, 138, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(260, DASH_Y + 10);
      ctx.lineTo(295, DASH_Y - 12);
      ctx.moveTo(CANVAS_W - 260, DASH_Y + 10);
      ctx.lineTo(CANVAS_W - 295, DASH_Y - 12);
      ctx.stroke();

      // Subtle windscreen glass top sun-visor tint
      const visorGrad = ctx.createLinearGradient(0, 0, 0, 56);
      visorGrad.addColorStop(0, "rgba(2, 6, 23, 0.52)");
      visorGrad.addColorStop(1, "rgba(2, 6, 23, 0)");
      ctx.fillStyle = visorGrad;
      ctx.fillRect(0, 0, CANVAS_W, 56);

      // L-Plate Sticker on top-left windscreen corner!
      ctx.save();
      ctx.translate(58, 18);
      ctx.fillStyle = "#FACC15";
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(0, 0, 36, 36, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#0F172A";
      ctx.font = "900 22px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("L", 18, 19);
      ctx.restore();

      // Top-Center Rear-View Mirror with LIVE miniature sky + road reflection!
      ctx.save();
      const mrW = 212;
      const mrH = 46;
      const mrX = CANVAS_W / 2 - mrW / 2;
      const mrY = 12;
      ctx.fillStyle = "#090D16";
      ctx.strokeStyle = s.mirrorPopupTimer > 0 ? "#38BDF8" : "#64748B";
      ctx.lineWidth = s.mirrorPopupTimer > 0 ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.roundRect(mrX, mrY, mrW, mrH, 12);
      ctx.fill();
      ctx.stroke();
      // Clip inside mirror glass for live rear reflection
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(mrX + 5, mrY + 5, mrW - 10, mrH - 10, 8);
      ctx.clip();
      // Mini reflected sky & rear road
      ctx.fillStyle = "#1E3A8A";
      ctx.fillRect(mrX + 5, mrY + 5, mrW - 10, 14);
      ctx.fillStyle = "#14532D";
      ctx.fillRect(mrX + 5, mrY + 19, mrW - 10, 22);
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.moveTo(CANVAS_W / 2 - 20, mrY + 19);
      ctx.lineTo(CANVAS_W / 2 + 20, mrY + 19);
      ctx.lineTo(CANVAS_W / 2 + 64, mrY + 41);
      ctx.lineTo(CANVAS_W / 2 - 64, mrY + 41);
      ctx.closePath();
      ctx.fill();
      // Glass reflection overlay
      ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
      ctx.fillRect(mrX + 5, mrY + 5, mrW - 10, mrH - 10);
      ctx.restore();

      ctx.fillStyle = s.mirrorPopupTimer > 0 ? "#4ADE80" : "#E2E8F0";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        s.mirrorPopupTimer > 0
          ? "MIRROR CHECKED ✓ REAR CLEAR"
          : headCamEnabledRef.current
          ? "↑ LOOK UP — REAR MIRROR"
          : "REAR MIRROR (CLICK / M)",
        CANVAS_W / 2,
        mrY + mrH / 2
      );
      ctx.restore();

      // Left-Side Mirror / Blind-Spot Popup when Head Turned Left (or Left Windscreen Clicked)
      if (s.leftCheckTimer > 0) {
        ctx.save();
        const lx = 26;
        const ly = 148;
        ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
        ctx.strokeStyle = "#60A5FA";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(lx, ly, 198, 76, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#60A5FA";
        ctx.font = "bold 10px monospace";
        ctx.textAlign = "center";
        ctx.fillText("LEFT SIDE MIRROR CHECK", lx + 99, ly + 20);
        ctx.fillStyle = "#4ADE80";
        ctx.font = "bold 13px sans-serif";
        ctx.fillText("✓ LEFT KERB & LANE CLEAR", lx + 99, ly + 44);
        ctx.fillStyle = "#CBD5E1";
        ctx.font = "10px sans-serif";
        ctx.fillText("Safe to keep left / return left", lx + 99, ly + 63);
        ctx.restore();
      }

      // Top-Right Route Progress + Live Turn-by-Turn GPS Timer Widget
      const progressPct = Math.min(100, Math.round((s.distM / cfg.totalLengthM) * 100));
      const remSec = Math.max(0, Math.ceil(cfg.timeLimitSec - s.elapsedSec));
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.strokeStyle = remSec <= 12 ? "#E11D48" : "#334155";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(CANVAS_W - 196, 14, 152, 34, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#16A34A";
      ctx.fillRect(CANVAS_W - 188, 37, (136 * progressPct) / 100, 5);
      ctx.fillStyle = "#F8FAFC";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "left";
      ctx.fillText(`ROUTE ${progressPct}%`, CANVAS_W - 188, 29);
      ctx.fillStyle = remSec <= 12 ? "#FB7185" : "#FACC15";
      ctx.textAlign = "right";
      ctx.fillText(`⏱ ${remSec}s`, CANVAS_W - 52, 29);
      ctx.restore();

      // Glowing Turn-by-Turn GPS Guidance Box with Live Turn Timer!
      const navTurn = activeTurnRender ?? upcomingTurnRender;
      if (navTurn && runStateRef.current === "running") {
        const isNow = Boolean(activeTurnRender);
        const turnDone = Boolean(s.completedTurnIds[navTurn.id]);
        const arrowSym = navTurn.direction === "right" ? "↱" : "↰";
        const distToTurn = Math.max(0, Math.round(navTurn.startM - s.distM));
        ctx.save();
        const gx = CANVAS_W - 224;
        const gy = 56;
        ctx.fillStyle = "rgba(15, 23, 42, 0.93)";
        ctx.strokeStyle = turnDone
          ? "#22C55E"
          : isNow
          ? "#FACC15"
          : "#38BDF8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(gx, gy, 180, 56, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = turnDone ? "#4ADE80" : isNow ? "#FACC15" : "#38BDF8";
        ctx.font = "900 24px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(arrowSym, gx + 24, gy + 28);

        ctx.textAlign = "left";
        ctx.font = "900 10px monospace";
        ctx.fillText(
          turnDone
            ? "✓ TURN COMPLETE"
            : isNow
            ? `TURN ${navTurn.direction.toUpperCase()} · ${s.turnTimerLeftSec.toFixed(1)}s`
            : `${navTurn.direction.toUpperCase()} TURN IN ${distToTurn}m`,
          gx + 46,
          gy + 20
        );

        ctx.fillStyle = "#E2E8F0";
        ctx.font = "bold 10px sans-serif";
        ctx.fillText(
          isNow
            ? `Hold ${navTurn.direction === "right" ? "D / →" : "A / ←"} · ≤${navTurn.maxSafeSpeedKmh} km/h`
            : `Advisory ≤${navTurn.maxSafeSpeedKmh} km/h`,
          gx + 46,
          gy + 39
        );
        ctx.restore();
      }

      // Right-Side Blind-Spot Head Check Window Popup when SPACE/H pressed!
      if (s.headCheckTimer > 0) {
        const cyclistInBlindSpot =
          cfg.parkedVanM !== undefined &&
          Math.abs(s.blindSpotCyclistM - s.distM) < 28;
        ctx.save();
        const bx = CANVAS_W - 240;
        const by = 115;
        ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
        ctx.strokeStyle = cyclistInBlindSpot ? "#E11D48" : "#22C55E";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(bx, by, 210, 82, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#FACC15";
        ctx.font = "bold 10px monospace";
        ctx.textAlign = "center";
        ctx.fillText("RIGHT BLIND-SPOT HEAD CHECK", bx + 105, by + 20);
        ctx.fillStyle = cyclistInBlindSpot ? "#FB7185" : "#4ADE80";
        ctx.font = "bold 13px sans-serif";
        ctx.fillText(
          cyclistInBlindSpot ? "⚠ CYCLIST BESIDE YOU!" : "✓ RIGHT LANE CLEAR!",
          bx + 105,
          by + 48
        );
        ctx.fillStyle = "#CBD5E1";
        ctx.font = "10px sans-serif";
        ctx.fillText(
          cyclistInBlindSpot ? "Hold left & let cyclist pass" : "Safe to merge right (D)",
          bx + 105,
          by + 68
        );
        ctx.restore();
      }

      // Stop Hold Windscreen Progress Ring when holding 0 km/h at STOP line
      if (s.stopHoldSec > 0 && !s.stopCompleted) {
        const frac = Math.min(1, s.stopHoldSec / 1.5);
        ctx.save();
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.beginPath();
        ctx.roundRect(CANVAS_W / 2 - 115, 72, 230, 44, 12);
        ctx.fill();
        ctx.strokeStyle = "#FACC15";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#FACC15";
        ctx.fillRect(CANVAS_W / 2 - 100, 102, 200 * frac, 6);
        ctx.font = "bold 12px monospace";
        ctx.textAlign = "center";
        ctx.fillText(
          `HOLDING STOP: ${s.stopHoldSec.toFixed(1)}s / 1.5s`,
          CANVAS_W / 2,
          91
        );
        ctx.restore();
      }

      // 7. AAA Sport-Coupe Dashboard Console, Racing-Lab Telemetry Cluster & RHD Steering Wheel!
      const dashGrad = ctx.createLinearGradient(0, DASH_Y - 6, 0, CANVAS_H);
      dashGrad.addColorStop(0, "#1E293B");
      dashGrad.addColorStop(0.22, "#0F172A");
      dashGrad.addColorStop(1, "#05070D");
      ctx.fillStyle = dashGrad;
      ctx.beginPath();
      ctx.moveTo(0, DASH_Y + 12);
      ctx.quadraticCurveTo(CANVAS_W / 2, DASH_Y - 14, CANVAS_W, DASH_Y + 12);
      ctx.lineTo(CANVAS_W, CANVAS_H);
      ctx.lineTo(0, CANVAS_H);
      ctx.closePath();
      ctx.fill();
      // Ambient cockpit LED trim strip (cyan/emerald racing dash accent!)
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(22, DASH_Y + 13);
      ctx.quadraticCurveTo(CANVAS_W / 2, DASH_Y - 11, CANVAS_W - 22, DASH_Y + 13);
      ctx.stroke();

      // Digital Racing-Lab Instrument Binnacle (Gran Turismo Curved Tachometer Arc!)
      const wheelX = 568;
      const wheelY = 472;
      const binnacleGrad = ctx.createLinearGradient(wheelX, DASH_Y + 4, wheelX, DASH_Y + 76);
      binnacleGrad.addColorStop(0, "#090E1B");
      binnacleGrad.addColorStop(1, "#020617");
      ctx.fillStyle = binnacleGrad;
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(wheelX - 102, DASH_Y + 4, 204, 68, 16);
      ctx.fill();
      ctx.stroke();

      // Glowing Curved Tachometer / Speed Arc Gauge
      const rpmFrac = Math.min(1, s.speedKmh / 70);
      const gearNum =
        s.speedKmh < 1
          ? "P"
          : s.speedKmh < 18
          ? "1"
          : s.speedKmh < 36
          ? "2"
          : s.speedKmh < 54
          ? "3"
          : "4";
      const arcStart = Math.PI * 1.12;
      const arcSpan = Math.PI * 0.76;
      // Track arc background
      ctx.strokeStyle = "#1E293B";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(wheelX, DASH_Y + 64, 52, arcStart, arcStart + arcSpan);
      ctx.stroke();
      // Active lit arc
      const arcColor =
        rpmFrac > 0.82 ? "#FB7185" : rpmFrac > 0.55 ? "#FACC15" : "#38BDF8";
      ctx.save();
      ctx.shadowColor = arcColor;
      ctx.shadowBlur = 10;
      ctx.strokeStyle = arcColor;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(wheelX, DASH_Y + 64, 52, arcStart, arcStart + arcSpan * Math.max(0.03, rpmFrac));
      ctx.stroke();
      ctx.restore();

      // Dash Turn Indicator Arrows with glow
      ctx.font = "bold 18px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle =
        s.indicator === "left" && s.indicatorBlinkOn ? "#4ADE80" : "#1E293B";
      ctx.fillText("◀", wheelX - 78, DASH_Y + 42);
      ctx.fillStyle =
        s.indicator === "right" && s.indicatorBlinkOn ? "#4ADE80" : "#1E293B";
      ctx.fillText("▶", wheelX + 78, DASH_Y + 42);

      // Large Digital Speed Readout + Auto Gear Badge
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 26px monospace";
      ctx.fillText(`${Math.round(s.speedKmh)}`, wheelX, DASH_Y + 44);
      ctx.fillStyle = "#94A3B8";
      ctx.font = "bold 9px monospace";
      ctx.fillText(`KM/H · GEAR ${gearNum}`, wheelX, DASH_Y + 60);

      // Sport Leather-Wrapped Australian RHD Steering Wheel!
      ctx.save();
      ctx.translate(wheelX, wheelY);
      ctx.rotate(s.steerVisual * 0.68);
      // Outer dark leather grip
      ctx.strokeStyle = "#090D16";
      ctx.lineWidth = 20;
      ctx.beginPath();
      ctx.arc(0, 0, 88, 0, Math.PI * 2);
      ctx.stroke();
      // Metallic inner rim sheen
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.arc(0, 0, 88, 0, Math.PI * 2);
      ctx.stroke();
      // Subtle stitched highlight ring
      ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 93, 0, Math.PI * 2);
      ctx.stroke();
      // Motorsport Yellow 12-o'clock Centering Stripe
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.arc(0, 0, 88, -Math.PI / 2 - 0.11, -Math.PI / 2 + 0.11);
      ctx.stroke();
      // Brushed-aluminum 3-spoke sport center
      const spokeGrad = ctx.createLinearGradient(-80, 0, 80, 0);
      spokeGrad.addColorStop(0, "#475569");
      spokeGrad.addColorStop(0.5, "#94A3B8");
      spokeGrad.addColorStop(1, "#475569");
      ctx.strokeStyle = spokeGrad;
      ctx.lineWidth = 13;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-78, 6);
      ctx.lineTo(78, 6);
      ctx.moveTo(0, 4);
      ctx.lineTo(0, 78);
      ctx.stroke();
      // Center airbag hub + DriveReady L emblem
      ctx.fillStyle = "#0B1220";
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 29, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#FACC15";
      ctx.beginPath();
      ctx.roundRect(-10, -10, 20, 20, 4);
      ctx.fill();
      ctx.fillStyle = "#0F172A";
      ctx.font = "900 13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("L", 0, 1);
      ctx.restore();

      // Left-Side Racing-Lab Live Track Minimap & Road-Test Telemetry Screen!
      const mapX = 76;
      const mapY = DASH_Y + 14;
      const mapW = 304;
      const mapH = 82;
      ctx.fillStyle = "#070C17";
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(mapX, mapY, mapW, mapH, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#38BDF8";
      ctx.font = "900 10px monospace";
      ctx.textAlign = "left";
      ctx.fillText("DRIVING LAB · LIVE ROAD TEST TRACK", mapX + 12, mapY + 17);

      const laneName =
        s.laneX > 0.32
          ? "⚠ OVER CENTRE LINE"
          : s.laneX < -0.5
          ? "✓ LEFT LANE ALIGNED"
          : "MERGE LANE ACTIVE";
      ctx.fillStyle = s.laneX > 0.32 ? "#FB7185" : "#4ADE80";
      ctx.font = "900 11px monospace";
      ctx.fillText(laneName, mapX + 12, mapY + 34);

      // Mini road-test track ribbon with live checkpoint markers & glowing player dot
      const ribbonX = mapX + 14;
      const ribbonY = mapY + 54;
      const ribbonW = mapW - 28;
      ctx.fillStyle = "#1E293B";
      ctx.beginPath();
      ctx.roundRect(ribbonX, ribbonY - 4, ribbonW, 8, 4);
      ctx.fill();

      const progressFrac = Math.min(1, Math.max(0, s.distM / cfg.totalLengthM));
      ctx.fillStyle = "#22C55E";
      ctx.beginPath();
      ctx.roundRect(ribbonX, ribbonY - 4, ribbonW * progressFrac, 8, 4);
      ctx.fill();

      // Checkpoint pins along the lab track ribbon
      const labPins: Array<{ m?: number; color: string; label: string }> = [
        { m: cfg.stopLineM, color: "#FB7185", label: "STOP" },
        { m: cfg.roundaboutGiveWayM, color: "#FACC15", label: "RB" },
        { m: cfg.schoolStartM, color: "#FACC15", label: "40" },
        { m: cfg.parkedVanM, color: "#F97316", label: "VAN" },
        { m: cfg.zebraCrossingM, color: "#38BDF8", label: "ZEB" },
        { m: cfg.totalLengthM, color: "#4ADE80", label: "FIN" },
      ];
      for (const pin of labPins) {
        if (pin.m === undefined) continue;
        const px = ribbonX + Math.min(1, pin.m / cfg.totalLengthM) * ribbonW;
        ctx.fillStyle = pin.color;
        ctx.beginPath();
        ctx.arc(px, ribbonY, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = "bold 8px monospace";
        ctx.textAlign = "center";
        ctx.fillText(pin.label, px, ribbonY + 15);
      }

      // Live glowing car position marker
      const carPinX = ribbonX + progressFrac * ribbonW;
      ctx.save();
      ctx.shadowColor = "#FACC15";
      ctx.shadowBlur = 10;
      ctx.fillStyle = "#FACC15";
      ctx.beginPath();
      ctx.arc(carPinX, ribbonY, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 8. Flashing Warning Edge Vignette + On-Windscreen Alert Pill
      if (s.activeAlert && s.alertTimer > 0 && runStateRef.current === "running") {
        const pulse = 0.55 + 0.45 * Math.sin(s.elapsedSec * 14);
        const edgeColor =
          s.activeAlert.severity === "danger"
            ? `rgba(225, 29, 72, ${(0.38 * pulse).toFixed(2)})`
            : s.activeAlert.severity === "warning"
            ? `rgba(250, 204, 21, ${(0.3 * pulse).toFixed(2)})`
            : "rgba(22, 163, 74, 0.28)";
        const strokeHex =
          s.activeAlert.severity === "danger"
            ? "#E11D48"
            : s.activeAlert.severity === "warning"
            ? "#FACC15"
            : "#22C55E";

        ctx.save();
        ctx.strokeStyle = edgeColor;
        ctx.lineWidth = 14;
        ctx.strokeRect(7, 7, CANVAS_W - 14, CANVAS_H - 14);

        const bw = 440;
        const bh = 36;
        const bx = CANVAS_W / 2 - bw / 2;
        const by = 64;
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.strokeStyle = strokeHex;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = strokeHex;
        ctx.font = "bold 12px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`⚠ ${s.activeAlert.title}`, CANVAS_W / 2, by + bh / 2);
        ctx.restore();
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      updatePhysics(dt);
      renderFrame();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [cfg, scenarioId, scenarioMeta.shortTitle, scenarioMeta.title, onRunComplete]);

  const bindHold = (control: "gas" | "brake" | "left" | "right") => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      if (runStateRef.current === "ready" && control === "gas") {
        runStateRef.current = "running";
        setRunState("running");
        soundRef.current.startEngine();
      }
      keysRef.current[control] = true;
    },
    onPointerUp: () => {
      keysRef.current[control] = false;
    },
    onPointerLeave: () => {
      keysRef.current[control] = false;
    },
    onPointerCancel: () => {
      keysRef.current[control] = false;
    },
  });

  return (
    <div className="space-y-2.5">
      <AssessorHUD
        telemetry={telemetry}
        snapshot={snapshot}
        runState={runState}
        muted={muted}
        handGestureEnabled={handGestureEnabled}
        onToggleMute={() => setMuted((m) => !m)}
        onToggleHandGesture={handleToggleHandGesture}
        onRestart={() => resetWorld(true)}
        onNextScenario={onNextScenario}
      />

      {/* First-Person Cockpit Windscreen Viewport + Floating Camera Sensors */}
      <div className="relative overflow-hidden rounded-2xl border-2 border-slate-700 bg-slate-950 shadow-2xl">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onClick={handleCanvasClick}
          className="block h-auto w-full cursor-pointer touch-none select-none"
        />

        {/* Real-Time Webcam Head Movement PIP */}
        <HeadCamOverlay
          enabled={headCamEnabled}
          onPoseUpdate={handleHeadPoseUpdate}
          onZoneTriggered={handleHeadZoneTriggered}
        />

        {/* Real-Time Front-Camera Hand Gesture Driving Sensor */}
        <HandGestureOverlay
          enabled={handGestureEnabled}
          initialStream={gestureCameraStream}
          onGestureUpdate={handleHandGestureUpdate}
        />

        {runState === "ready" && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center overflow-y-auto bg-slate-950/82 p-4 text-center backdrop-blur-[2px] sm:p-6">
            <span className="rounded-full border border-lplate/40 bg-lplate/15 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-lplate sm:text-[11px]">
              {scenarioMeta.badge} · WINDSCREEN VIEW
            </span>
            <h2 className="mt-2 text-lg font-black text-white sm:text-2xl">
              {scenarioMeta.title}
            </h2>
            <p className="mt-1.5 max-w-md text-[11px] leading-relaxed text-slate-300 sm:text-xs">
              Drive hands-free on mobile with{" "}
              <strong className="text-lplate">Hand Gestures</strong> (✊ Stone =
              Gas · 🖐️ Left/Right Hand = Turn · ✋✋ Two Hands = Stop) or use
              on-screen touch pedals!
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <Button
                variant="primary"
                size="md"
                onClick={() => enableHandGesturesFromTap(true)}
              >
                <Hand className="h-4 w-4" />
                Start with Hand Gestures
              </Button>
              <Button
                variant="secondary"
                size="md"
                onClick={() => resetWorld(true)}
              >
                <Play className="h-4 w-4" />
                Start Touch / Keys
              </Button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-1.5 text-[10px] font-bold text-slate-200 sm:flex sm:flex-wrap sm:justify-center sm:gap-2">
              <span className="rounded-lg border border-highway/50 bg-highway/15 px-2 py-1 text-green-300">
                ✊ Stone = Accelerate
              </span>
              <span className="rounded-lg border border-lplate/50 bg-lplate/15 px-2 py-1 text-lplate">
                ⬅ Left Hand = Left
              </span>
              <span className="rounded-lg border border-sky-400/50 bg-sky-500/15 px-2 py-1 text-sky-300">
                ➡ Right Hand = Right
              </span>
              <span className="rounded-lg border border-pplate/50 bg-pplate/15 px-2 py-1 text-rose-300">
                ✋✋ Two Hands = Stop
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Live Hand Gesture Guide Bar (visible when Hand Gestures are active) */}
      {handGestureEnabled && (
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-lplate/40 bg-road-card p-2 text-center text-[11px] font-black sm:grid-cols-4">
          <div
            className={`rounded-xl border px-2 py-1.5 transition-all ${
              activeGesture === "accelerate"
                ? "border-highway bg-highway text-white shadow-glowGreen"
                : "border-slate-800 bg-slate-900/90 text-green-300"
            }`}
          >
            ✊ Stone · Accelerate
          </div>
          <div
            className={`rounded-xl border px-2 py-1.5 transition-all ${
              activeGesture === "left"
                ? "border-lplate bg-lplate text-slate-950 shadow-glowYellow"
                : "border-slate-800 bg-slate-900/90 text-lplate"
            }`}
          >
            ⬅ Left Hand · Left
          </div>
          <div
            className={`rounded-xl border px-2 py-1.5 transition-all ${
              activeGesture === "right"
                ? "border-sky-400 bg-sky-400 text-slate-950"
                : "border-slate-800 bg-slate-900/90 text-sky-300"
            }`}
          >
            ➡ Right Hand · Right
          </div>
          <div
            className={`rounded-xl border px-2 py-1.5 transition-all ${
              activeGesture === "stop"
                ? "border-pplate bg-pplate text-white shadow-glowRed"
                : "border-slate-800 bg-slate-900/90 text-rose-300"
            }`}
          >
            ✋✋ Two Hands · Stop
          </div>
        </div>
      )}

      {/* Clean 4-Control Mobile & Desktop Driving Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-800 bg-road-card p-2.5">
        <div className="grid flex-1 grid-cols-2 gap-2 sm:flex sm:items-center">
          <div className="flex flex-1 items-center gap-2">
            <button
              type="button"
              {...bindHold("left")}
              className="flex h-14 flex-1 items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-900 text-xs font-black text-slate-100 active:border-lplate active:bg-lplate/25 active:text-lplate select-none touch-none sm:h-12"
            >
              <ArrowLeft className="h-5 w-5" />
              <span>Left</span>
            </button>
            <button
              type="button"
              {...bindHold("right")}
              className="flex h-14 flex-1 items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-900 text-xs font-black text-slate-100 active:border-lplate active:bg-lplate/25 active:text-lplate select-none touch-none sm:h-12"
            >
              <span>Right</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-1 items-center gap-2">
            <button
              type="button"
              {...bindHold("brake")}
              className="flex h-14 flex-1 items-center justify-center gap-1 rounded-xl border border-pplate/60 bg-pplate/20 text-xs font-black text-rose-300 active:bg-pplate active:text-white select-none touch-none sm:h-12"
            >
              <ArrowDown className="h-5 w-5" />
              <span>Stop</span>
            </button>
            <button
              type="button"
              {...bindHold("gas")}
              className="flex h-14 flex-1 items-center justify-center gap-1 rounded-xl border border-highway/60 bg-highway/25 text-xs font-black text-green-300 active:bg-highway active:text-white select-none touch-none sm:h-12"
            >
              <ArrowUp className="h-5 w-5" />
              <span>Gas</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => resetWorld(true)}
          title="Restart"
          className="flex h-14 w-12 flex-shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300 hover:text-white sm:h-12"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
