"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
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
import { HandGestureOverlay } from "./HandGestureOverlay";
import { HandGestureCommand, HandGestureReading } from "@/lib/handGestureTracker";
import { openBestCameraStream } from "@/lib/cameraHelper";
import { DrivingSoundEngine } from "@/lib/simAudio";
import { Button } from "@/components/ui/Button";

export type CameraMode = "cockpit" | "chase" | "top";
export type GameLevel = "beginner" | "advanced";

interface Driving3DSimulatorProps {
  scenarioId: RoadScenarioId;
  onRunComplete: (result: {
    scenarioId: RoadScenarioId;
    scenarioTitle: string;
    snapshot: PdaSnapshot;
    durationSeconds: number;
  }) => void;
  onNextScenario: () => void;
}

interface ObstacleBox {
  x: number;
  z: number;
  hw: number;
  hl: number;
  label: string;
  mesh?: THREE.Object3D;
  kind: "cone" | "car" | "van" | "cyclist" | "pedestrian";
}

interface ParkingTarget {
  x: number;
  z: number;
  width: number;
  length: number;
  targetHeading: number; // radians (0 = facing -Z forward)
  allowFlippedHeading?: boolean;
}

/**
 * Road curvature helper: gentle sweeping S-bend for Road Practical scenarios,
 * straight lot for Parking Exercises so spatial bay alignment is crystal clear.
 */
function roadCenterXAtZ(z: number, isParking: boolean): number {
  if (isParking) return 0;
  // Smooth S-curves along -Z forward direction
  const dist = Math.max(0, -z);
  return Math.sin(dist * 0.016) * 5.2 + Math.sin(dist * 0.007) * 2.4;
}

function createTextSignTexture(
  bg: string,
  border: string,
  textColor: string,
  text: string,
  subText?: string
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, 244, 116);
  ctx.fillStyle = textColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = subText ? "900 40px sans-serif" : "900 50px sans-serif";
  ctx.fillText(text, 128, subText ? 48 : 64);
  if (subText) {
    ctx.font = "bold 26px monospace";
    ctx.fillText(subText, 128, 94);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAsphaltTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, 256, 256);
  // Subtle aggregate grain
  for (let i = 0; i < 1800; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.08)";
    ctx.fillRect(x, y, 2, 2);
  }
  // Subtle tire wear tracks
  ctx.fillStyle = "rgba(15,23,42,0.22)";
  ctx.fillRect(54, 0, 34, 256);
  ctx.fillRect(168, 0, 34, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyDomeTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#1d4ed8");
  grad.addColorStop(0.45, "#38bdf8");
  grad.addColorStop(0.75, "#bae6fd");
  grad.addColorStop(0.92, "#fde68a");
  grad.addColorStop(1, "#fca5a5");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBuildingTexture(baseHex: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 256);
  for (let row = 16; row < 240; row += 28) {
    for (let col = 14; col < 114; col += 26) {
      const lit = (row + col) % 3 !== 0;
      ctx.fillStyle = lit ? "#bae6fd" : "#1e293b";
      ctx.fillRect(col, row, 16, 18);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function build3DCar(
  bodyColorHex: number,
  opts?: { isVan?: boolean; addLPlate?: boolean }
): {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Mesh[];
  frontWheelPivots: THREE.Group[];
  brakeLights: THREE.Mesh[];
  reverseLights: THREE.Mesh[];
  leftSignal: THREE.Mesh;
  rightSignal: THREE.Mesh;
  steeringWheel: THREE.Group;
  cockpitHideMeshes: THREE.Object3D[];
} {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColorHex,
    metalness: 0.35,
    roughness: 0.22,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.65,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.9,
    roughness: 0.08,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.8,
    roughness: 0.25,
  });

  const w = opts?.isVan ? 2.05 : 1.9;
  const h = opts?.isVan ? 1.25 : 0.58;
  const l = opts?.isVan ? 4.7 : 4.25;

  // Lower bumper / skirt
  const bumper = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.04, 0.22, l + 0.08),
    trimMat
  );
  bumper.position.y = 0.32;
  bodyGroup.add(bumper);

  // Main chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), bodyMat);
  chassis.position.y = h / 2 + 0.34;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyGroup.add(chassis);

  // Cabin + Windshield + Side Mirrors + Spoiler
  const steeringWheel = new THREE.Group();
  const cockpitHideMeshes: THREE.Object3D[] = [];
  if (!opts?.isVan) {
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.82, 0.54, l * 0.5),
      bodyMat
    );
    cabin.position.set(0, h + 0.58, 0.16);
    cabin.castShadow = true;
    bodyGroup.add(cabin);
    cockpitHideMeshes.push(cabin);

    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.85, 0.42, l * 0.46),
      glassMat
    );
    glass.position.set(0, h + 0.58, 0.16);
    bodyGroup.add(glass);
    cockpitHideMeshes.push(glass);

    // Front & rear sloped windshields
    const frontWin = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.78, 0.46, 0.12),
      glassMat
    );
    frontWin.position.set(0, h + 0.55, -l * 0.19);
    frontWin.rotation.x = 0.42;
    bodyGroup.add(frontWin);
    cockpitHideMeshes.push(frontWin);

    // Roof spoiler
    const spoiler = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.82, 0.08, 0.28),
      trimMat
    );
    spoiler.position.set(0, h + 0.87, l * 0.34);
    bodyGroup.add(spoiler);
    cockpitHideMeshes.push(spoiler);

    // Side mirrors
    for (const sx of [-w * 0.52, w * 0.52]) {
      const mirror = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.12, 0.14),
        bodyMat
      );
      mirror.position.set(sx, h + 0.38, -l * 0.14);
      bodyGroup.add(mirror);
    }

    // Interior RHD Dashboard & Steering Wheel (visible in Cockpit mode)
    const dash = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.74, 0.22, 0.36),
      trimMat
    );
    dash.position.set(0, h + 0.32, -l * 0.16);
    bodyGroup.add(dash);

    const wheelRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.025, 8, 20),
      trimMat
    );
    const wheelHub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12),
      rimMat
    );
    wheelHub.rotation.x = Math.PI / 2;
    steeringWheel.add(wheelRim, wheelHub);
    steeringWheel.position.set(0.42, h + 0.43, -l * 0.08);
    steeringWheel.rotation.x = -0.28;
    bodyGroup.add(steeringWheel);
  } else {
    const frontGlass = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.88, 0.52, 0.2),
      glassMat
    );
    frontGlass.position.set(0, 1.35, -l / 2 + 0.12);
    bodyGroup.add(frontGlass);
  }

  // Headlights (+ front -Z) & Front Grille
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  for (const sx of [-w * 0.35, w * 0.35]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.08), headMat);
    hl.position.set(sx, 0.64, -l / 2 - 0.02);
    bodyGroup.add(hl);
  }
  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.42, 0.18, 0.06),
    trimMat
  );
  grille.position.set(0, 0.52, -l / 2 - 0.02);
  bodyGroup.add(grille);

  // Brake / tail lights + White Reverse lights (+ rear +Z)
  const brakeLights: THREE.Mesh[] = [];
  const reverseLights: THREE.Mesh[] = [];
  for (const sx of [-w * 0.34, w * 0.34]) {
    const blMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.08), blMat);
    bl.position.set(sx, 0.72, l / 2 + 0.02);
    bodyGroup.add(bl);
    brakeLights.push(bl);

    const rlMat = new THREE.MeshBasicMaterial({ color: 0x475569 });
    const rl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.085), rlMat);
    rl.position.set(sx * 0.62, 0.72, l / 2 + 0.022);
    bodyGroup.add(rl);
    reverseLights.push(rl);
  }

  // Rear Left & Right Signal lamps
  const leftSigMat = new THREE.MeshBasicMaterial({ color: 0x451a03 });
  const rightSigMat = new THREE.MeshBasicMaterial({ color: 0x451a03 });
  const leftSignal = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.12, 0.09),
    leftSigMat
  );
  leftSignal.position.set(-w * 0.45, 0.72, l / 2 + 0.025);
  const rightSignal = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.12, 0.09),
    rightSigMat
  );
  rightSignal.position.set(w * 0.45, 0.72, l / 2 + 0.025);
  bodyGroup.add(leftSignal, rightSignal);

  // Australian L-Plate on rear & front if player car
  if (opts?.addLPlate) {
    const lTex = createTextSignTexture("#FACC15", "#0F172A", "#0F172A", "L");
    const lRear = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.34),
      new THREE.MeshBasicMaterial({ map: lTex })
    );
    lRear.position.set(0, 0.72, l / 2 + 0.048);
    bodyGroup.add(lRear);

    const lFront = new THREE.Mesh(
      new THREE.PlaneGeometry(0.3, 0.3),
      new THREE.MeshBasicMaterial({ map: lTex })
    );
    lFront.position.set(0, 0.7, -l / 2 - 0.048);
    lFront.rotation.y = Math.PI;
    bodyGroup.add(lFront);
  }

  // 4 Wheels with Silver Alloy Rims & Steerable Front Pivots
  const wheels: THREE.Mesh[] = [];
  const frontWheelPivots: THREE.Group[] = [];
  const tireGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.25, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.26, 12);
  rimGeo.rotateZ(Math.PI / 2);

  const wheelPositions: Array<{ x: number; y: number; z: number; front: boolean }> = [
    { x: -w * 0.48, y: 0.35, z: -l * 0.31, front: true },
    { x: w * 0.48, y: 0.35, z: -l * 0.31, front: true },
    { x: -w * 0.48, y: 0.35, z: l * 0.31, front: false },
    { x: w * 0.48, y: 0.35, z: l * 0.31, front: false },
  ];
  for (const wp of wheelPositions) {
    const pivot = new THREE.Group();
    pivot.position.set(wp.x, wp.y, wp.z);
    const tire = new THREE.Mesh(tireGeo, trimMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    tire.add(rim);
    pivot.add(tire);
    group.add(pivot);
    wheels.push(tire);
    if (wp.front) frontWheelPivots.push(pivot);
  }

  return {
    group,
    bodyGroup,
    wheels,
    frontWheelPivots,
    brakeLights,
    reverseLights,
    leftSignal,
    rightSignal,
    steeringWheel,
    cockpitHideMeshes,
  };
}

function buildCone(): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.06, 0.46),
    new THREE.MeshStandardMaterial({ color: 0x0f172a })
  );
  base.position.y = 0.03;
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.64, 12),
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })
  );
  cone.position.y = 0.36;
  cone.castShadow = true;
  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.14, 0.14, 12),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc })
  );
  stripe.position.y = 0.38;
  g.add(base, cone, stripe);
  return g;
}

function buildTree(variant: "green" | "sakura" | "jacaranda" = "green"): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.28, 3.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 })
  );
  trunk.position.y = 1.6;
  trunk.castShadow = true;

  const colorHex =
    variant === "sakura"
      ? 0xf472b6
      : variant === "jacaranda"
      ? 0xa855f7
      : 0x16a34a;
  const crownMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.78,
  });
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.7, 1), crownMat);
  c1.position.set(0, 4.0, 0);
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 1), crownMat);
  c2.position.set(0.85, 3.4, 0.45);
  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), crownMat);
  c3.position.set(-0.75, 3.3, -0.35);
  g.add(trunk, c1, c2, c3);
  return g;
}

function buildStreetLamp(side: number): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.6,
    roughness: 0.35,
  });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.4, 8), poleMat);
  pole.position.y = 2.7;
  pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.1), poleMat);
  arm.position.set(-side * 0.7, 5.35, 0);
  const bulb = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.12, 0.22),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  bulb.position.set(-side * 1.35, 5.26, 0);
  g.add(pole, arm, bulb);
  return g;
}

export function Driving3DSimulator({
  scenarioId,
  onRunComplete,
  onNextScenario,
}: Driving3DSimulatorProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const soundRef = useRef<DrivingSoundEngine>(new DrivingSoundEngine());
  const assessorRef = useRef<PdaAssessorMachine>(new PdaAssessorMachine());

  const isParkingScenario =
    scenarioId === "reverse-parking" || scenarioId === "parallel-parking";

  const [runState, setRunState] = useState<
    "ready" | "running" | "passed" | "failed"
  >("ready");
  const runStateRef = useRef<"ready" | "running" | "passed" | "failed">("ready");

  const [cameraMode, setCameraMode] = useState<CameraMode>("cockpit");
  const cameraModeRef = useRef<CameraMode>("cockpit");

  const [gameLevel, setGameLevel] = useState<GameLevel>("beginner");
  const gameLevelRef = useRef<GameLevel>("beginner");

  const [gear, setGear] = useState<"D" | "R">("D");
  const gearRef = useRef<"D" | "R">("D");

  const [muted, setMuted] = useState(false);
  const [handGestureEnabled, setHandGestureEnabled] = useState(false);
  const [gestureCameraStream, setGestureCameraStream] =
    useState<MediaStream | null>(null);
  const handGestureEnabledRef = useRef(false);
  const [activeGesture, setActiveGesture] =
    useState<HandGestureCommand>("neutral");

  const [parkingSensor, setParkingSensor] = useState<{
    distToCenterM: number;
    angleDeg: number;
    insideBay: boolean;
    holdSec: number;
    nearestObstacleM: number;
  } | null>(null);

  const keysRef = useRef({ gas: false, brake: false, left: false, right: false });
  const gestureRef = useRef({
    gas: false,
    brake: false,
    left: false,
    right: false,
    command: "neutral" as HandGestureCommand,
  });

  const scenarioMeta =
    SIM_SCENARIOS.find((s) => s.id === scenarioId) ?? SIM_SCENARIOS[0];

  const [snapshot, setSnapshot] = useState<PdaSnapshot>(() =>
    assessorRef.current.getSnapshot()
  );
  const [telemetry, setTelemetry] = useState<LiveTelemetry>({
    speedKmh: 0,
    speedLimitKmh: isParkingScenario ? 15 : scenarioId === "school-merge" ? 60 : 50,
    indicator: "none",
    mirrorAgeSec: 0,
    headCheckAgeSec: 0,
    stopHoldSec: 0,
    stopCompleted: false,
    elapsedSec: 0,
    timeLeftSec: isParkingScenario ? 110 : 95,
    statusHint: isParkingScenario
      ? "Drive past the green 3D bay, switch to Reverse (R) & park cleanly!"
      : "Press Gas or use Hand Gestures to start the 3D Road Test!",
    activeAlert: null,
  });

  const simRef = useRef({
    x: -1.8,
    z: 0,
    heading: 0, // radians, 0 = -Z
    speedMs: 0, // signed (+ forward, - reverse)
    steerAngle: 0,
    elapsedSec: 0,
    indicator: "none" as "none" | "left" | "right",
    indicatorTimer: 0,
    indicatorBlink: false,
    stopHoldSec: 0,
    stopCompleted: false,
    schoolChecked: false,
    vanCleared: false,
    zebraCleared: false,
    parkingHoldSec: 0,
    lastBeepSec: -10,
    lastAlertSec: -10,
    lastHudSync: 0,
    activeAlert: null as LiveWarningAlert | null,
    alertTimer: 0,
    crossCarX: 18,
    cyclistZ: -255,
    pedX: 4.5,
  });

  const resetWorld = useCallback(
    (autoStart = false) => {
      assessorRef.current = new PdaAssessorMachine();
      soundRef.current.stopEngine();

      const startX = isParkingScenario ? -2.2 : -1.8;
      simRef.current = {
        x: startX,
        z: 0,
        heading: 0,
        speedMs: 0,
        steerAngle: 0,
        elapsedSec: 0,
        indicator: "none",
        indicatorTimer: 0,
        indicatorBlink: false,
        stopHoldSec: 0,
        stopCompleted: false,
        schoolChecked: false,
        vanCleared: false,
        zebraCleared: false,
        parkingHoldSec: 0,
        lastBeepSec: -10,
        lastAlertSec: -10,
        lastHudSync: 0,
        activeAlert: null,
        alertTimer: 0,
        crossCarX: 16,
        cyclistZ: -250,
        pedX: 4.2,
      };

      gearRef.current = "D";
      setGear("D");
      setParkingSensor(null);
      setSnapshot(assessorRef.current.getSnapshot());
      setTelemetry({
        speedKmh: 0,
        speedLimitKmh: isParkingScenario
          ? 15
          : scenarioId === "school-merge"
          ? 60
          : 50,
        indicator: "none",
        mirrorAgeSec: 0,
        headCheckAgeSec: 0,
        stopHoldSec: 0,
        stopCompleted: false,
        elapsedSec: 0,
        timeLeftSec: isParkingScenario ? 110 : 95,
        statusHint: isParkingScenario
          ? "Pull alongside the bay, switch to Reverse (R) & steer inside!"
          : "Drive smoothly in your left lane. Hold 0 km/h at STOP lines.",
        activeAlert: null,
      });

      const nextState = autoStart ? "running" : "ready";
      runStateRef.current = nextState;
      setRunState(nextState);
      if (autoStart) {
        soundRef.current.startEngine();
      }
    },
    [isParkingScenario, scenarioId]
  );

  useEffect(() => {
    resetWorld(false);
    return () => soundRef.current.stopEngine();
  }, [scenarioId, resetWorld]);

  useEffect(() => {
    soundRef.current.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    cameraModeRef.current = cameraMode;
  }, [cameraMode]);

  useEffect(() => {
    gameLevelRef.current = gameLevel;
  }, [gameLevel]);

  useEffect(() => {
    handGestureEnabledRef.current = handGestureEnabled;
  }, [handGestureEnabled]);

  const toggleGear = useCallback(() => {
    const next = gearRef.current === "D" ? "R" : "D";
    gearRef.current = next;
    setGear(next);
    soundRef.current.playIndicatorTick(true);
  }, []);

  const enableHandGesturesFromTap = useCallback(
    async (startRun = false) => {
      const camRes = await openBestCameraStream();
      setGestureCameraStream(camRes.ok && camRes.stream ? camRes.stream : null);
      setHandGestureEnabled(true);
      if (startRun) {
        resetWorld(true);
      }
    },
    [resetWorld]
  );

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
    if (cmd === "accelerate" && runStateRef.current === "ready") {
      runStateRef.current = "running";
      setRunState("running");
      soundRef.current.startEngine();
    }
    gestureRef.current = {
      gas: cmd === "accelerate",
      brake: cmd === "stop",
      left: cmd === "left",
      right: cmd === "right",
      command: cmd,
    };
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(
          e.code
        )
      ) {
        e.preventDefault();
      }
      if (
        runStateRef.current === "ready" &&
        (e.code === "KeyW" ||
          e.code === "ArrowUp" ||
          e.code === "KeyS" ||
          e.code === "ArrowDown")
      ) {
        runStateRef.current = "running";
        setRunState("running");
        soundRef.current.startEngine();
      }
      if (e.code === "KeyW" || e.code === "ArrowUp") keysRef.current.gas = true;
      if (e.code === "KeyS" || e.code === "ArrowDown") keysRef.current.brake = true;
      if (e.code === "KeyA" || e.code === "ArrowLeft") keysRef.current.left = true;
      if (e.code === "KeyD" || e.code === "ArrowRight") keysRef.current.right = true;
      if (e.code === "KeyR" && !e.repeat) toggleGear();
      if (e.code === "KeyC" && !e.repeat) {
        setCameraMode((prev) =>
          prev === "chase" ? "cockpit" : prev === "cockpit" ? "top" : "chase"
        );
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "KeyW" || e.code === "ArrowUp") keysRef.current.gas = false;
      if (e.code === "KeyS" || e.code === "ArrowDown") keysRef.current.brake = false;
      if (e.code === "KeyA" || e.code === "ArrowLeft") keysRef.current.left = false;
      if (e.code === "KeyD" || e.code === "ArrowRight") keysRef.current.right = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [toggleGear]);

  // Three.js WebGL 3D World Setup & 60 FPS Loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x7dd3fc);
    scene.fog = new THREE.FogExp2(0xbae6fd, 0.0055);

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 480;

    const camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 320);
    const rearCamera = new THREE.PerspectiveCamera(62, 2.8, 0.2, 180);
    const leftMirrorCamera = new THREE.PerspectiveCamera(58, 2.2, 0.2, 140);
    const rightMirrorCamera = new THREE.PerspectiveCamera(58, 2.2, 0.2, 140);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    // Stylized Anime Sky Dome & Drifting Clouds (教妹妹開車 aesthetic)
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(240, 24, 16),
      new THREE.MeshBasicMaterial({
        map: createSkyDomeTexture(),
        side: THREE.BackSide,
        depthWrite: false,
      })
    );
    scene.add(skyDome);

    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(14, 24),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false })
    );
    sunDisc.position.set(85, 95, -160);
    sunDisc.lookAt(0, 0, 0);
    scene.add(sunDisc);

    const clouds: THREE.Group[] = [];
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      fog: false,
    });
    for (let i = 0; i < 12; i++) {
      const cg = new THREE.Group();
      for (const [ox, oy, oz, r] of [
        [0, 0, 0, 4.2],
        [3.4, -0.5, 0.4, 3.1],
        [-3.2, -0.6, -0.3, 3.0],
      ]) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), cloudMat);
        puff.position.set(ox, oy, oz);
        puff.scale.set(1.4, 0.65, 1.0);
        cg.add(puff);
      }
      cg.position.set(((i * 53) % 180) - 90, 42 + (i % 4) * 7, -30 - i * 30);
      scene.add(cg);
      clouds.push(cg);
    }

    // Vibrant Golden-Hour Anime Sunlight
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x15803d, 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    sunLight.position.set(35, 55, 25);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 160;
    const dCam = 48;
    sunLight.shadow.camera.left = -dCam;
    sunLight.shadow.camera.right = dCam;
    sunLight.shadow.camera.top = dCam;
    sunLight.shadow.camera.bottom = -dCam;
    scene.add(sunLight);
    scene.add(sunLight.target);

    // Lush Grass Terrain
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(520, 780),
      new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.92 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(0, -0.02, -200);
    grass.receiveShadow = true;
    scene.add(grass);

    // Build 3D Road Ribbon (Segmented along -Z with textured asphalt & sidewalks)
    const routeLength = isParkingScenario ? 85 : 390;
    const asphaltTex = createAsphaltTexture();
    const roadMat = new THREE.MeshStandardMaterial({
      map: asphaltTex,
      roughness: 0.8,
      metalness: 0.05,
    });
    const sidewalkMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.9,
    });
    const whiteLineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const kerbRedMat = new THREE.MeshStandardMaterial({ color: 0xe11d48 });
    const kerbWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc });
    const bldgTex1 = createBuildingTexture("#334155");
    const bldgTex2 = createBuildingTexture("#475569");

    const roadHalfW = isParkingScenario ? 7.2 : 4.2;
    const segStep = 4;

    for (let dist = -16; dist < routeLength; dist += segStep) {
      const z1 = -dist;
      const z2 = -(dist + segStep);
      const x1 = roadCenterXAtZ(z1, isParkingScenario);
      const x2 = roadCenterXAtZ(z2, isParkingScenario);
      const midX = (x1 + x2) / 2;
      const midZ = (z1 + z2) / 2;
      const yaw = Math.atan2(x2 - x1, z1 - z2);
      const segLen = Math.hypot(x2 - x1, segStep) + 0.12;

      const roadSeg = new THREE.Mesh(
        new THREE.PlaneGeometry(roadHalfW * 2, segLen),
        roadMat
      );
      roadSeg.rotation.x = -Math.PI / 2;
      roadSeg.rotation.z = -yaw;
      roadSeg.position.set(midX, 0.0, midZ);
      roadSeg.receiveShadow = true;
      scene.add(roadSeg);

      // Kerbs & Sidewalk strips
      const alt = Math.floor(dist / segStep) % 2 === 0;
      for (const side of [-1, 1]) {
        const kerb = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 0.14, segLen),
          alt ? kerbRedMat : kerbWhiteMat
        );
        kerb.position.set(
          midX + Math.cos(yaw) * side * (roadHalfW + 0.2),
          0.07,
          midZ + Math.sin(yaw) * side * (roadHalfW + 0.2)
        );
        kerb.rotation.y = -yaw;
        kerb.receiveShadow = true;
        scene.add(kerb);

        const sw = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 0.08, segLen),
          sidewalkMat
        );
        sw.position.set(
          midX + Math.cos(yaw) * side * (roadHalfW + 1.5),
          0.04,
          midZ + Math.sin(yaw) * side * (roadHalfW + 1.5)
        );
        sw.rotation.y = -yaw;
        sw.receiveShadow = true;
        scene.add(sw);
      }

      // Centre & lane markings
      if (!isParkingScenario) {
        const centerLine = new THREE.Mesh(
          new THREE.PlaneGeometry(0.18, segLen),
          whiteLineMat
        );
        centerLine.rotation.x = -Math.PI / 2;
        centerLine.rotation.z = -yaw;
        centerLine.position.set(midX + 0.35, 0.015, midZ);
        scene.add(centerLine);

        if (alt) {
          const dash = new THREE.Mesh(
            new THREE.PlaneGeometry(0.14, segStep * 0.55),
            yellowLineMat
          );
          dash.rotation.x = -Math.PI / 2;
          dash.rotation.z = -yaw;
          dash.position.set(midX - 1.8, 0.015, midZ);
          scene.add(dash);
        }
      }

      // Stylized Sakura, Jacaranda & Eucalyptus trees + Streetlamps
      if (dist >= 0 && dist % 16 === 0) {
        for (const side of [-1, 1]) {
          const variant =
            (dist + (side > 0 ? 16 : 0)) % 48 === 0
              ? "sakura"
              : (dist + (side > 0 ? 16 : 0)) % 32 === 0
              ? "jacaranda"
              : "green";
          const tree = buildTree(variant);
          tree.position.set(
            midX + side * (roadHalfW + 4.8 + ((dist * 7) % 3)),
            0,
            midZ
          );
          scene.add(tree);
        }
      }
      if (dist >= 0 && dist % 24 === 0) {
        const side = (dist / 24) % 2 === 0 ? -1 : 1;
        const lamp = buildStreetLamp(side);
        lamp.position.set(midX + side * (roadHalfW + 1.8), 0, midZ);
        scene.add(lamp);
      }
      if (!isParkingScenario && dist > 10 && dist % 32 === 0) {
        const bldgH = 7 + (dist % 11);
        const bldg = new THREE.Mesh(
          new THREE.BoxGeometry(7.5, bldgH, 8.5),
          new THREE.MeshStandardMaterial({
            map: dist % 64 === 0 ? bldgTex1 : bldgTex2,
            roughness: 0.7,
          })
        );
        const bSide = dist % 64 === 0 ? -1 : 1;
        bldg.position.set(midX + bSide * (roadHalfW + 10.5), bldgH / 2, midZ);
        bldg.castShadow = true;
        bldg.receiveShadow = true;
        scene.add(bldg);
      }
    }

    // Player 3D Car (Australian Yellow/Amber DriveReady L-Plate Hatch)
    const playerCar = build3DCar(0xeab308, { addLPlate: true });
    scene.add(playerCar.group);

    // Scenario-Specific 3D Props, Obstacles, Signs & Parking Bays
    const obstacles: ObstacleBox[] = [];
    let parkingTarget: ParkingTarget | null = null;
    let bayMeshMat: THREE.MeshBasicMaterial | null = null;

    // Road Practical dynamic actors
    let crossCar: ReturnType<typeof build3DCar> | null = null;
    let cyclistMesh: THREE.Group | null = null;
    let pedMesh: THREE.Group | null = null;

    const stopZ = -85;
    const schoolStartZ = -165;
    const schoolEndZ = -230;
    const vanZ = -265;
    const zebraZ = -325;
    const finishZ = -375;

    if (scenarioId === "reverse-parking") {
      // 3D Reverse Bay on left side of parking lot
      const bayX = -5.2;
      const bayZ = -26;
      parkingTarget = {
        x: bayX,
        z: bayZ,
        width: 2.9,
        length: 5.1,
        targetHeading: Math.PI / 2, // Perpendicular bay facing +X toward lane (or -PI/2)
        allowFlippedHeading: true,
      };

      bayMeshMat = new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        transparent: true,
        opacity: 0.28,
      });
      const bayPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(5.2, 3.0),
        bayMeshMat
      );
      bayPlane.rotation.x = -Math.PI / 2;
      bayPlane.position.set(bayX, 0.02, bayZ);
      scene.add(bayPlane);

      // White bay border frame
      const bayBorder = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(bayX - 2.6, 0.03, bayZ - 1.5),
          new THREE.Vector3(bayX + 2.6, 0.03, bayZ - 1.5),
          new THREE.Vector3(bayX + 2.6, 0.03, bayZ + 1.5),
          new THREE.Vector3(bayX - 2.6, 0.03, bayZ + 1.5),
        ]),
        new THREE.LineBasicMaterial({ color: 0xf8fafc })
      );
      scene.add(bayBorder);

      // Orange 3D cones framing the Reverse Bay
      const coneCoords: Array<[number, number]> = [
        [bayX - 2.8, bayZ - 1.8],
        [bayX, bayZ - 1.8],
        [bayX + 2.5, bayZ - 1.8],
        [bayX - 2.8, bayZ + 1.8],
        [bayX, bayZ + 1.8],
        [bayX + 2.5, bayZ + 1.8],
        [bayX - 2.8, bayZ],
      ];
      for (const [cx, cz] of coneCoords) {
        const cone = buildCone();
        cone.position.set(cx, 0, cz);
        scene.add(cone);
        obstacles.push({
          x: cx,
          z: cz,
          hw: 0.28,
          hl: 0.28,
          label: "safety cone",
          mesh: cone,
          kind: "cone",
        });
      }

      // Parked neighbour cars in adjacent bays for realistic 教妹妹開車 feel
      for (const nz of [bayZ - 5.2, bayZ + 5.2]) {
        const adj = build3DCar(nz < bayZ ? 0x38bdf8 : 0x94a3b8);
        adj.group.rotation.y = -Math.PI / 2;
        adj.group.position.set(bayX, 0, nz);
        scene.add(adj.group);
        obstacles.push({
          x: bayX,
          z: nz,
          hw: 2.1,
          hl: 0.95,
          label: "parked car",
          mesh: adj.group,
          kind: "car",
        });
      }
    } else if (scenarioId === "parallel-parking") {
      // 3D Parallel Bay along left kerb between two parked cars
      const bayX = -4.6;
      const bayZ = -28;
      parkingTarget = {
        x: bayX,
        z: bayZ,
        width: 2.7,
        length: 5.8,
        targetHeading: 0, // Facing -Z parallel to road
      };

      bayMeshMat = new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        transparent: true,
        opacity: 0.28,
      });
      const bayPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(2.7, 5.8),
        bayMeshMat
      );
      bayPlane.rotation.x = -Math.PI / 2;
      bayPlane.position.set(bayX, 0.02, bayZ);
      scene.add(bayPlane);

      // Front & Rear Parked 3D Cars
      const frontCar = build3DCar(0x38bdf8);
      frontCar.group.position.set(bayX, 0, bayZ - 6.3);
      scene.add(frontCar.group);
      obstacles.push({
        x: bayX,
        z: bayZ - 6.3,
        hw: 0.95,
        hl: 2.1,
        label: "front parked car",
        mesh: frontCar.group,
        kind: "car",
      });

      const rearCar = build3DCar(0xfb7185);
      rearCar.group.position.set(bayX, 0, bayZ + 6.3);
      scene.add(rearCar.group);
      obstacles.push({
        x: bayX,
        z: bayZ + 6.3,
        hw: 0.95,
        hl: 2.1,
        label: "rear parked car",
        mesh: rearCar.group,
        kind: "car",
      });

      // Kerbside cones along outer edge
      for (const cz of [bayZ - 2.6, bayZ, bayZ + 2.6]) {
        const cone = buildCone();
        cone.position.set(bayX - 1.75, 0, cz);
        scene.add(cone);
        obstacles.push({
          x: bayX - 1.75,
          z: cz,
          hw: 0.28,
          hl: 0.28,
          label: "kerb cone",
          mesh: cone,
          kind: "cone",
        });
      }
    } else {
      // 3D Road Practical Scenario Props!
      const stopX = roadCenterXAtZ(stopZ, false);
      const stopBar = new THREE.Mesh(
        new THREE.PlaneGeometry(4.2, 0.45),
        whiteLineMat
      );
      stopBar.rotation.x = -Math.PI / 2;
      stopBar.position.set(stopX - 1.8, 0.02, stopZ);
      scene.add(stopBar);

      // 3D STOP Signpost
      const stopPole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 2.8, 8),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8 })
      );
      stopPole.position.set(stopX - 4.4, 1.4, stopZ);
      const stopBoard = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.9, 0.1),
        new THREE.MeshBasicMaterial({
          map: createTextSignTexture("#E11D48", "#FFFFFF", "#FFFFFF", "STOP"),
        })
      );
      stopBoard.position.set(stopX - 4.4, 2.8, stopZ);
      scene.add(stopPole, stopBoard);

      // Cross-Traffic 3D Car
      crossCar = build3DCar(0x38bdf8);
      crossCar.group.rotation.y = Math.PI / 2;
      crossCar.group.position.set(16, 0, stopZ - 6);
      scene.add(crossCar.group);

      // 40 km/h School Zone Sign & Arch
      const schX = roadCenterXAtZ(schoolStartZ, false);
      const schBoard = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 1.3, 0.1),
        new THREE.MeshBasicMaterial({
          map: createTextSignTexture("#FACC15", "#0F172A", "#E11D48", "40", "SCHOOL"),
        })
      );
      schBoard.position.set(schX - 4.5, 2.6, schoolStartZ);
      scene.add(schBoard);

      // Parked Hazard Van + Cyclist
      const vx = roadCenterXAtZ(vanZ, false) - 2.1;
      const van = build3DCar(0xf97316, { isVan: true });
      van.group.position.set(vx, 0, vanZ);
      scene.add(van.group);
      obstacles.push({
        x: vx,
        z: vanZ,
        hw: 1.05,
        hl: 2.35,
        label: "parked hazard van",
        mesh: van.group,
        kind: "van",
      });

      // Cyclist in right merge lane
      cyclistMesh = new THREE.Group();
      const bikeBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 1.1, 1.3),
        new THREE.MeshStandardMaterial({ color: 0x22d3ee })
      );
      bikeBody.position.y = 0.7;
      const helmet = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 12, 12),
        new THREE.MeshStandardMaterial({ color: 0xfacc15 })
      );
      helmet.position.y = 1.5;
      cyclistMesh.add(bikeBody, helmet);
      cyclistMesh.position.set(roadCenterXAtZ(vanZ, false) - 0.3, 0, vanZ + 12);
      scene.add(cyclistMesh);

      // Zebra Crossing Stripes + Walking 3D Pedestrian
      const zx = roadCenterXAtZ(zebraZ, false);
      for (let lx = -3.4; lx <= 3.4; lx += 0.9) {
        const stripe = new THREE.Mesh(
          new THREE.PlaneGeometry(0.45, 3.0),
          whiteLineMat
        );
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(zx + lx, 0.02, zebraZ);
        scene.add(stripe);
      }
      pedMesh = new THREE.Group();
      const torso = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.95, 0.35),
        new THREE.MeshStandardMaterial({ color: 0xf97316 })
      );
      torso.position.y = 0.95;
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 12, 12),
        new THREE.MeshStandardMaterial({ color: 0xfde68a })
      );
      head.position.y = 1.62;
      pedMesh.add(torso, head);
      pedMesh.position.set(zx + 4.2, 0, zebraZ);
      scene.add(pedMesh);

      // Green Finish Gate Arch
      const fx = roadCenterXAtZ(finishZ, false);
      const archMat = new THREE.MeshStandardMaterial({ color: 0x16a34a });
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5, 0.4), archMat);
      pL.position.set(fx - 4.4, 2.5, finishZ);
      const pR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5, 0.4), archMat);
      pR.position.set(fx + 4.4, 2.5, finishZ);
      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(9.2, 1.1, 0.35),
        new THREE.MeshBasicMaterial({
          map: createTextSignTexture("#16A34A", "#FFFFFF", "#FFFFFF", "FINISH GATE"),
        })
      );
      banner.position.set(fx, 4.8, finishZ);
      scene.add(pL, pR, banner);
    }

    // Active 3D AI Traffic (Oncoming + Same-Lane Lead & Rear-Mirror Trailing Cars)
    interface TrafficActor {
      car: ReturnType<typeof build3DCar>;
      z: number;
      laneOffset: number;
      speedMs: number; // + = -Z forward, - = +Z oncoming
      advancedOnly?: boolean;
      isRearFollower?: boolean;
    }
    const trafficCars: TrafficActor[] = [];
    if (isParkingScenario) {
      const lotCar = build3DCar(0x0ea5e9);
      scene.add(lotCar.group);
      trafficCars.push({
        car: lotCar,
        z: -60,
        laneOffset: 4.1,
        speedMs: -6.5,
        advancedOnly: true,
      });
    } else {
      const oncomingSpecs: Array<{ z: number; color: number; speedMs: number }> = [
        { z: -65, color: 0x3b82f6, speedMs: -11.5 },
        { z: -155, color: 0xec4899, speedMs: -12.5 },
        { z: -255, color: 0x10b981, speedMs: -11.0 },
      ];
      for (const spec of oncomingSpecs) {
        const tc = build3DCar(spec.color);
        scene.add(tc.group);
        trafficCars.push({ car: tc, z: spec.z, laneOffset: 2.0, speedMs: spec.speedMs });
      }
      // Lead car ahead + Trailing car visible in Rear-View Mirror (Advanced Exam)
      const leadCar = build3DCar(0xf43f5e);
      scene.add(leadCar.group);
      trafficCars.push({
        car: leadCar,
        z: -48,
        laneOffset: -1.8,
        speedMs: 9.2,
        advancedOnly: true,
      });

      const rearCar = build3DCar(0x8b5cf6);
      scene.add(rearCar.group);
      trafficCars.push({
        car: rearCar,
        z: 22,
        laneOffset: -1.8,
        speedMs: 8.8,
        advancedOnly: true,
        isRearFollower: true,
      });
    }

    let rafId = 0;
    let lastTime = performance.now();

    const finishRun = (status: "passed" | "failed") => {
      if (runStateRef.current !== "running") return;
      runStateRef.current = status;
      setRunState(status);
      soundRef.current.stopEngine();
      const snap = assessorRef.current.getSnapshot();
      setSnapshot(snap);
      if (status === "passed") soundRef.current.playPassFanfare();
      else soundRef.current.playCrashAlarm();
      onRunComplete({
        scenarioId,
        scenarioTitle: scenarioMeta.title,
        snapshot: snap,
        durationSeconds: Math.round(simRef.current.elapsedSec),
      });
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const s = simRef.current;
      const assessor = assessorRef.current;

      if (runStateRef.current === "running") {
        const isBeginner = gameLevelRef.current === "beginner";
        s.elapsedSec += dt;
        const limitSec = isBeginner ? 200 : isParkingScenario ? 110 : 95;
        const timeLeftSec = Math.max(0, limitSec - s.elapsedSec);

        if (timeLeftSec <= 0) {
          assessor.triggerInstantFail(
            "Flow",
            `Time limit (${limitSec}s) expired before completing the exercise.`,
            s.elapsedSec
          );
          finishRun("failed");
        }

        if (s.alertTimer > 0) {
          s.alertTimer = Math.max(0, s.alertTimer - dt);
          if (s.alertTimer === 0) s.activeAlert = null;
        }

        const gas = keysRef.current.gas || gestureRef.current.gas;
        const keyBrake = keysRef.current.brake;
        const gestureStop = gestureRef.current.brake;
        const brake = keyBrake || gestureStop;
        const left = keysRef.current.left || gestureRef.current.left;
        const right = keysRef.current.right || gestureRef.current.right;
        const turnAssist =
          !gas && !brake && (gestureRef.current.left || gestureRef.current.right);

        // Realistic 3D Vehicle Physics:
        // - W / Up / Gas accelerates in active gear (D = forward, R = backward)
        // - S / Down / Brake-Rev brakes when moving forward, then reverses smoothly backward!
        // - Two-hand gesture Stop always brings the car to 0 km/h.
        const maxSpeedMs = isParkingScenario ? 5.6 : 17.5;
        const maxReverseMs = -5.4;
        if (gestureStop) {
          if (Math.abs(s.speedMs) > 0.25) {
            const decel = Math.sign(s.speedMs) * 15 * dt;
            s.speedMs =
              Math.abs(decel) >= Math.abs(s.speedMs) ? 0 : s.speedMs - decel;
          } else {
            s.speedMs = 0;
          }
        } else if (keyBrake) {
          if (s.speedMs > 0.25) {
            const decel = 15 * dt;
            s.speedMs = Math.max(0, s.speedMs - decel);
          } else {
            s.speedMs = Math.max(maxReverseMs, s.speedMs - 7.8 * dt);
          }
        } else if (gas) {
          const dir = gearRef.current === "D" ? 1 : -1;
          s.speedMs = Math.max(
            maxReverseMs,
            Math.min(maxSpeedMs, s.speedMs + dir * 8.4 * dt)
          );
        } else if (turnAssist && Math.abs(s.speedMs) < 3.6) {
          const dir = gearRef.current === "D" ? 1 : -1;
          s.speedMs += dir * 4.5 * dt;
        } else {
          // Natural rolling friction
          const drag = Math.sign(s.speedMs) * 2.4 * dt;
          s.speedMs =
            Math.abs(drag) >= Math.abs(s.speedMs) ? 0 : s.speedMs - drag;
        }

        const isReversing = s.speedMs < -0.15 || gearRef.current === "R";

        const steerInput = (left ? 1 : 0) - (right ? 1 : 0);
        s.steerAngle += (steerInput * 0.56 - s.steerAngle) * Math.min(1, dt * 9);

        // Bicycle kinematics
        const wheelBase = 2.75;
        if (Math.abs(s.speedMs) > 0.04) {
          const angularVel = (s.speedMs / wheelBase) * Math.tan(s.steerAngle);
          s.heading += angularVel * dt;
          s.x -= Math.sin(s.heading) * s.speedMs * dt;
          s.z -= Math.cos(s.heading) * s.speedMs * dt;
        }

        const speedKmh = Math.abs(s.speedMs) * 3.6;
        soundRef.current.updateEngine(speedKmh);

        // Update 3D player car transform, steerable front wheels, cockpit wheel, suspension & lights
        playerCar.group.position.set(s.x, 0, s.z);
        playerCar.group.rotation.y = s.heading;
        const targetPitch = keyBrake && s.speedMs > 0.5 ? -0.025 : gas ? 0.018 : 0;
        const targetRoll = s.steerAngle * Math.min(1, Math.abs(s.speedMs) / 8) * 0.055;
        playerCar.bodyGroup.rotation.x +=
          (targetPitch - playerCar.bodyGroup.rotation.x) * Math.min(1, dt * 8);
        playerCar.bodyGroup.rotation.z +=
          (targetRoll - playerCar.bodyGroup.rotation.z) * Math.min(1, dt * 8);
        playerCar.steeringWheel.rotation.z = s.steerAngle * 2.2;
        for (const fp of playerCar.frontWheelPivots) {
          fp.rotation.y = s.steerAngle;
        }
        for (const wMesh of playerCar.wheels) {
          wMesh.rotation.x -= s.speedMs * dt * 2.5;
        }
        for (const bl of playerCar.brakeLights) {
          (bl.material as THREE.MeshBasicMaterial).color.setHex(
            gestureStop || (keyBrake && s.speedMs > 0.25) ? 0xff2a55 : 0x7f1d1d
          );
        }
        for (const rl of playerCar.reverseLights) {
          (rl.material as THREE.MeshBasicMaterial).color.setHex(
            isReversing ? 0xffffff : 0x475569
          );
        }

        // Gentle cloud drift
        for (let ci = 0; ci < clouds.length; ci++) {
          clouds[ci].position.x += dt * (0.4 + (ci % 3) * 0.15);
          if (clouds[ci].position.x > 110) clouds[ci].position.x = -110;
        }

        // Update Active 3D AI Traffic + Collision Check
        const isBeginnerLevel = gameLevelRef.current === "beginner";
        for (const tc of trafficCars) {
          if (tc.advancedOnly && isBeginnerLevel) {
            tc.car.group.visible = false;
            continue;
          }
          tc.car.group.visible = true;
          tc.z -= tc.speedMs * dt;
          if (isParkingScenario) {
            if (tc.z > 16) tc.z = -70;
          } else {
            if (tc.speedMs < 0 && tc.z > s.z + 35) {
              tc.z = s.z - 165 - Math.random() * 45;
            } else if (tc.isRearFollower) {
              // Keep safe following gap behind player so it NEVER rear-ends at spawn or stops!
              if (tc.z < s.z + 15) tc.z = s.z + 15;
              if (tc.z > s.z + 36) tc.z = s.z + 20;
            } else if (tc.speedMs > 0) {
              if (tc.z < s.z - 140) tc.z = s.z - 45;
              if (tc.z > s.z + 38) tc.z = s.z - 55;
            }
          }
          const cx = roadCenterXAtZ(tc.z, isParkingScenario) + tc.laneOffset;
          const cxNext =
            roadCenterXAtZ(tc.z - Math.sign(tc.speedMs) * 2, isParkingScenario) +
            tc.laneOffset;
          const roadYaw = Math.atan2(
            cx - cxNext,
            Math.sign(tc.speedMs) * 2
          );
          tc.car.group.position.set(cx, 0, tc.z);
          tc.car.group.rotation.y = tc.speedMs >= 0 ? roadYaw : roadYaw + Math.PI;
          for (const wMesh of tc.car.wheels) {
            wMesh.rotation.x -= Math.abs(tc.speedMs) * dt * 2.5;
          }
          if (
            s.elapsedSec > 2.5 &&
            Math.abs(s.x - cx) < 1.72 &&
            Math.abs(s.z - tc.z) < 3.85
          ) {
            if (isBeginnerLevel) {
              s.speedMs = 0;
              s.z += 2.2;
              if (s.elapsedSec - s.lastAlertSec > 2.0) {
                s.lastAlertSec = s.elapsedSec;
                s.activeAlert = {
                  severity: "warning",
                  title: "PRACTICE BUMP",
                  detail: "Watch the traffic lane! Keep left and carry on.",
                };
                s.alertTimer = 1.8;
              }
            } else {
              assessor.recordCollision("traffic vehicle", s.elapsedSec);
              finishRun("failed");
              break;
            }
          }
        }

        // Move Sun shadow frustum with car
        sunLight.position.set(s.x + 30, 55, s.z + 25);
        sunLight.target.position.set(s.x, 0, s.z - 10);

        // Collision check against cones / parked cars / hazard van
        let nearestObstacleM = 99;
        for (const ob of obstacles) {
          const dx = Math.abs(s.x - ob.x);
          const dz = Math.abs(s.z - ob.z);
          const clearance = Math.hypot(
            Math.max(0, dx - ob.hw - 0.85),
            Math.max(0, dz - ob.hl - 1.95)
          );
          if (clearance < nearestObstacleM) nearestObstacleM = clearance;

          if (dx < ob.hw + 0.82 && dz < ob.hl + 1.85) {
            if (isBeginnerLevel) {
              // Gentle bounce-back in Beginner Practice mode so user can keep practicing!
              s.speedMs = -Math.sign(s.speedMs || 1) * 1.6;
              s.z += (s.z >= ob.z ? 1 : -1) * 0.45;
              if (s.elapsedSec - s.lastAlertSec > 1.8) {
                s.lastAlertSec = s.elapsedSec;
                assessor.recordMinorFault(
                  "Path",
                  5,
                  `Practice bump on ${ob.label} — steer clear!`,
                  s.elapsedSec,
                  `bump_${ob.label}`,
                  2.5
                );
                s.activeAlert = {
                  severity: "warning",
                  title: "GENTLE BUMP (PRACTICE)",
                  detail: `Touched ${ob.label}! Steer away and keep practicing.`,
                };
                s.alertTimer = 1.8;
              }
            } else {
              assessor.recordCollision(ob.label, s.elapsedSec);
              finishRun("failed");
            }
            break;
          }
        }

        // Keep road practical car within road bounds
        const rCenter = roadCenterXAtZ(s.z, isParkingScenario);
        const maxSide = isParkingScenario ? 8.2 : 5.1;
        if (Math.abs(s.x - rCenter) > maxSide) {
          s.x = rCenter + Math.sign(s.x - rCenter) * maxSide;
          s.speedMs *= 0.6;
        }

        let statusHint = telemetry.statusHint;
        let speedLimit = isParkingScenario ? 15 : 50;

        // PARKING EXERCISES LOGIC
        if (parkingTarget) {
          const dx = s.x - parkingTarget.x;
          const dz = s.z - parkingTarget.z;
          const dist = Math.hypot(dx, dz);

          // Shortest angular error
          const normAngle = (a: number) => {
            let v = ((a + Math.PI) % (2 * Math.PI)) - Math.PI;
            if (v < -Math.PI) v += 2 * Math.PI;
            return Math.abs(v);
          };
          let angErr = normAngle(s.heading - parkingTarget.targetHeading);
          if (parkingTarget.allowFlippedHeading) {
            angErr = Math.min(
              angErr,
              normAngle(s.heading - (parkingTarget.targetHeading + Math.PI))
            );
          }
          const angDeg = Math.round((angErr * 180) / Math.PI);
          const reqDist = isBeginnerLevel ? 1.9 : 1.35;
          const reqAng = isBeginnerLevel ? 28 : 22;
          const reqHold = isBeginnerLevel ? 0.8 : 1.2;
          const insideBay = dist < reqDist && angDeg <= reqAng;

          if (insideBay && speedKmh < 1.8) {
            s.parkingHoldSec += dt;
            statusHint = `HOLD STILL inside bay: ${s.parkingHoldSec.toFixed(1)}s / ${reqHold}s`;
            if (s.parkingHoldSec >= reqHold) {
              assessor.recordGoodObservation(
                "Vehicle Management",
                "Parked cleanly inside 3D bay!",
                s.elapsedSec
              );
              finishRun("passed");
            }
          } else {
            s.parkingHoldSec = 0;
            if (gearRef.current === "D" && s.z > parkingTarget.z + 1) {
              statusHint = "Drive forward past the green 3D bay, then hold S / ↓ (or tap R) to reverse!";
            } else if (gearRef.current === "D" && s.speedMs >= -0.1) {
              statusHint = "Now hold S / ↓ (or tap Gear R) and steer smoothly into the green bay!";
            } else if (!insideBay) {
              statusHint = `Reversing: ${dist.toFixed(1)}m from bay centre · Angle offset ${angDeg}°`;
            } else {
              statusHint = "Inside bay! Release pedals to hold 0 km/h!";
            }
          }

          if (bayMeshMat) {
            bayMeshMat.color.setHex(insideBay ? 0x4ade80 : 0x22c55e);
            bayMeshMat.opacity = insideBay ? 0.55 : 0.28;
          }

          // Parking radar proximity beep
          if (
            gearRef.current === "R" &&
            nearestObstacleM < 2.2 &&
            s.elapsedSec - s.lastBeepSec > Math.max(0.18, nearestObstacleM * 0.28)
          ) {
            s.lastBeepSec = s.elapsedSec;
            soundRef.current.playCautionAlert();
          }

          setParkingSensor({
            distToCenterM: Number(dist.toFixed(1)),
            angleDeg: angDeg,
            insideBay,
            holdSec: Number(s.parkingHoldSec.toFixed(1)),
            nearestObstacleM: Number(nearestObstacleM.toFixed(1)),
          });
        } else {
          // 3D ROAD PRACTICAL LOGIC
          if (crossCar) {
            s.crossCarX = ((s.crossCarX - 6.5 * dt + 22) % 44) - 22;
            crossCar.group.position.x = s.crossCarX;
          }
          if (cyclistMesh) {
            s.cyclistZ -= 5.2 * dt;
            if (s.cyclistZ < vanZ - 45) s.cyclistZ = vanZ + 18;
            cyclistMesh.position.set(
              roadCenterXAtZ(s.cyclistZ, false) - 0.4,
              0,
              s.cyclistZ
            );
          }
          if (pedMesh) {
            s.pedX = Math.sin(s.elapsedSec * 1.1) * 4.4;
            pedMesh.position.x = roadCenterXAtZ(zebraZ, false) + s.pedX;
          }

          // CP1: STOP line hold
          const distStop = s.z - stopZ;
          if (!s.stopCompleted && distStop > 0 && distStop < 7.5 && speedKmh < 1.2) {
            s.stopHoldSec += dt;
            statusHint = `HOLDING STOP: ${s.stopHoldSec.toFixed(1)}s / 1.5s`;
            if (s.stopHoldSec >= 1.5) {
              s.stopCompleted = true;
              assessor.recordGoodObservation(
                "Responsiveness",
                "Executed full 1.5s STOP line hold!",
                s.elapsedSec
              );
              soundRef.current.playSuccessChime();
            }
          } else if (!s.stopCompleted && s.z < stopZ - 2.5) {
            if (isBeginnerLevel) {
              s.stopCompleted = true;
              assessor.recordMinorFault(
                "Responsiveness",
                5,
                "Practice tip: hold 0 km/h at STOP sign in Advanced mode.",
                s.elapsedSec
              );
            } else {
              assessor.recordRollingStop(s.elapsedSec);
              s.stopCompleted = true;
            }
          }

          // CP2: 40 km/h School Zone
          if (s.z <= schoolStartZ && s.z >= schoolEndZ) {
            speedLimit = 40;
            if (speedKmh > 43 && s.elapsedSec - s.lastAlertSec > 2.0) {
              s.lastAlertSec = s.elapsedSec;
              if (!isBeginnerLevel) {
                assessor.checkSpeed(speedKmh, 40, s.elapsedSec);
              }
              s.activeAlert = {
                severity: isBeginnerLevel ? "warning" : "danger",
                title: "SCHOOL ZONE 40 KM/H",
                detail: "Slow down to 40 km/h or below!",
              };
              s.alertTimer = 1.6;
            }
          }

          // CP4: Zebra pedestrian check
          if (
            pedMesh &&
            Math.abs(s.z - zebraZ) < 3.2 &&
            Math.abs(s.x - pedMesh.position.x) < 2.2 &&
            speedKmh > 3
          ) {
            if (isBeginnerLevel) {
              s.speedMs = 0;
              s.activeAlert = {
                severity: "warning",
                title: "ZEBRA CROSSING",
                detail: "Slow down and wait for pedestrian to cross!",
              };
              s.alertTimer = 1.5;
            } else {
              assessor.triggerInstantFail(
                "Responsiveness",
                "Failed to yield to pedestrian on Zebra Crossing!",
                s.elapsedSec
              );
              finishRun("failed");
            }
          }

          // Finish Gate
          if (s.z <= finishZ) {
            assessor.recordGoodObservation(
              "Flow",
              `Completed 3D ${scenarioMeta.shortTitle}!`,
              s.elapsedSec
            );
            finishRun(assessor.getSnapshot().passed ? "passed" : "failed");
          }
        }

        if (s.elapsedSec - s.lastHudSync >= 0.08) {
          s.lastHudSync = s.elapsedSec;
          setSnapshot(assessor.getSnapshot());
          setTelemetry({
            speedKmh,
            speedLimitKmh: speedLimit,
            indicator: s.indicator,
            mirrorAgeSec: 0,
            headCheckAgeSec: 0,
            stopHoldSec: s.stopHoldSec,
            stopCompleted: s.stopCompleted,
            elapsedSec: s.elapsedSec,
            timeLeftSec,
            statusHint,
            activeAlert: s.activeAlert,
          });
        }
      }

      // Smooth 3D Camera Tracking (First-Person Cockpit / Chase / Top-Down)
      const camMode = cameraModeRef.current;
      for (const m of playerCar.cockpitHideMeshes) {
        m.visible = camMode !== "cockpit";
      }
      if (camMode === "chase") {
        const camDist = isParkingScenario ? 7.8 : 7.2;
        const camHeight = isParkingScenario ? 3.8 : 3.1;
        const targetCamX = s.x + Math.sin(s.heading) * camDist;
        const targetCamZ = s.z + Math.cos(s.heading) * camDist;
        camera.position.lerp(new THREE.Vector3(targetCamX, camHeight, targetCamZ), 0.14);
        const lookX = s.x - Math.sin(s.heading) * 6;
        const lookZ = s.z - Math.cos(s.heading) * 6;
        camera.lookAt(lookX, 1.0, lookZ);
      } else if (camMode === "cockpit") {
        // Australian RHD driver seat position looking over the hood
        const rightOffset = 0.42;
        const camX = s.x + Math.cos(s.heading) * rightOffset + Math.sin(s.heading) * 0.05;
        const camZ = s.z - Math.sin(s.heading) * rightOffset + Math.cos(s.heading) * 0.05;
        camera.position.set(camX, 1.28, camZ);
        const lookX = s.x - Math.sin(s.heading) * 18;
        const lookZ = s.z - Math.cos(s.heading) * 18;
        camera.lookAt(lookX, 1.12, lookZ);
      } else {
        // Top-Down Parking Bird's-Eye View
        camera.position.lerp(new THREE.Vector3(s.x, 19, s.z + 2), 0.14);
        camera.lookAt(s.x, 0, s.z);
      }

      const viewW = renderer.domElement.clientWidth || width;
      const viewH = renderer.domElement.clientHeight || height;
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, viewW, viewH);
      renderer.render(scene, camera);

      // Live Rear-View + Left & Right Wing Mirrors (Cockpit or Reversing)
      const showMirror =
        camMode === "cockpit" || s.speedMs < -0.15 || gearRef.current === "R";
      if (showMirror) {
        renderer.setScissorTest(true);

        // 1. Center Rear-View Mirror
        const mw = viewW >= 640 ? 220 : 138;
        const mh = viewW >= 640 ? 74 : 48;
        const mx = Math.round((viewW - mw) / 2);
        const my = viewH - mh - 10;
        const rearX = s.x + Math.sin(s.heading) * 1.1;
        const rearZ = s.z + Math.cos(s.heading) * 1.1;
        rearCamera.position.set(rearX, 1.45, rearZ);
        rearCamera.lookAt(
          s.x + Math.sin(s.heading) * 24,
          1.05,
          s.z + Math.cos(s.heading) * 24
        );
        rearCamera.aspect = mw / mh;
        rearCamera.updateProjectionMatrix();
        renderer.setViewport(mx, my, mw, mh);
        renderer.setScissor(mx, my, mw, mh);
        renderer.clearDepth();
        renderer.render(scene, rearCamera);

        // 2. Left & Right Side Wing Mirrors
        const sideW = viewW >= 640 ? 128 : 86;
        const sideH = viewW >= 640 ? 56 : 40;
        const sideY = viewH - sideH - 52;

        // Left Wing Mirror (looks back & slightly left along left flank)
        const lmX = s.x - Math.cos(s.heading) * 1.05 - Math.sin(s.heading) * 0.4;
        const lmZ = s.z + Math.sin(s.heading) * 1.05 - Math.cos(s.heading) * 0.4;
        leftMirrorCamera.position.set(lmX, 1.08, lmZ);
        leftMirrorCamera.lookAt(
          s.x - Math.cos(s.heading) * 2.9 + Math.sin(s.heading) * 18,
          0.85,
          s.z + Math.sin(s.heading) * 2.9 + Math.cos(s.heading) * 18
        );
        leftMirrorCamera.aspect = sideW / sideH;
        leftMirrorCamera.updateProjectionMatrix();
        renderer.setViewport(10, sideY, sideW, sideH);
        renderer.setScissor(10, sideY, sideW, sideH);
        renderer.clearDepth();
        renderer.render(scene, leftMirrorCamera);

        // Right Wing Mirror (looks back & slightly right along right flank)
        const rmX = s.x + Math.cos(s.heading) * 1.05 - Math.sin(s.heading) * 0.4;
        const rmZ = s.z - Math.sin(s.heading) * 1.05 - Math.cos(s.heading) * 0.4;
        rightMirrorCamera.position.set(rmX, 1.08, rmZ);
        rightMirrorCamera.lookAt(
          s.x + Math.cos(s.heading) * 2.9 + Math.sin(s.heading) * 18,
          0.85,
          s.z - Math.sin(s.heading) * 2.9 + Math.cos(s.heading) * 18
        );
        rightMirrorCamera.aspect = sideW / sideH;
        rightMirrorCamera.updateProjectionMatrix();
        renderer.setViewport(viewW - sideW - 10, sideY, sideW, sideH);
        renderer.setScissor(viewW - sideW - 10, sideY, sideW, sideH);
        renderer.clearDepth();
        renderer.render(scene, rightMirrorCamera);

        renderer.setScissorTest(false);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
    };
  }, [scenarioId, isParkingScenario, scenarioMeta.shortTitle, scenarioMeta.title, onRunComplete]);

  const bindHold = (control: "gas" | "brake" | "left" | "right") => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      if (
        runStateRef.current === "ready" &&
        (control === "gas" || control === "brake")
      ) {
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

      {/* 3D WebGL Driving & Parking Viewport */}
      <div className="relative h-[340px] w-full overflow-hidden rounded-2xl border-2 border-slate-700 bg-slate-950 shadow-2xl sm:h-[460px]">
        <div ref={mountRef} className="h-full w-full touch-none select-none" />

        {/* Top-Left Camera View & Level Pill */}
        <div className="absolute left-2.5 top-2.5 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setCameraMode((prev) =>
                prev === "chase" ? "cockpit" : prev === "cockpit" ? "top" : "chase"
              )
            }
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950/90 px-2 py-1.5 text-[10px] font-black text-white backdrop-blur hover:border-lplate sm:px-2.5 sm:text-[11px]"
          >
            <Camera className="h-3.5 w-3.5 text-lplate" />
            {cameraMode === "chase"
              ? "Chase"
              : cameraMode === "cockpit"
              ? "Cockpit"
              : "Top"}
          </button>
          <button
            type="button"
            onClick={() =>
              setGameLevel((prev) =>
                prev === "beginner" ? "advanced" : "beginner"
              )
            }
            className={`rounded-xl border px-2 py-1.5 text-[10px] font-black backdrop-blur sm:text-[11px] ${
              gameLevel === "beginner"
                ? "border-emerald-400/70 bg-emerald-950/85 text-emerald-300"
                : "border-rose-400/70 bg-rose-950/85 text-rose-300"
            }`}
          >
            {gameLevel === "beginner" ? "Beginner" : "Advanced"}
          </button>
        </div>

        {/* Top-Center Live Rear-View Mirror + Left & Right Wing Mirrors */}
        {(cameraMode === "cockpit" || gear === "R") && (
          <>
            <div className="pointer-events-none absolute top-[10px] left-1/2 z-10 h-[48px] w-[138px] -translate-x-1/2 rounded-xl border-2 border-slate-600/90 shadow-[0_0_20px_rgba(0,0,0,0.75)] sm:h-[74px] sm:w-[220px]">
              <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 rounded border border-slate-700 bg-slate-900/95 px-1.5 py-0.5 font-mono text-[8px] font-black tracking-widest text-amber-300">
                REAR MIRROR
              </span>
            </div>

            <div className="pointer-events-none absolute top-[52px] left-[10px] z-10 h-[40px] w-[86px] rounded-xl border-2 border-slate-600/90 shadow-[0_0_16px_rgba(0,0,0,0.75)] sm:h-[56px] sm:w-[128px]">
              <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 rounded border border-slate-700 bg-slate-900/95 px-1.5 py-0.5 font-mono text-[8px] font-black tracking-widest text-sky-300">
                L MIRROR
              </span>
            </div>

            <div className="pointer-events-none absolute top-[52px] right-[10px] z-10 h-[40px] w-[86px] rounded-xl border-2 border-slate-600/90 shadow-[0_0_16px_rgba(0,0,0,0.75)] sm:h-[56px] sm:w-[128px]">
              <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 rounded border border-slate-700 bg-slate-900/95 px-1.5 py-0.5 font-mono text-[8px] font-black tracking-widest text-sky-300">
                R MIRROR
              </span>
            </div>
          </>
        )}

        {/* Top-Right Gear Pill */}
        <div className="absolute right-2.5 top-2.5 z-10">
          <button
            type="button"
            onClick={toggleGear}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-[11px] font-black backdrop-blur transition-all sm:px-3 sm:text-xs ${
              gear === "R"
                ? "border-pplate bg-pplate text-white shadow-glowRed"
                : "border-highway bg-highway/85 text-white"
            }`}
          >
            GEAR: {gear === "D" ? "D" : "R"}
          </button>
        </div>

        {/* Co-Driver / Instructor Dialogue Bubble (教妹妹開車 style) */}
        {runState === "running" && (
          <div className="pointer-events-none absolute right-2.5 bottom-2.5 z-10 hidden max-w-xs items-center gap-2 rounded-2xl border border-amber-300/40 bg-slate-950/85 px-3 py-2 text-[11px] text-amber-100 shadow-lg backdrop-blur sm:flex">
            <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-black text-slate-950">
              妹
            </span>
            <span className="leading-snug font-semibold">
              {telemetry.statusHint}
            </span>
          </div>
        )}

        {/* Live Parking Sensor Radar HUD during Parking Exercises */}
        {parkingSensor && runState === "running" && (
          <div className="absolute bottom-2.5 left-2.5 z-10 rounded-xl border border-slate-700 bg-slate-950/90 px-3 py-2 text-[11px] backdrop-blur">
            <div className="flex items-center gap-3 font-mono font-black">
              <span
                className={
                  parkingSensor.insideBay ? "text-green-400" : "text-lplate"
                }
              >
                {parkingSensor.insideBay
                  ? `✓ IN BAY (${parkingSensor.holdSec}s/1.2s)`
                  : `BAY: ${parkingSensor.distToCenterM}m`}
              </span>
              <span className="text-slate-300">
                ANGLE: {parkingSensor.angleDeg}°
              </span>
              <span
                className={
                  parkingSensor.nearestObstacleM < 1.2
                    ? "text-rose-400 animate-pulse"
                    : "text-sky-300"
                }
              >
                CONE/CAR: {parkingSensor.nearestObstacleM}m
              </span>
            </div>
          </div>
        )}

        {/* Real-Time Front-Camera Hand Gesture Overlay */}
        <HandGestureOverlay
          enabled={handGestureEnabled}
          initialStream={gestureCameraStream}
          onGestureUpdate={handleHandGestureUpdate}
        />

        {runState === "ready" && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center overflow-y-auto bg-slate-950/80 p-4 text-center backdrop-blur-[2px] sm:p-6">
            <span className="rounded-full border border-lplate/40 bg-lplate/15 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-lplate sm:text-[11px]">
              {scenarioMeta.badge} · 3D DRIVING LAB
            </span>
            <h2 className="mt-2 text-lg font-black text-white sm:text-2xl">
              {scenarioMeta.title}
            </h2>
            <p className="mt-1.5 max-w-md text-[11px] leading-relaxed text-slate-300 sm:text-xs">
              {scenarioMeta.description}
            </p>

            {/* Game Level Selector: Beginner (Practice) vs Advanced (PDA Exam) */}
            <div className="mt-3 inline-flex rounded-xl border border-slate-700 bg-slate-900/90 p-1">
              <button
                type="button"
                onClick={() => setGameLevel("beginner")}
                className={`rounded-lg px-3 py-1.5 text-xs font-black transition-all ${
                  gameLevel === "beginner"
                    ? "bg-emerald-500 text-slate-950 shadow"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Beginner · Practice
              </button>
              <button
                type="button"
                onClick={() => setGameLevel("advanced")}
                className={`rounded-lg px-3 py-1.5 text-xs font-black transition-all ${
                  gameLevel === "advanced"
                    ? "bg-pplate text-white shadow"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Advanced · Exam
              </button>
            </div>
            <p className="mt-1.5 text-[10px] text-slate-400">
              {gameLevel === "beginner"
                ? "Easy practice: No instant fails on bumps, calm traffic, wider bay target."
                : "Full PDA Exam: Active traffic in both lanes, strict rules & precision parking."}
            </p>

            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2.5">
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
                Start 3D Drive
              </Button>
            </div>
            <p className="mt-3 font-mono text-[10px] text-slate-400 sm:text-[11px]">
              R = Reverse Gear · C = Camera View · ✊ Stone = Gas · L/R Hand = Steer · ✋✋ = Stop
            </p>
          </div>
        )}
      </div>

      {/* Live Hand Gesture Guide Bar */}
      {handGestureEnabled && (
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-lplate/40 bg-road-card p-2 text-center text-[11px] font-black sm:grid-cols-4">
          <div
            className={`rounded-xl border px-2 py-1.5 transition-all ${
              activeGesture === "accelerate"
                ? "border-highway bg-highway text-white shadow-glowGreen"
                : "border-slate-800 bg-slate-900/90 text-green-300"
            }`}
          >
            ✊ Stone · {gear === "R" ? "Reverse" : "Accelerate"}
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

      {/* Mobile & Desktop 3D Controls: Left, Right, Stop, Gas, Gear D/R, Restart */}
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
              <span>Brake / Rev</span>
            </button>
            <button
              type="button"
              {...bindHold("gas")}
              className="flex h-14 flex-1 items-center justify-center gap-1 rounded-xl border border-highway/60 bg-highway/25 text-xs font-black text-green-300 active:bg-highway active:text-white select-none touch-none sm:h-12"
            >
              <ArrowUp className="h-5 w-5" />
              <span>{gear === "R" ? "Reverse" : "Gas"}</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleGear}
          className={`flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl border font-mono text-sm font-black sm:h-12 ${
            gear === "R"
              ? "border-pplate bg-pplate text-white"
              : "border-highway bg-highway/25 text-green-300"
          }`}
        >
          {gear}
        </button>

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
