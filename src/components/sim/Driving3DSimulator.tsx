"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { speakTrainer, stopTrainerVoice } from "@/lib/trainerVoice";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Volume2,
  VolumeX,
  Eye,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Square,
} from "lucide-react";
import {
  PdaAssessorMachine,
  PdaSnapshot,
  RoadScenarioId,
  SIM_SCENARIOS,
} from "@/lib/pdaScoring";
import { AssessorHUD, LiveTelemetry, LiveWarningAlert } from "./AssessorHUD";
import { HeadCamOverlay } from "./HeadCamOverlay";
import { HeadLookZone, HeadPoseReading } from "@/lib/headTracker";
import { DrivingSoundEngine } from "@/lib/simAudio";
import { Button } from "@/components/ui/Button";

export type CameraMode = "cockpit" | "chase" | "top";
export type GameLevel = "beginner" | "advanced";
export type SceneTheme = "sunset" | "day" | "night" | "rain";

interface TutorialPrompt {
  id: string;
  badge: string;
  title: string;
  en: string;
  zh: string;
  actionHint: string;
}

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
function roadCenterXAtZ(_z: number, _isParking: boolean): number {
  return 0;
}

/**
 * Checks whether (x, z) is on paved asphalt across the Australian PDA circuit
 * (Main N-S Ave x=0, E-W Crossroads z=-85, U-Turn Loop at (-76,-85),
 *  Northbound Exam Ave x=-38, and Australian Clockwise Roundabout at (-38,-135)).
 */
function isOnAustralianRoad(x: number, z: number, isParking: boolean): boolean {
  if (isParking) return Math.abs(x) <= 8.2 && z <= 14 && z >= -84;
  if (Math.abs(x) <= 5.2 && z <= 14 && z >= -115) return true; // Main N-S Ave
  if (Math.abs(z - -85) <= 5.6 && x >= -88 && x <= 32) return true; // E-W Crossroads Ave
  if (Math.hypot(x - -76, z - -85) <= 11.5) return true; // U-Turn Loop Bay
  if (Math.abs(x - -38) <= 5.2 && z <= -78 && z >= -232) return true; // Exam N-S Ave
  const rbDist = Math.hypot(x - -38, z - -135);
  if (rbDist <= 13.5 && rbDist >= 4.6) return true; // Australian Clockwise Roundabout Ring
  return false;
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

function createSkyDomeTexture(theme: SceneTheme): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  if (theme === "day") {
    grad.addColorStop(0, "#0284c7");
    grad.addColorStop(0.55, "#38bdf8");
    grad.addColorStop(1, "#e0f2fe");
  } else if (theme === "night") {
    grad.addColorStop(0, "#020617");
    grad.addColorStop(0.6, "#0f172a");
    grad.addColorStop(1, "#1e1b4b");
  } else if (theme === "rain") {
    grad.addColorStop(0, "#334155");
    grad.addColorStop(0.6, "#64748b");
    grad.addColorStop(1, "#94a3b8");
  } else {
    grad.addColorStop(0, "#0f172a");
    grad.addColorStop(0.32, "#1e3a8a");
    grad.addColorStop(0.58, "#38bdf8");
    grad.addColorStop(0.78, "#f472b6");
    grad.addColorStop(0.92, "#fb923c");
    grad.addColorStop(1, "#fde68a");
  }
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

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: bodyColorHex,
    metalness: 0.55,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
    envMapIntensity: 1.35,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.25,
    roughness: 0.55,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.92,
    roughness: 0.12,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x090f1a,
    metalness: 0.15,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.6,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    metalness: 0.88,
    roughness: 0.18,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    metalness: 0.4,
    roughness: 0.3,
  });

  const w = opts?.isVan ? 2.08 : 1.94;
  const l = opts?.isVan ? 4.75 : 4.4;

  // Lower aerodynamic splitter & side skirts
  const bumper = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.04, 0.16, l + 0.08),
    trimMat
  );
  bumper.position.y = 0.28;
  bodyGroup.add(bumper);

  const steeringWheel = new THREE.Group();
  const cockpitHideMeshes: THREE.Object3D[] = [];

  if (!opts?.isVan) {
    // Realistic Smooth Bezier-Curved Automotive Silhouette
    const carShape = new THREE.Shape();
    carShape.moveTo(-2.14, 0.30);
    carShape.quadraticCurveTo(-2.20, 0.52, -2.02, 0.68); // Front bumper curve
    carShape.bezierCurveTo(-1.72, 0.78, -1.32, 0.85, -1.04, 0.90); // Sculpted hood
    carShape.bezierCurveTo(-0.82, 1.18, -0.62, 1.40, -0.36, 1.45); // Raked windshield
    carShape.bezierCurveTo(0.05, 1.48, 0.42, 1.47, 0.72, 1.42); // Sleek roofline
    carShape.bezierCurveTo(1.12, 1.32, 1.42, 1.08, 1.68, 0.96); // Fastback rear glass
    carShape.quadraticCurveTo(2.08, 0.92, 2.16, 0.76); // Trunk decklid
    carShape.quadraticCurveTo(2.20, 0.52, 2.10, 0.30); // Rear bumper curve
    carShape.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(carShape, {
      depth: w * 0.92,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.06,
      bevelSegments: 4,
      curveSegments: 18,
    });
    bodyGeo.translate(0, 0, -(w * 0.46));
    bodyGeo.rotateY(-Math.PI / 2);

    const sculptedBody = new THREE.Mesh(bodyGeo, bodyMat);
    sculptedBody.castShadow = true;
    sculptedBody.receiveShadow = true;
    bodyGroup.add(sculptedBody);
    cockpitHideMeshes.push(sculptedBody);

    // Lower hood & fenders (stay visible in Cockpit view!)
    const hoodMesh = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.95, 0.36, 1.32),
      bodyMat
    );
    hoodMesh.position.set(0, 0.60, -1.42);
    hoodMesh.castShadow = true;
    bodyGroup.add(hoodMesh);

    // Wheel arch fender flares
    for (const sx of [-w * 0.49, w * 0.49]) {
      for (const sz of [-l * 0.31, l * 0.31]) {
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(0.41, 0.06, 8, 16, Math.PI),
          trimMat
        );
        arch.rotation.y = Math.PI / 2;
        arch.position.set(sx, 0.36, sz);
        bodyGroup.add(arch);
      }
      // Door handles
      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.04, 0.18),
        chromeMat
      );
      handle.position.set(sx * 1.04, 0.82, 0.12);
      bodyGroup.add(handle);
    }

    // Tinted panoramic cabin windows + chrome trim (hidden in Cockpit view)
    const glassSide = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.98, 0.36, 1.56),
      glassMat
    );
    glassSide.position.set(0, 1.15, 0.16);
    bodyGroup.add(glassSide);
    cockpitHideMeshes.push(glassSide);

    const frontWin = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.86, 0.54, 0.08),
      glassMat
    );
    frontWin.position.set(0, 1.16, -0.76);
    frontWin.rotation.x = 0.82;
    bodyGroup.add(frontWin);
    cockpitHideMeshes.push(frontWin);

    const sharkFin = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.16, 4),
      bodyMat
    );
    sharkFin.position.set(0, 1.50, 0.65);
    sharkFin.rotation.x = -0.35;
    bodyGroup.add(sharkFin);
    cockpitHideMeshes.push(sharkFin);

    const spoiler = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.86, 0.06, 0.24),
      trimMat
    );
    spoiler.position.set(0, 0.98, 2.04);
    bodyGroup.add(spoiler);
    cockpitHideMeshes.push(spoiler);

    // Sculpted side wing mirrors on stalks
    for (const sx of [-1, 1]) {
      const stalk = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.05, 0.06),
        trimMat
      );
      stalk.position.set(sx * w * 0.51, 0.93, -0.62);
      const mirror = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.11, 0.14),
        bodyMat
      );
      mirror.position.set(sx * w * 0.57, 0.96, -0.62);
      bodyGroup.add(stalk, mirror);
    }

    // Interior RHD Dashboard, Digital Cluster & 3-Spoke Steering Wheel
    const dash = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.76, 0.24, 0.38),
      trimMat
    );
    dash.position.set(0, 0.92, -0.72);
    bodyGroup.add(dash);

    const cluster = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.12),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    cluster.position.set(0.42, 0.98, -0.52);
    bodyGroup.add(cluster);

    const wheelRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.024, 10, 24),
      trimMat
    );
    const wheelHub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.04, 14),
      rimMat
    );
    wheelHub.rotation.x = Math.PI / 2;
    steeringWheel.add(wheelRim, wheelHub);
    steeringWheel.position.set(0.42, 1.02, -0.38);
    steeringWheel.rotation.x = -0.28;
    bodyGroup.add(steeringWheel);
  } else {
    // Sculpted Realistic Delivery Van Silhouette
    const vanShape = new THREE.Shape();
    vanShape.moveTo(-2.32, 0.32);
    vanShape.quadraticCurveTo(-2.38, 0.85, -2.05, 1.25);
    vanShape.lineTo(-1.45, 1.92);
    vanShape.lineTo(2.25, 1.92);
    vanShape.quadraticCurveTo(2.38, 1.5, 2.34, 0.32);
    vanShape.closePath();

    const vanGeo = new THREE.ExtrudeGeometry(vanShape, {
      depth: w * 0.92,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 3,
      curveSegments: 12,
    });
    vanGeo.translate(0, 0, -(w * 0.46));
    vanGeo.rotateY(-Math.PI / 2);

    const vanBody = new THREE.Mesh(vanGeo, bodyMat);
    vanBody.castShadow = true;
    vanBody.receiveShadow = true;
    bodyGroup.add(vanBody);

    const frontGlass = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.86, 0.56, 0.1),
      glassMat
    );
    frontGlass.position.set(0, 1.56, -1.76);
    frontGlass.rotation.x = 0.58;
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

  // Dual Chrome Exhaust Pipes + Rear Diffuser + Full-Width LED Tail Bar
  const diffuser = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.72, 0.14, 0.12),
    trimMat
  );
  diffuser.position.set(0, 0.34, l / 2 + 0.02);
  bodyGroup.add(diffuser);
  const exhaustGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.18, 12);
  exhaustGeo.rotateX(Math.PI / 2);
  for (const ex of [-0.52, -0.38, 0.38, 0.52]) {
    const pipe = new THREE.Mesh(exhaustGeo, chromeMat);
    pipe.position.set(ex, 0.33, l / 2 + 0.06);
    bodyGroup.add(pipe);
  }
  const ledTailBar = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.86, 0.045, 0.07),
    new THREE.MeshBasicMaterial({ color: 0xe11d48 })
  );
  ledTailBar.position.set(0, 0.76, l / 2 + 0.025);
  bodyGroup.add(ledTailBar);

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

  // Super Mario Kart Chibi Driver Character (Seated in Right-Hand Kart Seat)
  if (!opts?.isVan) {
    const capColor = opts?.addLPlate ? 0xef4444 : bodyColorHex; // Mario Red cap for player!
    const driver = new THREE.Group();
    const overallsMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.6 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.55 });
    const capMat = new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.45 });

    const dTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.36, 12), overallsMat);
    dTorso.position.set(0, 0.22, 0);
    const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 14), skinMat);
    dHead.position.set(0, 0.56, 0);
    const dCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.225, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      capMat
    );
    dCap.position.set(0, 0.59, 0.01);
    const dVisor = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 12, 1, false, -0.9, 1.8), capMat);
    dVisor.position.set(0, 0.58, -0.09);
    const dEmblem = new THREE.Mesh(
      new THREE.CircleGeometry(0.065, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    dEmblem.position.set(0, 0.67, -0.21);
    dEmblem.rotation.y = Math.PI;
    // White gloved arms reaching toward steering wheel
    for (const ax of [-0.18, 0.18]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.28, 8), shirtMat);
      arm.position.set(ax, 0.28, -0.14);
      arm.rotation.x = 1.1;
      driver.add(arm);
    }
    driver.add(dTorso, dHead, dCap, dVisor, dEmblem);
    driver.position.set(opts?.addLPlate ? 0.42 : 0, 0.86, 0.08);
    bodyGroup.add(driver);
    cockpitHideMeshes.push(driver);

    // High-Mounted Kart Rear Racing Wing
    const wingPillarL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.14), trimMat);
    wingPillarL.position.set(-0.48, 1.16, 1.98);
    const wingPillarR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.14), trimMat);
    wingPillarR.position.set(0.48, 1.16, 1.98);
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.07, 0.34), bodyMat);
    wingBlade.position.set(0, 1.34, 2.02);
    bodyGroup.add(wingPillarL, wingPillarR, wingBlade);
    cockpitHideMeshes.push(wingPillarL, wingPillarR, wingBlade);
  }

  // Australian L-Plate + Left-Hand Side Seated 3D Trainer / Examiner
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

    // Seated Trainer / PDA Examiner on Front-Left Seat (x = -0.42)
    const passenger = new THREE.Group();
    const pTorso = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.42, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.7 })
    );
    pTorso.position.set(0, 0.22, 0);
    const pHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.6 })
    );
    pHead.position.set(0, 0.54, 0);
    const clipboard = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.02, 0.26),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc })
    );
    clipboard.position.set(0.06, 0.2, -0.2);
    clipboard.rotation.x = 0.35;
    passenger.add(pTorso, pHead, clipboard);
    passenger.position.set(-0.42, 0.72, -0.05);
    bodyGroup.add(passenger);
  }

  // 4 Realistic Wheels with 5-Spoke Alloy Rims, Brake Calipers & Steerable Front Pivots
  const wheels: THREE.Mesh[] = [];
  const frontWheelPivots: THREE.Group[] = [];
  const tireGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 24);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.27, 16);
  rimGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.28, 0.42, 0.045);

  const wheelPositions: Array<{ x: number; y: number; z: number; front: boolean }> = [
    { x: -w * 0.48, y: 0.36, z: -l * 0.31, front: true },
    { x: w * 0.48, y: 0.36, z: -l * 0.31, front: true },
    { x: -w * 0.48, y: 0.36, z: l * 0.31, front: false },
    { x: w * 0.48, y: 0.36, z: l * 0.31, front: false },
  ];
  for (const wp of wheelPositions) {
    const pivot = new THREE.Group();
    pivot.position.set(wp.x, wp.y, wp.z);
    const tire = new THREE.Mesh(tireGeo, trimMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    tire.add(rim);
    for (let si = 0; si < 3; si++) {
      const spoke = new THREE.Mesh(spokeGeo, chromeMat);
      spoke.rotation.x = (si * Math.PI) / 3;
      tire.add(spoke);
    }
    const caliper = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.14, 0.1),
      caliperMat
    );
    caliper.position.set(0, 0.08, -0.1);
    pivot.add(tire, caliper);
    group.add(pivot);
    wheels.push(tire);
    if (wp.front) frontWheelPivots.push(pivot);
  }

  // Contact shadow & subtle headlight ground glow for commercial-game polish
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 0.55, l + 0.65),
    new THREE.MeshBasicMaterial({
      color: 0x020617,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.012;
  group.add(shadowPlane);

  const headBeam = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 1.25, 4.5),
    new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.09,
      depthWrite: false,
    })
  );
  headBeam.rotation.x = -Math.PI / 2;
  headBeam.position.set(0, 0.02, -l / 2 - 2.3);
  group.add(headBeam);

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
    new THREE.CylinderGeometry(0.28, 0.3, 0.06, 8),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 })
  );
  base.position.y = 0.03;
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.68, 20),
    new THREE.MeshPhysicalMaterial({
      color: 0xf97316,
      roughness: 0.28,
      clearcoat: 0.6,
    })
  );
  cone.position.y = 0.38;
  cone.castShadow = true;
  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.135, 0.16, 20),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc })
  );
  stripe.position.y = 0.42;
  g.add(base, cone, stripe);
  return g;
}

function buildTree(variant: "green" | "sakura" | "jacaranda" = "green"): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.34, 3.2, 12),
    trunkMat
  );
  trunk.position.y = 1.6;
  trunk.castShadow = true;

  // Mario Kart Stylized Vibrant Lollipop Canopy
  const colorHex =
    variant === "sakura"
      ? 0xf472b6
      : variant === "jacaranda"
      ? 0xa855f7
      : 0x22c55e;
  const crownMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.45,
    clearcoat: 0.3,
  });
  for (const [cx, cy, cz, r] of [
    [0, 4.1, 0, 1.75],
    [1.0, 3.5, 0.55, 1.15],
    [-1.0, 3.5, -0.45, 1.15],
  ]) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), crownMat);
    c.position.set(cx, cy, cz);
    c.castShadow = true;
    g.add(c);
  }

  // Cute Mario Kart Spotted Toadstool Mushroom beside the tree
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.2, 0.36, 10),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7 })
  );
  stem.position.set(1.25, 0.18, 0.7);
  const mushCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.25, clearcoat: 0.8 })
  );
  mushCap.position.set(1.25, 0.32, 0.7);
  g.add(trunk, stem, mushCap);
  return g;
}

function buildStreetLamp(side: number): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.8,
    roughness: 0.24,
  });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 5.6, 12), poleMat);
  pole.position.y = 2.8;
  pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.09), poleMat);
  arm.position.set(-side * 0.8, 5.55, 0);
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.1, 0.26),
    poleMat
  );
  head.position.set(-side * 1.5, 5.5, 0);
  const bulb = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.05, 0.18),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  bulb.position.set(-side * 1.5, 5.44, 0);
  g.add(pole, arm, head, bulb);
  return g;
}

function build3DMotorcycle(tankColorHex: number): {
  group: THREE.Group;
  wheels: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.6,
    roughness: 0.35,
  });
  const tankMat = new THREE.MeshPhysicalMaterial({
    color: tankColorHex,
    metalness: 0.55,
    roughness: 0.18,
    clearcoat: 1.0,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.8 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });

  const wheels: THREE.Mesh[] = [];
  const wheelGeo = new THREE.TorusGeometry(0.28, 0.08, 10, 20);
  wheelGeo.rotateY(Math.PI / 2);
  for (const wz of [-0.68, 0.68]) {
    const wMesh = new THREE.Mesh(wheelGeo, tireMat);
    wMesh.position.set(0, 0.34, wz);
    wMesh.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 12), rimMat);
    hub.rotation.z = Math.PI / 2;
    wMesh.add(hub);
    group.add(wMesh);
    wheels.push(wMesh);
  }

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 1.15), frameMat);
  chassis.position.set(0, 0.56, 0);
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.55), tankMat);
  tank.position.set(0, 0.82, -0.18);
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 8), rimMat);
  fork.position.set(0, 0.68, -0.56);
  fork.rotation.x = 0.36;
  const bars = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.04, 0.05), frameMat);
  bars.position.set(0, 0.98, -0.44);
  const headlight = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
  );
  headlight.position.set(0, 0.86, -0.66);

  // Rider with Full-Face Helmet & Jacket
  const riderTorso = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.58, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
  );
  riderTorso.position.set(0, 1.12, 0.14);
  riderTorso.rotation.x = 0.28;
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 12),
    tankMat
  );
  helmet.position.set(0, 1.54, 0.02);

  group.add(chassis, tank, fork, bars, headlight, riderTorso, helmet);
  return { group, wheels };
}

function build3DBicycle(frameColorHex: number): {
  group: THREE.Group;
  wheels: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: frameColorHex,
    metalness: 0.7,
    roughness: 0.25,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  const wheels: THREE.Mesh[] = [];
  const wheelGeo = new THREE.TorusGeometry(0.32, 0.035, 8, 20);
  wheelGeo.rotateY(Math.PI / 2);
  for (const wz of [-0.55, 0.55]) {
    const wMesh = new THREE.Mesh(wheelGeo, tireMat);
    wMesh.position.set(0, 0.35, wz);
    wMesh.castShadow = true;
    group.add(wMesh);
    wheels.push(wMesh);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 8), frameMat);
  bar.rotation.x = Math.PI / 2;
  bar.position.set(0, 0.65, 0);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.03, 0.04), frameMat);
  handle.position.set(0, 0.92, -0.44);

  // Cyclist in High-Vis Australian Vest & Helmet
  const vest = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.56, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xa3e635, roughness: 0.7 })
  );
  vest.position.set(0, 1.08, 0.08);
  vest.rotation.x = 0.22;
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xfacc15 })
  );
  helmet.position.set(0, 1.48, -0.02);
  group.add(bar, handle, vest, helmet);
  return { group, wheels };
}

function build3DPedestrian(shirtColorHex: number): {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
} {
  // Super Mario Kart Chibi Toad / Villager Character
  const group = new THREE.Group();
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColorHex, roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.55 });
  const capMat = new THREE.MeshPhysicalMaterial({
    color: shirtColorHex,
    roughness: 0.3,
    clearcoat: 0.7,
  });

  const legGeo = new THREE.BoxGeometry(0.18, 0.52, 0.2);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.12, 0.26, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.12, 0.26, 0);
  rightLeg.castShadow = true;

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.52, 12), shirtMat);
  torso.position.set(0, 0.76, 0);
  torso.castShadow = true;

  // Oversized Chibi Head + Mushroom / Toad Cap!
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 14), skinMat);
  head.position.set(0, 1.24, 0);
  head.castShadow = true;

  const mushHat = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), capMat);
  mushHat.position.set(0, 1.48, 0);
  mushHat.scale.set(1.1, 0.78, 1.1);

  group.add(leftLeg, rightLeg, torso, head, mushHat);
  return { group, leftLeg, rightLeg };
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

  const [tutorialEnabled, setTutorialEnabled] = useState(true);
  const tutorialEnabledRef = useRef(true);
  const [activeTutorial, setActiveTutorial] = useState<TutorialPrompt | null>(null);
  const [tlState, setTlState] = useState<"green" | "amber" | "red">("green");
  const [sceneTheme, setSceneTheme] = useState<SceneTheme>("sunset");
  const [userPaused, setUserPaused] = useState(false);
  const userPausedRef = useRef(false);
  const [impactFlash, setImpactFlash] = useState(false);
  const [playerMapPos, setPlayerMapPos] = useState({ x: -1.8, z: 0, heading: 0 });

  const [gear, setGear] = useState<"D" | "R">("D");
  const gearRef = useRef<"D" | "R">("D");

  const [muted, setMuted] = useState(false);
  const [headCamEnabled, setHeadCamEnabled] = useState(false);
  const [headZone, setHeadZone] = useState<HeadLookZone>("center");
  const [activeIndicator, setActiveIndicator] = useState<"none" | "left" | "right">("none");

  const [parkingSensor, setParkingSensor] = useState<{
    distToCenterM: number;
    angleDeg: number;
    insideBay: boolean;
    holdSec: number;
    nearestObstacleM: number;
  } | null>(null);

  const keysRef = useRef({ gas: false, brake: false, left: false, right: false });
  const shellRef = useRef<HTMLDivElement>(null);
  const [immersive, setImmersive] = useState(false);
  const [pressedControls, setPressedControls] = useState<Set<string>>(new Set());
  const touchPointers = useRef(new Map<number, "gas" | "brake" | "left" | "right">());
  const releaseControls = useCallback(() => {
    keysRef.current = { gas: false, brake: false, left: false, right: false };
    touchPointers.current.clear();
    setPressedControls(new Set());
  }, []);

  const toggleImmersive = async () => {
    releaseControls();
    if (immersive) {
      setImmersive(false);
      if (document.fullscreenElement === shellRef.current) await document.exitFullscreen().catch(() => {});
    } else {
      // iPhone Safari/WKWebView may not support element fullscreen: the fixed
      // immersive layout remains usable even when the browser rejects it.
      setImmersive(true);
      await shellRef.current?.requestFullscreen?.().catch(() => {});
      const orientation = screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> };
      await orientation?.lock?.("landscape").catch(() => {});
    }
  };

  useEffect(() => {
    const blur = () => releaseControls();
    const visibility = () => { if (document.hidden) releaseControls(); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setImmersive(false); releaseControls(); } };
    const fullscreen = () => { if (!document.fullscreenElement) { setImmersive(false); releaseControls(); } };
    window.addEventListener("blur", blur);
    window.addEventListener("keydown", escape);
    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("fullscreenchange", fullscreen);
    return () => {
      window.removeEventListener("blur", blur);
      window.removeEventListener("keydown", escape);
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("fullscreenchange", fullscreen);
    };
  }, [releaseControls]);

  useEffect(() => {
    if (!immersive) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.classList.add("driving-game-active");
    const gameBridge = (window as Window & { webkit?: { messageHandlers?: { gameMode?: { postMessage: (body: { active: boolean }) => void } } } }).webkit?.messageHandlers?.gameMode;
    gameBridge?.postMessage({ active: true });
    return () => {
      document.body.style.overflow = previous;
      document.body.classList.remove("driving-game-active");
      screen.orientation?.unlock?.();
      gameBridge?.postMessage({ active: false });
    };
  }, [immersive]);

  const startDrive = () => {
    if (!muted) speakTrainer("Ready. Drive in the left lane and follow my instructions.");
    if (!immersive) void toggleImmersive();
    resetWorld(true);
  };

  useEffect(() => {
    if (userPaused || activeTutorial || runState !== "running") releaseControls();
  }, [userPaused, activeTutorial, runState, releaseControls]);

  const scenarioMeta =
    SIM_SCENARIOS.find((s) => s.id === scenarioId) ?? SIM_SCENARIOS[0];

  const [snapshot, setSnapshot] = useState<PdaSnapshot>(() =>
    assessorRef.current.getSnapshot()
  );
  const [telemetry, setTelemetry] = useState<LiveTelemetry>({
    speedKmh: 0,
    speedLimitKmh: isParkingScenario
      ? 15
      : scenarioId === "highway-merge"
      ? 80
      : scenarioId === "school-merge" || scenarioId === "coastal-hills" || scenarioId === "express-mock"
      ? 60
      : scenarioId === "hospital-zone"
      ? 40
      : 50,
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
    lastMirrorSec: -10,
    lastLeftCheckSec: -10,
    lastRightCheckSec: -10,
    lastHeadCheckSec: -10,
    shakeTimer: 0,
    shakeIntensity: 0,
    tutorialPaused: false,
    shownTutorials: {} as Record<string, boolean>,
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

      const isSchoolStart = scenarioId === "school-merge" || scenarioId === "express-mock";
      const startX = isParkingScenario ? -2.2 : isSchoolStart ? -12 : -1.8;
      const startZ = isSchoolStart ? -82.8 : 0;
      const startHeading = isSchoolStart ? Math.PI / 2 : 0;
      simRef.current = {
        x: startX,
        z: startZ,
        heading: startHeading,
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
        lastMirrorSec: -10,
        lastLeftCheckSec: -10,
        lastRightCheckSec: -10,
        lastHeadCheckSec: -10,
        shakeTimer: 0,
        shakeIntensity: 0,
        tutorialPaused: false,
        shownTutorials: {},
        activeAlert: null,
        alertTimer: 0,
        crossCarX: 16,
        cyclistZ: -250,
        pedX: 4.2,
      };

      gearRef.current = "D";
      setGear("D");
      setActiveIndicator("none");
      setActiveTutorial(null);
      userPausedRef.current = false;
      setUserPaused(false);
      setParkingSensor(null);
      setSnapshot(assessorRef.current.getSnapshot());
      setTelemetry({
        speedKmh: 0,
        speedLimitKmh: isParkingScenario
          ? 15
          : scenarioId === "highway-merge"
          ? 80
          : scenarioId === "school-merge" || scenarioId === "coastal-hills" || scenarioId === "express-mock"
          ? 60
          : scenarioId === "hospital-zone"
          ? 40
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
    if (muted || userPaused || activeTutorial || runState !== "running") {
      soundRef.current.stopEngine();
    } else {
      soundRef.current.startEngine();
    }
  }, [muted, userPaused, activeTutorial, runState]);

  useEffect(() => {
    if (muted || userPaused || activeTutorial || runState !== "running") {
      stopTrainerVoice();
      return;
    }
    const timer = window.setTimeout(() => speakTrainer(telemetry.statusHint), 700);
    return () => { window.clearTimeout(timer); stopTrainerVoice(); };
  }, [telemetry.statusHint, muted, userPaused, activeTutorial, runState]);

  const toggleSound = () => {
    const next = !muted;
    soundRef.current.setMuted(next);
    if (!next) {
      soundRef.current.startEngine();
      speakTrainer(telemetry.statusHint);
    } else stopTrainerVoice();
    setMuted(next);
  };

  useEffect(() => {
    cameraModeRef.current = cameraMode;
  }, [cameraMode]);

  useEffect(() => {
    gameLevelRef.current = gameLevel;
  }, [gameLevel]);

  useEffect(() => {
    tutorialEnabledRef.current = tutorialEnabled;
  }, [tutorialEnabled]);

  useEffect(() => {
    userPausedRef.current = userPaused;
  }, [userPaused]);

  const toggleGear = useCallback(() => {
    const next = gearRef.current === "D" ? "R" : "D";
    gearRef.current = next;
    setGear(next);
    soundRef.current.playIndicatorTick(true);
  }, []);

  const stopGame = useCallback(() => {
    resetWorld(false);
  }, [resetWorld]);

  const resumeTutorial = useCallback(() => {
    simRef.current.tutorialPaused = false;
    setActiveTutorial(null);
    keysRef.current = { gas: false, brake: false, left: false, right: false };
  }, []);

  const toggleIndicator = useCallback((side: "left" | "right") => {
    const s = simRef.current;
    const next = s.indicator === side ? "none" : side;
    s.indicator = next;
    s.indicatorTimer = 0;
    s.indicatorBlink = next !== "none";
    setActiveIndicator(next);
    if (next !== "none") {
      soundRef.current.startEngine();
      soundRef.current.playIndicatorTick(true);
    }
  }, []);

  const triggerHeadZoneCheck = useCallback(
    (zone: HeadLookZone, source: "cam" | "key") => {
      if (runStateRef.current !== "running") return;
      const s = simRef.current;
      const assessor = assessorRef.current;
      if (zone === "rear-mirror") {
        s.lastMirrorSec = s.elapsedSec;
        assessor.recordGoodObservation(
          "Look Behind",
          `${source === "cam" ? "Head movement" : "Key"}: Checked Rear-View Mirror.`,
          s.elapsedSec,
          "mirror_check",
          3
        );
      } else if (zone === "blind-spot-left") {
        s.lastLeftCheckSec = s.elapsedSec;
        s.lastHeadCheckSec = s.elapsedSec;
        assessor.recordGoodObservation(
          "Look Behind",
          `${source === "cam" ? "Head movement" : "Key"}: Checked Left Mirror / Blind Spot.`,
          s.elapsedSec,
          "left_check",
          3
        );
      } else if (zone === "blind-spot-right") {
        s.lastRightCheckSec = s.elapsedSec;
        s.lastHeadCheckSec = s.elapsedSec;
        assessor.recordGoodObservation(
          "Look Behind",
          `${source === "cam" ? "Head movement" : "Key"}: Checked Right Blind Spot.`,
          s.elapsedSec,
          "right_check",
          3
        );
      }
      soundRef.current.playMirrorCheck();
    },
    []
  );

  const handleHeadPoseUpdate = useCallback((pose: HeadPoseReading) => {
    setHeadZone((prev) => (prev === pose.zone ? prev : pose.zone));
  }, []);

  const handleHeadZoneTriggered = useCallback(
    (zone: HeadLookZone) => {
      triggerHeadZoneCheck(zone, "cam");
    },
    [triggerHeadZoneCheck]
  );

  // Keyboard shortcuts (Combined with Head Movement!)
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
        (e.code === "Enter" || e.code === "Space") &&
        simRef.current.tutorialPaused
      ) {
        e.preventDefault();
        resumeTutorial();
        return;
      }
      if (
        runStateRef.current === "ready" &&
        (e.code === "KeyW" ||
          e.code === "ArrowUp" ||
          e.code === "KeyS" ||
          e.code === "ArrowDown")
      ) {
        if (!immersive) void toggleImmersive();
        runStateRef.current = "running";
        setRunState("running");
        soundRef.current.startEngine();
      }
      if (e.code === "KeyW" || e.code === "ArrowUp") keysRef.current.gas = true;
      if (e.code === "KeyS" || e.code === "ArrowDown") keysRef.current.brake = true;
      if (e.code === "KeyA" || e.code === "ArrowLeft") keysRef.current.left = true;
      if (e.code === "KeyD" || e.code === "ArrowRight") keysRef.current.right = true;
      if (e.code === "KeyQ" && !e.repeat) toggleIndicator("left");
      if (e.code === "KeyE" && !e.repeat) toggleIndicator("right");
      if (e.code === "KeyM" && !e.repeat) triggerHeadZoneCheck("rear-mirror", "key");
      if ((e.code === "KeyH" || e.code === "Space") && !e.repeat)
        triggerHeadZoneCheck("blind-spot-right", "key");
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
  }, [toggleGear, toggleIndicator, triggerHeadZoneCheck, resumeTutorial]);

  // Three.js WebGL 3D World Setup & 60 FPS Loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const bgHex =
      sceneTheme === "night"
        ? 0x020617
        : sceneTheme === "rain"
        ? 0x64748b
        : sceneTheme === "day"
        ? 0x7dd3fc
        : 0x7dd3fc;
    const fogHex =
      sceneTheme === "night"
        ? 0x0f172a
        : sceneTheme === "rain"
        ? 0x94a3b8
        : 0xbae6fd;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(fogHex, sceneTheme === "rain" ? 0.011 : 0.0055);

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
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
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
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    // Dynamic Sky Dome & Drifting Clouds per SceneTheme
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(240, 24, 16),
      new THREE.MeshBasicMaterial({
        map: createSkyDomeTexture(sceneTheme),
        side: THREE.BackSide,
        depthWrite: false,
      })
    );
    scene.add(skyDome);

    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(14, 24),
      new THREE.MeshBasicMaterial({
        color: sceneTheme === "night" ? 0xe2e8f0 : 0xfef08a,
        fog: false,
      })
    );
    sunDisc.position.set(85, 95, -160);
    sunDisc.lookAt(0, 0, 0);
    if (sceneTheme !== "rain") scene.add(sunDisc);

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

    // Dynamic Lighting per Scene Theme
    const hemiLight = new THREE.HemisphereLight(
      sceneTheme === "night" ? 0x334155 : 0xe0f2fe,
      sceneTheme === "night" ? 0x0f172a : 0x15803d,
      sceneTheme === "night" ? 0.5 : sceneTheme === "rain" ? 0.72 : 0.95
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(
      sceneTheme === "night" ? 0x93c5fd : 0xfff7ed,
      sceneTheme === "night" ? 0.45 : sceneTheme === "rain" ? 0.85 : 1.55
    );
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

    // Build 3D Road Ribbon (Main N-S Ave for Road Practical, or Parking Lot)
    const routeLength = isParkingScenario ? 85 : 112;
    const asphaltTex = createAsphaltTexture();
    asphaltTex.repeat.set(2, 24);
    const roadMat = new THREE.MeshStandardMaterial({
      map: asphaltTex,
      roughness: sceneTheme === "rain" ? 0.14 : sceneTheme === "night" ? 0.3 : 0.44,
      metalness: sceneTheme === "rain" ? 0.38 : 0.16,
    });
    const crossRoadMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: sceneTheme === "rain" ? 0.14 : sceneTheme === "night" ? 0.3 : 0.44,
      metalness: sceneTheme === "rain" ? 0.38 : 0.16,
    });
    const sidewalkMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.9,
    });
    const whiteLineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const kerbGreyMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 });
    const kerbLightMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
    const bldgTex1 = createBuildingTexture("#334155");
    const bldgTex2 = createBuildingTexture("#475569");

    const roadHalfW = isParkingScenario ? 7.2 : 4.2;
    const segStep = 4;

    // One seamless continuous asphalt surface for Main N-S Ave (zero 4m seam lines!)
    const mainLen = routeLength + 16;
    const mainRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(roadHalfW * 2, mainLen),
      roadMat
    );
    mainRoad.rotation.x = -Math.PI / 2;
    mainRoad.position.set(0, 0.0, 16 - mainLen / 2);
    mainRoad.receiveShadow = true;
    scene.add(mainRoad);

    for (let dist = -16; dist < routeLength; dist += segStep) {
      const z1 = -dist;
      const z2 = -(dist + segStep);
      const x1 = roadCenterXAtZ(z1, isParkingScenario);
      const x2 = roadCenterXAtZ(z2, isParkingScenario);
      const midX = (x1 + x2) / 2;
      const midZ = (z1 + z2) / 2;
      const yaw = Math.atan2(x2 - x1, z1 - z2);
      const segLen = Math.hypot(x2 - x1, segStep) + 0.02;

      // Skip kerbs, sidewalks & center lines across the Victoria Ave crossroads (dist 76..94)
      const inCrossJunction = !isParkingScenario && dist >= 76 && dist <= 94;
      const alt = Math.floor(dist / segStep) % 2 === 0;
      if (!inCrossJunction) {
        for (const side of [-1, 1]) {
          const kerb = new THREE.Mesh(
            new THREE.BoxGeometry(0.45, 0.14, segLen),
            alt ? kerbGreyMat : kerbLightMat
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
      }

      // Australian White Centre Dividing Line & Solid White Edge Lines
      if (!isParkingScenario && !inCrossJunction) {
        if (alt) {
          const centerDash = new THREE.Mesh(
            new THREE.PlaneGeometry(0.16, segStep * 0.6),
            whiteLineMat
          );
          centerDash.rotation.x = -Math.PI / 2;
          centerDash.rotation.z = -yaw;
          centerDash.position.set(midX, 0.015, midZ);
          scene.add(centerDash);
        }
        for (const edgeX of [-roadHalfW + 0.25, roadHalfW - 0.25]) {
          const edgeLine = new THREE.Mesh(
            new THREE.PlaneGeometry(0.12, segLen),
            whiteLineMat
          );
          edgeLine.rotation.x = -Math.PI / 2;
          edgeLine.rotation.z = -yaw;
          edgeLine.position.set(midX + edgeX, 0.015, midZ);
          scene.add(edgeLine);
        }
      }

      // Australian Eucalyptus & Jacaranda Street Trees + Streetlamps (avoid crossroads corridor)
      const nearCrossroads = !isParkingScenario && dist >= 72 && dist <= 98;
      if (dist >= 0 && dist % 16 === 0 && !nearCrossroads) {
        for (const side of [-1, 1]) {
          const variant =
            (dist + (side > 0 ? 16 : 0)) % 32 === 0
              ? "jacaranda"
              : "green";
          const tree = buildTree(variant);
          tree.position.set(
            midX + side * (roadHalfW + 5.2 + ((dist * 7) % 3)),
            0,
            midZ
          );
          scene.add(tree);
        }
      }
      if (dist >= 0 && dist % 24 === 0 && !nearCrossroads) {
        const side = (dist / 24) % 2 === 0 ? -1 : 1;
        const lamp = buildStreetLamp(side);
        lamp.position.set(midX + side * (roadHalfW + 1.8), 0, midZ);
        scene.add(lamp);
      }
      if (!isParkingScenario && dist > 10 && dist % 32 === 0 && !nearCrossroads) {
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
    let cyclistActor: ReturnType<typeof build3DBicycle> | null = null;
    let streetBikeActor: ReturnType<typeof build3DBicycle> | null = null;
    let pedActor: ReturnType<typeof build3DPedestrian> | null = null;
    let tlRedMat: THREE.MeshBasicMaterial | null = null;
    let tlAmberMat: THREE.MeshBasicMaterial | null = null;
    let tlGreenMat: THREE.MeshBasicMaterial | null = null;
    let interCrossCar: ReturnType<typeof build3DCar> | null = null;
    let rbCar: ReturnType<typeof build3DCar> | null = null;
    const motorcycles: Array<{
      actor: ReturnType<typeof build3DMotorcycle>;
      axis: "z" | "x";
      pos: number;
      fixedCoord: number;
      speed: number;
      min: number;
      max: number;
      toppledTimer: number;
    }> = [];
    const sidewalkPeds: Array<{
      actor: ReturnType<typeof build3DPedestrian>;
      axis: "z" | "x";
      basePos: number;
      fixedCoord: number;
      range: number;
      speed: number;
      phase: number;
      knockedTimer: number;
    }> = [];
    let cyclistToppledTimer = 0;
    let streetBikeToppledTimer = 0;
    let zebraPedKnockedTimer = 0;

    // GTA-Style 3D Collision Sparks Pool
    const sparkPool: Array<{
      mesh: THREE.Mesh;
      vx: number;
      vy: number;
      vz: number;
      life: number;
    }> = [];
    const sparkGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    for (let si = 0; si < 20; si++) {
      const sm = new THREE.Mesh(sparkGeo, sparkMat);
      sm.visible = false;
      scene.add(sm);
      sparkPool.push({ mesh: sm, vx: 0, vy: 0, vz: 0, life: 0 });
    }
    const triggerGtaImpact = (ix: number, iz: number) => {
      simRef.current.shakeTimer = 0.55;
      simRef.current.shakeIntensity = 0.45;
      setImpactFlash(true);
      window.setTimeout(() => setImpactFlash(false), 220);
      for (const sp of sparkPool) {
        sp.mesh.visible = true;
        sp.mesh.position.set(ix, 0.6, iz);
        sp.vx = (Math.random() - 0.5) * 11;
        sp.vy = 3 + Math.random() * 6;
        sp.vz = (Math.random() - 0.5) * 11;
        sp.life = 0.55 + Math.random() * 0.25;
      }
    };

    const stopZ = -45;
    const intersectionZ = -85;
    const examAveX = -38;
    const rbZ = -135;
    const vanZ = -175;
    const zebraZ = -200;
    const finishZ = -220;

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

      // 4-Way Crossroads Intersection (十字路口) + 3D Traffic Light (紅綠燈) + Zebra Crossings (斑馬線)
      const ix = 0;
      const crossRoad = new THREE.Mesh(
        new THREE.PlaneGeometry(120, 10.6),
        crossRoadMat
      );
      crossRoad.rotation.x = -Math.PI / 2;
      crossRoad.position.set(-28, 0.002, intersectionZ);
      crossRoad.receiveShadow = true;
      scene.add(crossRoad);

      for (let dx = -84; dx <= 28; dx += 6) {
        if (Math.abs(dx) < 5 || Math.abs(dx - examAveX) < 5) continue;
        const cDash = new THREE.Mesh(
          new THREE.PlaneGeometry(3.2, 0.16),
          whiteLineMat
        );
        cDash.rotation.x = -Math.PI / 2;
        cDash.position.set(dx, 0.016, intersectionZ);
        scene.add(cDash);
      }

      // Australian Blue & White Street Name Signposts (GEORGE ST / VICTORIA AVE)
      const stSign1 = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.42, 0.08),
        new THREE.MeshBasicMaterial({
          map: createTextSignTexture("#1D4ED8", "#FFFFFF", "#FFFFFF", "GEORGE ST"),
        })
      );
      stSign1.position.set(-5.2, 3.2, intersectionZ + 5.4);
      const stSign2 = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.42, 0.08),
        new THREE.MeshBasicMaterial({
          map: createTextSignTexture("#1D4ED8", "#FFFFFF", "#FFFFFF", "VICTORIA AVE"),
        })
      );
      stSign2.position.set(-5.2, 2.7, intersectionZ + 5.4);
      stSign2.rotation.y = Math.PI / 2;
      scene.add(stSign1, stSign2);

      // TURN LEFT Sign & Guide Arrow before 4-Way Crossroads
      const leftSign = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.9, 0.1),
        new THREE.MeshBasicMaterial({
          map: createTextSignTexture("#FACC15", "#0F172A", "#0F172A", "↰ LEFT", "轉左"),
        })
      );
      leftSign.position.set(-4.8, 2.5, intersectionZ + 11);
      scene.add(leftSign);

      // U-Turn Bay (U TURN 調頭區) at x = -76, z = -85
      const uTurnPad = new THREE.Mesh(
        new THREE.CircleGeometry(11.2, 32),
        crossRoadMat
      );
      uTurnPad.rotation.x = -Math.PI / 2;
      uTurnPad.position.set(-76, 0.001, intersectionZ);
      uTurnPad.receiveShadow = true;
      scene.add(uTurnPad);

      const uTurnSign = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 1.0, 0.1),
        new THREE.MeshBasicMaterial({
          map: createTextSignTexture("#FFFFFF", "#0F172A", "#0F172A", "U-TURN", "PERMITTED"),
        })
      );
      uTurnSign.position.set(-85, 2.5, intersectionZ);
      uTurnSign.rotation.y = Math.PI / 2;
      scene.add(uTurnSign);

      // Authentic Australian 40 km/h School Zone Sign + Road Stencil
      const schBoard = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 1.4, 0.1),
        new THREE.MeshBasicMaterial({
          map: createTextSignTexture("#FFFFFF", "#DC2626", "#0F172A", "40", "SCHOOL ZONE"),
        })
      );
      schBoard.position.set(-24, 2.6, intersectionZ + 4.8);
      schBoard.rotation.y = Math.PI / 2;
      scene.add(schBoard);

      const schRoadMark = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 2.4),
        new THREE.MeshBasicMaterial({
          map: createTextSignTexture("#1E293B", "#FACC15", "#FFFFFF", "40"),
        })
      );
      schRoadMark.rotation.x = -Math.PI / 2;
      schRoadMark.rotation.z = Math.PI / 2;
      schRoadMark.position.set(-28, 0.016, intersectionZ + 2.2);
      scene.add(schRoadMark);

      // Northbound Exam Avenue (x = -38, z = -80 .. -232) — Turn RIGHT (轉右) from Eastbound!
      const examAve = new THREE.Mesh(
        new THREE.PlaneGeometry(8.8, 152),
        crossRoadMat
      );
      examAve.rotation.x = -Math.PI / 2;
      examAve.position.set(examAveX, 0.003, -156);
      examAve.receiveShadow = true;
      scene.add(examAve);

      for (let ez = -92; ez >= -226; ez -= 6) {
        if (Math.abs(ez - rbZ) < 14) continue;
        const eDash = new THREE.Mesh(
          new THREE.PlaneGeometry(0.16, 3.0),
          whiteLineMat
        );
        eDash.rotation.x = -Math.PI / 2;
        eDash.position.set(examAveX, 0.015, ez);
        scene.add(eDash);
      }

      const rightSign = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.9, 0.1),
        new THREE.MeshBasicMaterial({
          map: createTextSignTexture("#FACC15", "#0F172A", "#0F172A", "↱ RIGHT", "轉右"),
        })
      );
      rightSign.position.set(examAveX + 5.2, 2.5, intersectionZ - 5.2);
      rightSign.rotation.y = -Math.PI / 2;
      scene.add(rightSign);

      // Australian Clockwise Roundabout (澳洲實環 / 迴旋處) at (x = -38, z = -135)
      const rbAsphalt = new THREE.Mesh(
        new THREE.RingGeometry(4.8, 13.2, 36),
        crossRoadMat
      );
      rbAsphalt.rotation.x = -Math.PI / 2;
      rbAsphalt.position.set(examAveX, 0.006, rbZ);
      rbAsphalt.receiveShadow = true;
      scene.add(rbAsphalt);

      const rbIsland = new THREE.Mesh(
        new THREE.CylinderGeometry(4.8, 5.1, 0.36, 32),
        new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 })
      );
      rbIsland.position.set(examAveX, 0.18, rbZ);
      rbIsland.receiveShadow = true;
      scene.add(rbIsland);

      const rbSign = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 1.0, 0.1),
        new THREE.MeshBasicMaterial({
          map: createTextSignTexture("#FACC15", "#0F172A", "#0F172A", "ROUNDABOUT", "KEEP LEFT"),
        })
      );
      rbSign.position.set(examAveX - 4.8, 2.4, rbZ + 14.5);
      scene.add(rbSign);

      // Circulating Clockwise AI Car inside Australian Roundabout
      rbCar = build3DCar(0x38bdf8);
      scene.add(rbCar.group);

      // Approach & Exit Zebra Crossings (斑馬線) + Stop Line at Crossroads
      const interStopBar = new THREE.Mesh(
        new THREE.PlaneGeometry(4.2, 0.42),
        whiteLineMat
      );
      interStopBar.rotation.x = -Math.PI / 2;
      interStopBar.position.set(ix - 1.8, 0.02, intersectionZ + 6.8);
      scene.add(interStopBar);

      for (const zOff of [5.2, -5.2]) {
        for (let lx = -3.4; lx <= 3.4; lx += 0.9) {
          const zStripe = new THREE.Mesh(
            new THREE.PlaneGeometry(0.45, 2.2),
            whiteLineMat
          );
          zStripe.rotation.x = -Math.PI / 2;
          zStripe.position.set(ix + lx, 0.02, intersectionZ + zOff);
          scene.add(zStripe);
        }
      }

      // 3D Australian Traffic Light Gantry + Eye-Level Roadside Posts (紅綠燈)
      const tlPoleMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.7,
        roughness: 0.3,
      });
      tlRedMat = new THREE.MeshBasicMaterial({ color: 0x450a0a });
      tlAmberMat = new THREE.MeshBasicMaterial({ color: 0x451a03 });
      tlGreenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });

      const addTrafficLightHead = (tx: number, ty: number, tz: number) => {
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.95, 0.55), tlPoleMat);
        box.position.set(tx, ty, tz);
        const rL = new THREE.Mesh(new THREE.CircleGeometry(0.25, 16), tlRedMat!);
        rL.position.set(tx, ty + 0.58, tz + 0.29);
        const aL = new THREE.Mesh(new THREE.CircleGeometry(0.25, 16), tlAmberMat!);
        aL.position.set(tx, ty, tz + 0.29);
        const gL = new THREE.Mesh(new THREE.CircleGeometry(0.25, 16), tlGreenMat!);
        gL.position.set(tx, ty - 0.58, tz + 0.29);
        scene.add(box, rL, aL, gL);
      };

      // Overhead Gantry
      const tlPole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.14, 5.2, 10),
        tlPoleMat
      );
      tlPole.position.set(ix - 4.7, 2.6, intersectionZ + 5.8);
      const tlArm = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.16, 0.16),
        tlPoleMat
      );
      tlArm.position.set(ix - 3.1, 5.1, intersectionZ + 5.8);
      scene.add(tlPole, tlArm);
      addTrafficLightHead(ix - 1.8, 4.7, intersectionZ + 5.8);

      // Far-Left & Near-Left Eye-Level Australian Traffic Light Posts (always visible in Cockpit!)
      for (const pz of [intersectionZ - 5.8, intersectionZ + 6.4]) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.11, 2.6, 10),
          tlPoleMat
        );
        post.position.set(ix - 4.7, 1.3, pz);
        scene.add(post);
        addTrafficLightHead(ix - 4.7, 2.45, pz);
      }

      interCrossCar = build3DCar(0x14b8a6);
      interCrossCar.group.rotation.y = -Math.PI / 2;
      interCrossCar.group.position.set(ix - 16, 0, intersectionZ - 1.8);
      scene.add(interCrossCar.group);

      // Parked Hazard Van + Cyclist on Northbound Exam Avenue (x = -38)
      const vx = examAveX - 2.1;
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

      // Realistic Cyclist in left merge lane on Exam Ave + Street Bicycle on George St
      cyclistActor = build3DBicycle(0x06b6d4);
      cyclistActor.group.position.set(examAveX - 0.4, 0, vanZ + 12);
      scene.add(cyclistActor.group);

      streetBikeActor = build3DBicycle(0x10b981);
      streetBikeActor.group.position.set(-3.2, 0, -18);
      scene.add(streetBikeActor.group);

      // Active 3D Motorcycles on Australian Streets
      const moto1 = build3DMotorcycle(0xef4444);
      scene.add(moto1.group);
      motorcycles.push({
        actor: moto1,
        axis: "z",
        pos: -26,
        fixedCoord: -1.1,
        speed: 9.5,
        min: -75,
        max: -8,
        toppledTimer: 0,
      });

      const moto2 = build3DMotorcycle(0x3b82f6);
      moto2.group.rotation.y = Math.PI / 2;
      scene.add(moto2.group);
      motorcycles.push({
        actor: moto2,
        axis: "x",
        pos: -18,
        fixedCoord: intersectionZ + 2.2,
        speed: 8.8,
        min: -72,
        max: 18,
        toppledTimer: 0,
      });

      // Walking Pedestrians on Australian Sidewalks (George St, Victoria Ave & Exam Ave)
      const pedSpecs: Array<{
        color: number;
        axis: "z" | "x";
        basePos: number;
        fixedCoord: number;
        range: number;
        speed: number;
        phase: number;
      }> = [
        { color: 0xf97316, axis: "z", basePos: -25, fixedCoord: -5.6, range: 14, speed: 0.7, phase: 0 },
        { color: 0x38bdf8, axis: "z", basePos: -58, fixedCoord: 5.6, range: 14, speed: 0.65, phase: 2.1 },
        { color: 0xa855f7, axis: "x", basePos: -28, fixedCoord: intersectionZ + 6.4, range: 18, speed: 0.55, phase: 1.2 },
        { color: 0x10b981, axis: "x", basePos: -54, fixedCoord: intersectionZ - 6.4, range: 16, speed: 0.6, phase: 3.4 },
        { color: 0xf43f5e, axis: "z", basePos: -165, fixedCoord: examAveX - 5.6, range: 15, speed: 0.7, phase: 0.8 },
        { color: 0xeab308, axis: "z", basePos: -195, fixedCoord: examAveX + 5.6, range: 14, speed: 0.65, phase: 2.6 },
      ];
      for (const ps of pedSpecs) {
        const pa = build3DPedestrian(ps.color);
        scene.add(pa.group);
        sidewalkPeds.push({ actor: pa, ...ps, knockedTimer: 0 });
      }

      // Zebra Crossing Stripes + Walking 3D Pedestrian on Exam Ave
      for (let lx = -3.4; lx <= 3.4; lx += 0.9) {
        const stripe = new THREE.Mesh(
          new THREE.PlaneGeometry(0.45, 3.0),
          whiteLineMat
        );
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(examAveX + lx, 0.02, zebraZ);
        scene.add(stripe);
      }
      pedActor = build3DPedestrian(0xf97316);
      pedActor.group.position.set(examAveX + 4.2, 0, zebraZ);
      scene.add(pedActor.group);

      // Continuous Sidewalks, Kerbs & Australian Trees along Victoria Ave (z = -85)
      for (let vx = -64; vx <= 28; vx += 4) {
        const atGeorge = Math.abs(vx) < 6;
        const atExam = Math.abs(vx - examAveX) < 6;
        if (atGeorge) continue;
        for (const zSide of [-1, 1]) {
          if (atExam && zSide === -1) continue; // Keep North opening to Exam Ave clear
          const kz = intersectionZ + zSide * 5.4;
          const vKerb = new THREE.Mesh(new THREE.BoxGeometry(4.05, 0.14, 0.42), kerbGreyMat);
          vKerb.position.set(vx, 0.07, kz);
          const vSw = new THREE.Mesh(new THREE.BoxGeometry(4.05, 0.08, 2.2), sidewalkMat);
          vSw.position.set(vx, 0.04, kz + zSide * 1.3);
          scene.add(vKerb, vSw);
        }
        if (vx % 20 === 0 && !atExam) {
          const t = buildTree(vx % 40 === 0 ? "jacaranda" : "green");
          t.position.set(vx, 0, intersectionZ + 9.2);
          scene.add(t);
        }
      }

      // Continuous Sidewalks, Kerbs & Australian Trees along Exam Ave (x = -38)
      for (let ez = -92; ez >= -228; ez -= 4) {
        if (Math.abs(ez - rbZ) < 13.5) continue; // Keep Roundabout junction seamless
        for (const xSide of [-1, 1]) {
          const kx = examAveX + xSide * 4.5;
          const eKerb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 4.05), kerbGreyMat);
          eKerb.position.set(kx, 0.07, ez);
          const eSw = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 4.05), sidewalkMat);
          eSw.position.set(kx + xSide * 1.3, 0.04, ez);
          scene.add(eKerb, eSw);
        }
        if (Math.abs(ez) % 20 === 0) {
          const t = buildTree(Math.abs(ez) % 40 === 0 ? "jacaranda" : "green");
          t.position.set(examAveX - 8.8, 0, ez);
          scene.add(t);
        }
      }

      // Glowing 3D Route Guidance Arrows ("The Route to Go") tailored per Scenario Route!
      const routeMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.72,
      });
      const addRouteChevron = (rx: number, rz: number, rotY: number) => {
        const chev = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.3, 3), routeMat);
        chev.rotation.x = -Math.PI / 2;
        chev.rotation.z = rotY;
        chev.position.set(rx, 0.03, rz);
        scene.add(chev);
      };

      const archMat = new THREE.MeshStandardMaterial({ color: 0x16a34a });
      const addFinishArch = (fx: number, fz: number, rotY = 0) => {
        const g = new THREE.Group();
        const pL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5, 0.4), archMat);
        pL.position.set(-4.4, 2.5, 0);
        const pR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5, 0.4), archMat);
        pR.position.set(4.4, 2.5, 0);
        const banner = new THREE.Mesh(
          new THREE.BoxGeometry(9.2, 1.1, 0.35),
          new THREE.MeshBasicMaterial({
            map: createTextSignTexture("#16A34A", "#FFFFFF", "#FFFFFF", "FINISH GATE"),
          })
        );
        banner.position.set(0, 4.8, 0);
        g.add(pL, pR, banner);
        g.position.set(fx, 0, fz);
        g.rotation.y = rotY;
        scene.add(g);
      };

      if (scenarioId === "suburban-stop") {
        // Route 2: George St -> STOP -> Traffic Light Right Turn (E) -> Eastbound Finish (x=+22, z=-85)
        for (let rz = -14; rz >= -78; rz -= 12) addRouteChevron(-1.8, rz, 0);
        for (let rx = 8; rx <= 20; rx += 8) addRouteChevron(rx, intersectionZ - 2.2, -Math.PI / 2);
        addFinishArch(22, intersectionZ, Math.PI / 2);
      } else if (scenarioId === "roundabout" || scenarioId === "coastal-hills") {
        // Route 3 / 9: George St -> Left at Victoria Ave -> Right onto Exam Ave -> Clockwise Roundabout -> Finish (z=-162)
        for (let rz = -14; rz >= -78; rz -= 12) addRouteChevron(-1.8, rz, 0);
        for (let rx = -10; rx >= -34; rx -= 10) addRouteChevron(rx, intersectionZ + 2.2, Math.PI / 2);
        for (let rz = -96; rz >= -120; rz -= 10) addRouteChevron(examAveX - 1.8, rz, 0);
        addRouteChevron(examAveX - 1.8, -155, 0);
        addFinishArch(examAveX, -162, 0);
      } else if (scenarioId === "school-merge" || scenarioId === "express-mock") {
        // Route 4: Victoria Ave 40 km/h School Zone -> U-Turn -> Exam Ave -> Van Merge + Zebra -> Finish (z=-220)
        for (let rx = -18; rx >= -66; rx -= 12) addRouteChevron(rx, intersectionZ + 2.2, Math.PI / 2);
        addRouteChevron(-75, intersectionZ - 2.2, -Math.PI / 2);
        for (let rx = -64; rx <= -44; rx += 10) addRouteChevron(rx, intersectionZ - 2.2, -Math.PI / 2);
        for (let rz = -96; rz >= -120; rz -= 10) addRouteChevron(examAveX - 1.8, rz, 0);
        for (let rz = -152; rz >= -214; rz -= 12) addRouteChevron(examAveX - 1.8, rz, 0);
        addFinishArch(examAveX, finishZ, 0);
      } else {
        // Route 1 (pda-full-mock): Full Australian PDA Exam Circuit
        for (let rz = -14; rz >= -78; rz -= 12) addRouteChevron(-1.8, rz, 0);
        for (let rx = -10; rx >= -66; rx -= 12) addRouteChevron(rx, intersectionZ + 2.2, Math.PI / 2);
        addRouteChevron(-75, intersectionZ - 2.2, -Math.PI / 2);
        for (let rx = -64; rx <= -44; rx += 10) addRouteChevron(rx, intersectionZ - 2.2, -Math.PI / 2);
        for (let rz = -96; rz >= -120; rz -= 10) addRouteChevron(examAveX - 1.8, rz, 0);
        for (let rz = -152; rz >= -214; rz -= 12) addRouteChevron(examAveX - 1.8, rz, 0);
        addFinishArch(examAveX, finishZ, 0);
      }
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

      if (runStateRef.current === "running" && !s.tutorialPaused && !userPausedRef.current) {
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

        const gas = keysRef.current.gas;
        const keyBrake = keysRef.current.brake;
        const brake = keyBrake;
        const left = keysRef.current.left;
        const right = keysRef.current.right;

        // Realistic 3D Vehicle Physics:
        // - W / Up / Gas accelerates in active gear (D = forward, R = backward)
        // - S / Down / Brake-Rev brakes when moving forward, then reverses smoothly backward!
        const maxSpeedMs = isParkingScenario ? 5.6 : 17.5;
        const maxReverseMs = -5.4;
        if (keyBrake) {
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
            keyBrake && s.speedMs > 0.25 ? 0xff2a55 : 0x7f1d1d
          );
        }
        for (const rl of playerCar.reverseLights) {
          (rl.material as THREE.MeshBasicMaterial).color.setHex(
            isReversing ? 0xffffff : 0x475569
          );
        }
        if (s.indicator !== "none") {
          s.indicatorTimer += dt;
          if (s.indicatorTimer >= 0.42) {
            s.indicatorTimer = 0;
            s.indicatorBlink = !s.indicatorBlink;
            soundRef.current.playIndicatorTick(s.indicatorBlink);
          }
        } else {
          s.indicatorBlink = false;
          s.indicatorTimer = 0;
        }
        (playerCar.leftSignal.material as THREE.MeshBasicMaterial).color.setHex(
          s.indicator === "left" && s.indicatorBlink ? 0xfbbf24 : 0x451a03
        );
        (playerCar.rightSignal.material as THREE.MeshBasicMaterial).color.setHex(
          s.indicator === "right" && s.indicatorBlink ? 0xfbbf24 : 0x451a03
        );

        // Gentle cloud drift
        for (let ci = 0; ci < clouds.length; ci++) {
          clouds[ci].position.x += dt * (0.4 + (ci % 3) * 0.15);
          if (clouds[ci].position.x > 110) clouds[ci].position.x = -110;
        }

        // Update Active 3D AI Traffic with Smart Yield Braking (Never hits user car!)
        const isBeginnerLevel = gameLevelRef.current === "beginner";
        for (const tc of trafficCars) {
          if (tc.advancedOnly && isBeginnerLevel) {
            tc.car.group.visible = false;
            continue;
          }
          tc.car.group.visible = true;
          const curCx = roadCenterXAtZ(tc.z, isParkingScenario) + tc.laneOffset;
          const nearPlayer =
            Math.abs(s.x - curCx) < 3.0 && Math.abs(s.z - tc.z) < 13.5;
          const effSpeed = nearPlayer ? 0 : tc.speedMs;

          tc.z -= effSpeed * dt;
          if (isParkingScenario) {
            if (tc.z > 16) tc.z = -70;
          } else {
            if (tc.speedMs < 0 && tc.z > s.z + 35) {
              tc.z = s.z - 165 - Math.random() * 45;
            } else if (tc.isRearFollower) {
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
            wMesh.rotation.x -= Math.abs(effSpeed) * dt * 2.5;
          }
          for (const bl of tc.car.brakeLights) {
            (bl.material as THREE.MeshBasicMaterial).color.setHex(
              nearPlayer ? 0xff2a55 : 0x7f1d1d
            );
          }

          // Solid collision check: player car CANNOT pass through traffic vehicles + shake & sound!
          const tdx = Math.abs(s.x - cx);
          const tdz = Math.abs(s.z - tc.z);
          const ovX = 1.85 - tdx;
          const ovZ = 4.15 - tdz;
          if (ovX > 0 && ovZ > 0) {
            if (ovX < ovZ) {
              s.x += (s.x >= cx ? 1 : -1) * (ovX + 0.08);
            } else {
              s.z += (s.z >= tc.z ? 1 : -1) * (ovZ + 0.08);
            }
            s.speedMs = -Math.sign(s.speedMs || 1) * 2.2;
            playerCar.group.position.set(s.x, 0, s.z);
            triggerGtaImpact((s.x + cx) / 2, (s.z + tc.z) / 2);
            if (s.elapsedSec - s.lastAlertSec > 0.9) {
              s.lastAlertSec = s.elapsedSec;
              soundRef.current.playCrashAlarm();
              if (isBeginnerLevel) {
                s.activeAlert = {
                  severity: "danger",
                  title: "VEHICLE COLLISION",
                  detail: "Solid impact! Steer clear of other traffic.",
                };
                s.alertTimer = 1.8;
              } else if (s.elapsedSec > 2.5) {
                assessor.recordCollision("traffic vehicle", s.elapsedSec);
                finishRun("failed");
                break;
              }
            }
          }
        }

        // Move Sun shadow frustum with car
        sunLight.position.set(s.x + 30, 55, s.z + 25);
        sunLight.target.position.set(s.x, 0, s.z - 10);

        // Collision check against cones / parked cars / hazard van (solid push-out + shake + sound!)
        let nearestObstacleM = 99;
        for (const ob of obstacles) {
          const dx = Math.abs(s.x - ob.x);
          const dz = Math.abs(s.z - ob.z);
          const clearance = Math.hypot(
            Math.max(0, dx - ob.hw - 0.85),
            Math.max(0, dz - ob.hl - 1.95)
          );
          if (clearance < nearestObstacleM) nearestObstacleM = clearance;

          const obOvX = ob.hw + 0.9 - dx;
          const obOvZ = ob.hl + 1.98 - dz;
          if (obOvX > 0 && obOvZ > 0) {
            if (obOvX < obOvZ) {
              s.x += (s.x >= ob.x ? 1 : -1) * (obOvX + 0.06);
            } else {
              s.z += (s.z >= ob.z ? 1 : -1) * (obOvZ + 0.06);
            }
            s.speedMs = -Math.sign(s.speedMs || 1) * 2.0;
            playerCar.group.position.set(s.x, 0, s.z);
            triggerGtaImpact((s.x + ob.x) / 2, (s.z + ob.z) / 2);
            if (s.elapsedSec - s.lastAlertSec > 0.9) {
              s.lastAlertSec = s.elapsedSec;
              soundRef.current.playCrashAlarm();
            }
            if (isBeginnerLevel) {
              if (s.elapsedSec - s.lastBeepSec > 1.8) {
                s.lastBeepSec = s.elapsedSec;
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

        // Australian Road Network Bounds (allows Left/Right turns, U-Turn & Roundabout!)
        if (isParkingScenario) {
          if (Math.abs(s.x) > 8.2) {
            s.x = Math.sign(s.x) * 8.2;
            s.speedMs *= 0.6;
          }
        } else if (!isOnAustralianRoad(s.x, s.z, false)) {
          s.speedMs *= 0.94;
          assessor.recordMinorFault(
            "Path",
            8,
            "Drifted off the paved Australian roadway.",
            s.elapsedSec,
            "off_road",
            3.5
          );
          if (speedKmh > 12 && s.elapsedSec - s.lastAlertSec > 2.2) {
            s.lastAlertSec = s.elapsedSec;
            s.activeAlert = {
              severity: "warning",
              title: "OFF ROADWAY (-8 Path)",
              detail: "Return to the paved Australian road!",
            };
            s.alertTimer = 1.4;
          }
        }

        // Real-Time PDA Mark Deductions (Signal, Look Behind / Mirror, Speed)
        if (!isParkingScenario) {
          if (Math.abs(s.steerAngle) > 0.32 && speedKmh > 10 && s.indicator === "none") {
            assessor.recordMinorFault(
              "Signal",
              10,
              "Turned sharply without Left (Q) or Right (E) indicator.",
              s.elapsedSec,
              "no_signal",
              4.5
            );
          }
          if (keyBrake && speedKmh > 20 && s.elapsedSec - s.lastMirrorSec > 5.5) {
            assessor.recordBrakedWithoutMirror(s.elapsedSec);
          }
          if (speedKmh > 54) {
            if (isBeginnerLevel) {
              assessor.recordMinorFault(
                "Vehicle Management",
                10,
                `Speeding (${Math.round(speedKmh)} km/h in 50 km/h zone).`,
                s.elapsedSec,
                "speeding_50",
                4
              );
            } else {
              assessor.checkSpeed(speedKmh, 50, s.elapsedSec);
            }
          }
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

          // Interactive Pause-and-Teach Coaching for Parking
          if (tutorialEnabledRef.current) {
            if (s.z <= -10 && !s.shownTutorials.park_align) {
              s.shownTutorials.park_align = true;
              s.tutorialPaused = true;
              s.speedMs = 0;
              setActiveTutorial({
                id: "park_align",
                badge: "PARKING TUTORIAL · 泊車教學 1/2",
                title: "Align & Reverse Using Mirrors",
                en: "Drive just past the green 3D bay, then hold S / ↓ (or tap Gear R) and watch REAR / L / R MIRROR to steer inside.",
                zh: "先駛過綠色車位少少，再長按 S / ↓（或按 R 倒後波），望住中鏡及左右側鏡慢慢扭軚入位！",
                actionHint: "Hold S / ↓ to Reverse · A / D to Steer",
              });
            } else if (insideBay && !s.shownTutorials.park_inside) {
              s.shownTutorials.park_inside = true;
              s.tutorialPaused = true;
              s.speedMs = 0;
              setActiveTutorial({
                id: "park_inside",
                badge: "PARKING TUTORIAL · 泊車教學 2/2",
                title: "Hold Still Inside the Bay!",
                en: "Great positioning! Release all pedals so the car holds 0 km/h inside the green bay to pass.",
                zh: "位置好準！放開油門同煞車，保持 0 km/h 定車即可過關！",
                actionHint: "Release pedals to hold 0 km/h",
              });
            }
          }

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
          // Update GTA Collision Sparks
          for (const sp of sparkPool) {
            if (sp.life > 0) {
              sp.life -= dt;
              sp.vy -= 14 * dt;
              sp.mesh.position.x += sp.vx * dt;
              sp.mesh.position.y = Math.max(0.05, sp.mesh.position.y + sp.vy * dt);
              sp.mesh.position.z += sp.vz * dt;
              if (sp.life <= 0) sp.mesh.visible = false;
            }
          }

          if (cyclistActor) {
            if (cyclistToppledTimer > 0) {
              cyclistToppledTimer = Math.max(0, cyclistToppledTimer - dt);
              cyclistActor.group.rotation.z = Math.PI / 2.2;
              if (cyclistToppledTimer === 0) cyclistActor.group.rotation.z = 0;
            } else {
              s.cyclistZ -= 5.2 * dt;
              if (s.cyclistZ < vanZ - 35) s.cyclistZ = vanZ + 18;
              cyclistActor.group.position.set(examAveX - 0.4, 0, s.cyclistZ);
              for (const wMesh of cyclistActor.wheels) wMesh.rotation.x -= 8 * dt;
            }
            if (
              cyclistToppledTimer === 0 &&
              Math.hypot(s.x - (examAveX - 0.4), s.z - s.cyclistZ) < 2.2
            ) {
              cyclistToppledTimer = 3.5;
              s.speedMs = -Math.sign(s.speedMs || 1) * 1.8;
              triggerGtaImpact(examAveX - 0.4, s.cyclistZ);
              soundRef.current.playCrashAlarm();
              if (!isBeginnerLevel) {
                assessor.recordCollision("cyclist", s.elapsedSec);
                finishRun("failed");
              } else {
                s.activeAlert = {
                  severity: "danger",
                  title: "CYCLIST IMPACT!",
                  detail: "Give cyclists 1m+ clearance! Keep practicing.",
                };
                s.alertTimer = 2.0;
              }
            }
          }
          if (streetBikeActor) {
            if (streetBikeToppledTimer > 0) {
              streetBikeToppledTimer = Math.max(0, streetBikeToppledTimer - dt);
              streetBikeActor.group.rotation.z = Math.PI / 2.2;
              if (streetBikeToppledTimer === 0) streetBikeActor.group.rotation.z = 0;
            } else {
              streetBikeActor.group.position.z -= 4.2 * dt;
              if (streetBikeActor.group.position.z < -76) {
                streetBikeActor.group.position.z = -8;
              }
              for (const wMesh of streetBikeActor.wheels) wMesh.rotation.x -= 7 * dt;
            }
            if (
              streetBikeToppledTimer === 0 &&
              Math.hypot(
                s.x - streetBikeActor.group.position.x,
                s.z - streetBikeActor.group.position.z
              ) < 2.2
            ) {
              streetBikeToppledTimer = 3.5;
              s.speedMs = -Math.sign(s.speedMs || 1) * 1.8;
              triggerGtaImpact(
                streetBikeActor.group.position.x,
                streetBikeActor.group.position.z
              );
              soundRef.current.playCrashAlarm();
              if (!isBeginnerLevel) {
                assessor.recordCollision("bicycle", s.elapsedSec);
                finishRun("failed");
              } else {
                s.activeAlert = {
                  severity: "danger",
                  title: "BICYCLE CRASH!",
                  detail: "Watch the bike lane!",
                };
                s.alertTimer = 2.0;
              }
            }
          }
          for (const mc of motorcycles) {
            if (mc.toppledTimer > 0) {
              mc.toppledTimer = Math.max(0, mc.toppledTimer - dt);
              mc.actor.group.rotation.z = Math.PI / 2.2;
              if (mc.toppledTimer === 0) mc.actor.group.rotation.z = 0;
              continue;
            }
            const mx = mc.axis === "x" ? mc.pos : mc.fixedCoord;
            const mz = mc.axis === "z" ? mc.pos : mc.fixedCoord;
            const nearPlayer = Math.hypot(s.x - mx, s.z - mz) < 9.5;
            const mSpd = nearPlayer ? 0 : mc.speed;
            mc.pos -= mSpd * dt;
            if (mc.pos < mc.min) mc.pos = mc.max;
            const curMx = mc.axis === "x" ? mc.pos : mc.fixedCoord;
            const curMz = mc.axis === "z" ? mc.pos : mc.fixedCoord;
            mc.actor.group.position.set(curMx, 0, curMz);
            for (const wMesh of mc.actor.wheels) wMesh.rotation.x -= mSpd * dt * 3;
            if (Math.hypot(s.x - curMx, s.z - curMz) < 2.3) {
              mc.toppledTimer = 3.5;
              s.speedMs = -Math.sign(s.speedMs || 1) * 2.1;
              triggerGtaImpact(curMx, curMz);
              soundRef.current.playCrashAlarm();
              if (!isBeginnerLevel) {
                assessor.recordCollision("motorcycle", s.elapsedSec);
                finishRun("failed");
              } else {
                s.activeAlert = {
                  severity: "danger",
                  title: "MOTORBIKE CRASH!",
                  detail: "Keep safe distance from motorcycles!",
                };
                s.alertTimer = 2.0;
              }
            }
          }
          for (const sp of sidewalkPeds) {
            if (sp.knockedTimer > 0) {
              sp.knockedTimer = Math.max(0, sp.knockedTimer - dt);
              sp.actor.group.rotation.x = -Math.PI / 2;
              sp.actor.group.position.y = 0.2;
              if (sp.knockedTimer === 0) {
                sp.actor.group.rotation.x = 0;
                sp.actor.group.position.y = 0;
              }
              continue;
            }
            const offset = Math.sin(s.elapsedSec * sp.speed + sp.phase) * sp.range;
            const dir = Math.cos(s.elapsedSec * sp.speed + sp.phase) >= 0 ? 1 : -1;
            const px = sp.axis === "z" ? sp.fixedCoord : sp.basePos + offset;
            const pz = sp.axis === "z" ? sp.basePos + offset : sp.fixedCoord;
            sp.actor.group.position.set(px, 0, pz);
            sp.actor.group.rotation.y =
              sp.axis === "z"
                ? dir > 0
                  ? Math.PI
                  : 0
                : dir > 0
                ? Math.PI / 2
                : -Math.PI / 2;
            const swing = Math.sin(s.elapsedSec * 5.5 + sp.phase) * 0.45;
            sp.actor.leftLeg.rotation.x = swing;
            sp.actor.rightLeg.rotation.x = -swing;
            if (Math.hypot(s.x - px, s.z - pz) < 2.0) {
              sp.knockedTimer = 3.5;
              s.speedMs = 0;
              triggerGtaImpact(px, pz);
              soundRef.current.playCrashAlarm();
              if (!isBeginnerLevel) {
                assessor.recordCollision("pedestrian", s.elapsedSec);
                finishRun("failed");
              } else {
                s.activeAlert = {
                  severity: "danger",
                  title: "PEDESTRIAN HIT!",
                  detail: "Stay off the sidewalk and watch for people!",
                };
                s.alertTimer = 2.0;
              }
            }
          }
          if (pedActor) {
            if (zebraPedKnockedTimer > 0) {
              zebraPedKnockedTimer = Math.max(0, zebraPedKnockedTimer - dt);
              pedActor.group.rotation.x = -Math.PI / 2;
              pedActor.group.position.y = 0.2;
              if (zebraPedKnockedTimer === 0) {
                pedActor.group.rotation.x = 0;
                pedActor.group.position.y = 0;
              }
            } else {
              s.pedX = Math.sin(s.elapsedSec * 1.1) * 4.4;
              pedActor.group.position.x = examAveX + s.pedX;
              pedActor.group.rotation.y =
                Math.cos(s.elapsedSec * 1.1) >= 0 ? Math.PI / 2 : -Math.PI / 2;
              const swing = Math.sin(s.elapsedSec * 6.5) * 0.5;
              pedActor.leftLeg.rotation.x = swing;
              pedActor.rightLeg.rotation.x = -swing;
            }
          }
          if (rbCar) {
            // Clockwise Australian Roundabout AI circulation
            const rbAngle = -s.elapsedSec * 0.72;
            const rbR = 9.0;
            const rbx = examAveX + Math.cos(rbAngle) * rbR;
            const rbz = rbZ + Math.sin(rbAngle) * rbR;
            rbCar.group.position.set(rbx, 0, rbz);
            rbCar.group.rotation.y = -rbAngle;
            for (const wMesh of rbCar.wheels) wMesh.rotation.x -= 6.5 * dt;
          }

          // Left-Hand Side Trainer (Practical) / PDA Examiner (Exam) Dynamic Orders & Reminders
          if (s.x > -10 && s.z > stopZ - 2 && !s.stopCompleted) {
            statusHint = isBeginnerLevel
              ? "Trainer: Brake (S/↓) and hold 0 km/h for 1.5s behind the white STOP line!"
              : "Examiner: Come to a complete stop behind the STOP line ahead.";
          } else if (s.x > -10 && s.z <= stopZ && s.z > intersectionZ - 5) {
            statusHint = isBeginnerLevel
              ? "Trainer: Watch the 紅綠燈! Signal Left (Q) & turn LEFT onto Victoria Ave when Green!"
              : "Examiner: At the traffic lights, turn LEFT onto Victoria Ave.";
          } else if (Math.abs(s.z - intersectionZ) < 15 && s.x <= -10 && s.x > -60 && s.heading > 0.4) {
            statusHint = isBeginnerLevel
              ? "Trainer: Keep ≤ 40 km/h in the School Zone, then prepare to U-TURN at the bay!"
              : "Examiner: Observe the 40 km/h School Zone and make a U-Turn ahead.";
          } else if (s.x <= -60 && Math.abs(s.z - intersectionZ) < 15) {
            statusHint = isBeginnerLevel
              ? "Trainer: Signal Right (E), check Right Mirror, and make a 180° U-TURN back East!"
              : "Examiner: Perform a legal U-Turn when safe and return Eastbound.";
          } else if (s.z > -105 && s.x < -38 && s.heading < -0.4) {
            statusHint = isBeginnerLevel
              ? "Trainer: Turn LEFT (Q) onto Exam Ave ahead toward the Roundabout!"
              : "Examiner: Turn onto Exam Ave ahead and approach the roundabout.";
          } else if (Math.abs(s.x - examAveX) < 16 && s.z <= -102 && s.z >= -154) {
            statusHint = isBeginnerLevel
              ? "Trainer: Keep LEFT into Roundabout, Give Way right, then signal Q to exit North!"
              : "Examiner: Negotiate the roundabout clockwise and proceed North.";
          } else if (Math.abs(s.x - examAveX) < 12 && s.z < -154) {
            statusHint = isBeginnerLevel
              ? "Trainer: Signal E + Head Check (H) past van, yield at Zebra, then cross Finish!"
              : "Examiner: Pass the hazard van safely, yield to pedestrians, and finish at the gate.";
          }

          // Interactive Pause-and-Teach Coaching for Real Australian PDA Circuit
          if (tutorialEnabledRef.current) {
            if (s.z <= stopZ + 15 && s.x > -10 && !s.shownTutorials.road_stop) {
              s.shownTutorials.road_stop = true;
              s.tutorialPaused = true;
              s.speedMs = 0;
              setActiveTutorial({
                id: "road_stop",
                badge: "PDA EXAM · 實戰教學 1/6",
                title: "STOP Line & Mirror Check",
                en: "Hold S / ↓ to brake before the white STOP line and hold 0 km/h for 1.5s. Check Rear (M) & Left/Right!",
                zh: "前面有 STOP 停車線！請喺白線前完全停定 1.5 秒，並望中鏡（M）及左右安全！",
                actionHint: "Brake (S / ↓) -> Hold 0 km/h 1.5s",
              });
            } else if (
              s.z <= intersectionZ + 18 &&
              s.x > -10 &&
              !s.shownTutorials.road_traffic_light
            ) {
              s.shownTutorials.road_traffic_light = true;
              s.tutorialPaused = true;
              s.speedMs = 0;
              setActiveTutorial({
                id: "road_traffic_light",
                badge: "PDA EXAM · 實戰教學 2/6",
                title: "4-Way Crossroads + Left Turn (紅綠燈轉左)",
                en: "Stop on Red/Amber at the Traffic Light! On Green, press Q (Left Signal), check Left Mirror, and TURN LEFT onto Westbound Ave.",
                zh: "前方十字路口有紅綠燈及斑馬線！紅燈停綠燈行，轉綠燈後按 Q 打左燈，望左鏡再左轉入橫街！",
                actionHint: "Red=Stop · Green=Press Q + Turn Left (A/←)",
              });
            } else if (
              s.x <= -56 &&
              Math.abs(s.z - intersectionZ) < 14 &&
              !s.shownTutorials.road_uturn
            ) {
              s.shownTutorials.road_uturn = true;
              s.tutorialPaused = true;
              s.speedMs = 0;
              setActiveTutorial({
                id: "road_uturn",
                badge: "PDA EXAM · 實戰教學 3/6",
                title: "U-Turn Bay (調頭區)",
                en: "U-Turn ahead! Press E (Right Signal), check Right Mirror/Head Check, and make a smooth 180° U-TURN back Eastbound!",
                zh: "到達 U-TURN 調頭區！按 E 打右指揮燈、望右鏡及盲點，完成 180° 調頭返轉頭！",
                actionHint: "Press E (Right Signal) + Steer Right 180°",
              });
            } else if (
              Math.abs(s.x - examAveX) < 14 &&
              s.z <= rbZ + 26 &&
              s.z >= rbZ + 8 &&
              !s.shownTutorials.road_roundabout
            ) {
              s.shownTutorials.road_roundabout = true;
              s.tutorialPaused = true;
              s.speedMs = 0;
              setActiveTutorial({
                id: "road_roundabout",
                badge: "PDA EXAM · 實戰教學 4/6",
                title: "Australian Clockwise Roundabout (澳洲實環)",
                en: "Keep LEFT entering the roundabout, GIVE WAY to traffic from your right, circulate clockwise, then signal Left (Q) to exit North!",
                zh: "進入澳洲順時針迴旋處（Keep Left）！先讓右方來車，順時針繞過綠島後按 Q 打左燈駛出！",
                actionHint: "Keep Left · Give Way Right · Signal Q to Exit",
              });
            } else if (
              Math.abs(s.x - examAveX) < 10 &&
              s.z <= vanZ + 18 &&
              !s.shownTutorials.road_van
            ) {
              s.shownTutorials.road_van = true;
              s.tutorialPaused = true;
              s.speedMs = 0;
              setActiveTutorial({
                id: "road_van",
                badge: "PDA EXAM · 實戰教學 5/6",
                title: "Signal Right (E) + Head Check",
                en: "Parked hazard van ahead! Press E (Right Signal), do a Right Head Check (H / Space / Head Cam), then merge safely.",
                zh: "前方有死車障礙！按 E 打右燈、做右盲點檢查（H / 空白鍵），再繞過！",
                actionHint: "Press E (Right Signal) + H / Head Check",
              });
            } else if (
              Math.abs(s.x - examAveX) < 10 &&
              s.z <= zebraZ + 18 &&
              !s.shownTutorials.road_zebra
            ) {
              s.shownTutorials.road_zebra = true;
              s.tutorialPaused = true;
              s.speedMs = 0;
              setActiveTutorial({
                id: "road_zebra",
                badge: "PDA EXAM · 實戰教學 6/6",
                title: "Yield at Zebra Crossing",
                en: "Pedestrian crossing ahead! Slow down and yield until clear, then drive through the Finish Gate.",
                zh: "前面係斑馬線！讓行人過馬路後再駛向綠色終點！",
                actionHint: "Brake & Yield to Pedestrian",
              });
            }
          }

          // Traffic Light Cycle (紅綠燈: Green 8s -> Amber 2.5s -> Red 6s)
          const cycle = s.elapsedSec % 16.5;
          const tlPhase: "green" | "amber" | "red" =
            cycle < 8 ? "green" : cycle < 10.5 ? "amber" : "red";
          if (tlRedMat && tlAmberMat && tlGreenMat) {
            tlRedMat.color.setHex(tlPhase === "red" ? 0xef4444 : 0x450a0a);
            tlAmberMat.color.setHex(tlPhase === "amber" ? 0xfbbf24 : 0x451a03);
            tlGreenMat.color.setHex(tlPhase === "green" ? 0x22c55e : 0x052e16);
          }
          if (interCrossCar) {
            if (tlPhase === "red") {
              interCrossCar.group.position.x += 7.5 * dt;
              if (interCrossCar.group.position.x > 24) {
                interCrossCar.group.position.x = -24;
              }
            } else if (Math.abs(interCrossCar.group.position.x) < 7) {
              interCrossCar.group.position.x += 8.5 * dt;
            }
          }

          // Red Light Check at 4-Way Crossroads (only on George St approach!)
          if (
            tlPhase === "red" &&
            Math.abs(s.x) < 5.5 &&
            s.z <= intersectionZ + 6.5 &&
            s.z >= intersectionZ + 1.5 &&
            speedKmh > 3
          ) {
            if (isBeginnerLevel) {
              s.speedMs = 0;
              s.z = intersectionZ + 7.2;
              if (s.elapsedSec - s.lastAlertSec > 1.8) {
                s.lastAlertSec = s.elapsedSec;
                soundRef.current.playCautionAlert();
                s.activeAlert = {
                  severity: "danger",
                  title: "RED TRAFFIC LIGHT (紅燈)",
                  detail: "Stop behind the white line and wait for Green!",
                };
                s.alertTimer = 1.8;
              }
            } else {
              assessor.triggerInstantFail(
                "Responsiveness",
                "Ran a RED traffic light at the 4-way intersection!",
                s.elapsedSec
              );
              finishRun("failed");
            }
          }
          if (s.elapsedSec - s.lastHudSync >= 0.08) {
            setTlState(tlPhase);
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

          // CP2: 40 km/h School Zone on Westbound/Eastbound Avenue
          if (
            Math.abs(s.z - intersectionZ) < 7 &&
            s.x <= -22 &&
            s.x >= -58
          ) {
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

          // CP4: Zebra pedestrian check on Exam Avenue
          if (
            pedActor &&
            Math.abs(s.x - examAveX) < 8 &&
            Math.abs(s.z - zebraZ) < 3.2 &&
            Math.abs(s.x - pedActor.group.position.x) < 2.2 &&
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

          // Scenario-Specific Finish Gate Check
          const reachedFinish =
            scenarioId === "suburban-stop"
              ? Math.abs(s.z - intersectionZ) < 8 && s.x >= 21
              : scenarioId === "roundabout" || scenarioId === "coastal-hills"
              ? Math.abs(s.x - examAveX) < 8 && s.z <= -162
              : Math.abs(s.x - examAveX) < 8 && s.z <= finishZ;

          if (reachedFinish) {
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
          setPlayerMapPos({ x: s.x, z: s.z, heading: s.heading });
          setSnapshot(assessor.getSnapshot());
          setTelemetry({
            speedKmh,
            speedLimitKmh: speedLimit,
            indicator: s.indicator,
            mirrorAgeSec: Math.max(0, s.elapsedSec - s.lastMirrorSec),
            headCheckAgeSec: Math.max(0, s.elapsedSec - s.lastHeadCheckSec),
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

      // Apply physical collision camera shake
      if (s.shakeTimer > 0) {
        s.shakeTimer = Math.max(0, s.shakeTimer - dt);
        const mag = s.shakeIntensity * (s.shakeTimer / 0.48);
        camera.position.x += (Math.random() - 0.5) * mag;
        camera.position.y += (Math.random() - 0.5) * mag * 0.7;
        camera.position.z += (Math.random() - 0.5) * mag;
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
      resizeObserver.disconnect();
      renderer.dispose();
    };
  }, [scenarioId, isParkingScenario, scenarioMeta.shortTitle, scenarioMeta.title, sceneTheme, onRunComplete]);

  const bindHold = (control: "gas" | "brake" | "left" | "right") => ({
    "aria-pressed": pressedControls.has(control),
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      if (!muted && !userPaused && !activeTutorial) soundRef.current.startEngine();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      touchPointers.current.set(e.pointerId, control);
      setPressedControls(new Set(touchPointers.current.values()));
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
    onPointerUp: (e: React.PointerEvent) => releasePointer(e.pointerId, control),
    onPointerCancel: (e: React.PointerEvent) => releasePointer(e.pointerId, control),
    onLostPointerCapture: (e: React.PointerEvent) => releasePointer(e.pointerId, control),
  });

  function releasePointer(pointerId: number, control: "gas" | "brake" | "left" | "right") {
    touchPointers.current.delete(pointerId);
    keysRef.current[control] = [...touchPointers.current.values()].includes(control);
    setPressedControls(new Set(touchPointers.current.values()));
  }

  return (
    <div ref={shellRef} className={`driving-shell ${immersive ? "driving-shell--immersive" : ""}`}>
      <div className="driving-playbar">
        <div className="driving-playbar-title"><strong>{scenarioMeta.shortTitle}</strong><span className="driving-rotate-hint">Rotate your phone for a wider view</span></div>
        {immersive && runState === "running" && <p className="driving-coach-caption" title={telemetry.statusHint}>{telemetry.statusHint}</p>}
        <div className="flex items-center gap-2">
          <button type="button" className="driving-mode-button" onClick={toggleSound} aria-label={muted ? "Turn game sound and trainer voice on" : "Mute game sound and trainer voice"} aria-pressed={!muted}>{muted ? <VolumeX size={17} /> : <Volume2 size={17} />}</button>
          {immersive && <button type="button" aria-label="Restart drive" onClick={() => { releaseControls(); resetWorld(true); }} className="driving-mode-button"><RotateCcw size={17} /></button>}
          {immersive && <button type="button" aria-label={userPaused ? "Resume drive" : "Pause drive"} onClick={() => { releaseControls(); setUserPaused((p) => !p); }} className="driving-mode-button">{userPaused ? <Play size={17} /> : <Pause size={17} />}</button>}
          <button type="button" onClick={toggleImmersive} className="driving-mode-button" aria-label={immersive ? "Exit full screen" : "Enter full screen"}>
            {immersive ? <Minimize2 size={17} /> : <Maximize2 size={17} />}<span>{immersive ? "Exit" : "Full screen"}</span>
          </button>
        </div>
      </div>
      <div className="driving-assessor">
      <AssessorHUD
        telemetry={telemetry}
        snapshot={snapshot}
        runState={runState}
        muted={muted}
        handGestureEnabled={false}
        onToggleMute={toggleSound}
        onToggleHandGesture={() => setHeadCamEnabled((v) => !v)}
        onRestart={() => resetWorld(true)}
        onNextScenario={onNextScenario}
      />
      </div>

      {/* Responsive Quick Controls Bar (Outside 3D Viewport so it never overlaps mirrors on iPhone) */}
      <div className="driving-settings flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-slate-800 bg-road-card px-2.5 py-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setCameraMode((prev) =>
                prev === "chase" ? "cockpit" : prev === "cockpit" ? "top" : "chase"
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-black text-white hover:border-lplate sm:text-[11px]"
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
            className={`rounded-lg border px-2 py-1 text-[10px] font-black sm:text-[11px] ${
              gameLevel === "beginner"
                ? "border-emerald-400/70 bg-emerald-950/85 text-emerald-300"
                : "border-rose-400/70 bg-rose-950/85 text-rose-300"
            }`}
          >
            {gameLevel === "beginner" ? "Beginner" : "Advanced"}
          </button>
          <button
            type="button"
            onClick={() => setHeadCamEnabled((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-black sm:text-[11px] ${
              headCamEnabled
                ? "border-sky-400 bg-sky-950/90 text-sky-300"
                : "border-slate-700 bg-slate-900 text-slate-300"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Head Cam</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setSceneTheme((prev) =>
                prev === "sunset"
                  ? "day"
                  : prev === "day"
                  ? "night"
                  : prev === "night"
                  ? "rain"
                  : "sunset"
              )
            }
            className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-black text-sky-200 hover:border-sky-400 sm:text-[11px]"
          >
            {sceneTheme === "sunset"
              ? "🌅 Sunset"
              : sceneTheme === "day"
              ? "☀️ Day"
              : sceneTheme === "night"
              ? "🌙 Night"
              : "🌧️ Rain"}
          </button>
          <button
            type="button"
            onClick={() => setTutorialEnabled((v) => !v)}
            className={`rounded-lg border px-2 py-1 text-[10px] font-black sm:text-[11px] ${
              tutorialEnabled
                ? "border-amber-400/80 bg-amber-950/85 text-amber-300"
                : "border-slate-700 bg-slate-900 text-slate-400"
            }`}
          >
            {tutorialEnabled ? "教學 ON" : "教學 OFF"}
          </button>
        </div>

        {runState === "running" && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setUserPaused((p) => !p)}
              title="Pause / Resume"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[10px] font-black text-white hover:border-amber-400"
            >
              {userPaused ? <Play className="h-3 w-3 text-emerald-400" /> : <Pause className="h-3 w-3 text-amber-300" />}
              <span>{userPaused ? "Resume" : "Pause"}</span>
            </button>
            <button
              type="button"
              onClick={stopGame}
              title="Stop Game"
              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/60 bg-rose-950/90 px-2.5 py-1 text-[10px] font-black text-rose-200 hover:bg-rose-900"
            >
              <Square className="h-3 w-3" />
              <span>Stop</span>
            </button>
          </div>
        )}
      </div>

      {/* 3D WebGL Driving & Parking Viewport */}
      <div className="driving-viewport relative w-full overflow-hidden rounded-2xl border-2 border-slate-700 bg-slate-950 shadow-2xl">
        <div ref={mountRef} className="h-full w-full touch-none select-none" />

        <div className="driving-touch-hud" aria-label="Driving telemetry">
          <span><b>{Math.round(telemetry.speedKmh)}</b> km/h</span><span>LIMIT <b>{telemetry.speedLimitKmh}</b></span><span>{gear} · {Math.ceil(telemetry.timeLeftSec ?? 0)}s</span>
        </div>
        <div className="driving-touch-controls" aria-label="Touch driving controls">
          <div className="driving-aux-controls">
            <button type="button" aria-label="Left indicator" aria-pressed={activeIndicator === "left"} onClick={() => toggleIndicator("left")}>◀ Signal</button>
            <button type="button" aria-label="Check rear mirror" onClick={() => triggerHeadZoneCheck("rear-mirror", "key")}>Mirror</button>
            <button type="button" aria-label="Check blind spot" onClick={() => triggerHeadZoneCheck("blind-spot-right", "key")}>Head check</button>
            <button type="button" aria-label="Right indicator" aria-pressed={activeIndicator === "right"} onClick={() => toggleIndicator("right")}>Signal ▶</button>
          </div>
          <div className="driving-steering-pad">
            <button type="button" aria-label="Steer left" {...bindHold("left")}><ArrowLeft /><span>LEFT</span></button>
            <button type="button" aria-label="Steer right" {...bindHold("right")}><ArrowRight /><span>RIGHT</span></button>
          </div>
          <div className="driving-pedal-pad">
            <button type="button" className="driving-gear" aria-label={`Gear ${gear}; change gear`} onClick={toggleGear}>{gear}<span>GEAR</span></button>
            <button type="button" className="driving-brake" aria-label="Brake or reverse" {...bindHold("brake")}><span className="driving-pedal-grooves" /><span>BRAKE</span></button>
            <button type="button" className="driving-gas" aria-label={gear === "R" ? "Accelerate in reverse" : "Accelerate"} {...bindHold("gas")}><span className="driving-pedal-grooves" /><span>{gear === "R" ? "REVERSE" : "GAS"}</span></button>
          </div>
        </div>

        {/* GTA-Style Red Impact Vignette Flash */}
        {impactFlash && (
          <div className="pointer-events-none absolute inset-0 z-20 bg-rose-600/35 ring-8 ring-inset ring-rose-500/80 transition-opacity" />
        )}

        {/* Top-Center Live Rear-View Mirror + Left & Right Wing Mirrors (Highlight on Head Check!) */}
        {(cameraMode === "cockpit" || gear === "R") && (
          <>
            <div
              className={`pointer-events-none absolute top-[10px] left-1/2 z-10 h-[48px] w-[138px] -translate-x-1/2 rounded-xl border-2 shadow-[0_0_20px_rgba(0,0,0,0.75)] transition-colors sm:h-[74px] sm:w-[220px] ${
                headZone === "rear-mirror"
                  ? "border-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.75)]"
                  : "border-slate-600/90"
              }`}
            >
              <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 rounded border border-slate-700 bg-slate-900/95 px-1.5 py-0.5 font-mono text-[8px] font-black tracking-widest text-amber-300">
                {headZone === "rear-mirror" ? "✓ REAR CHECK" : "REAR MIRROR"}
              </span>
            </div>

            <div
              className={`pointer-events-none absolute top-[52px] left-[10px] z-10 h-[40px] w-[86px] rounded-xl border-2 shadow-[0_0_16px_rgba(0,0,0,0.75)] transition-colors sm:h-[56px] sm:w-[128px] ${
                headZone === "blind-spot-left"
                  ? "border-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.75)]"
                  : "border-slate-600/90"
              }`}
            >
              <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 rounded border border-slate-700 bg-slate-900/95 px-1.5 py-0.5 font-mono text-[8px] font-black tracking-widest text-sky-300">
                {headZone === "blind-spot-left" ? "✓ L CHECK" : "L MIRROR"}
              </span>
            </div>

            <div
              className={`pointer-events-none absolute top-[52px] right-[10px] z-10 h-[40px] w-[86px] rounded-xl border-2 shadow-[0_0_16px_rgba(0,0,0,0.75)] transition-colors sm:h-[56px] sm:w-[128px] ${
                headZone === "blind-spot-right"
                  ? "border-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.75)]"
                  : "border-slate-600/90"
              }`}
            >
              <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 rounded border border-slate-700 bg-slate-900/95 px-1.5 py-0.5 font-mono text-[8px] font-black tracking-widest text-sky-300">
                {headZone === "blind-spot-right" ? "✓ R CHECK" : "R MIRROR"}
              </span>
            </div>
          </>
        )}

        {/* Top-Right Gear & Traffic Light Pill */}
        <div className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1.5">
          {!isParkingScenario && runState === "running" && (
            <span
              className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1.5 font-mono text-[10px] font-black backdrop-blur ${
                tlState === "red"
                  ? "border-rose-400 bg-rose-950/90 text-rose-300"
                  : tlState === "amber"
                  ? "border-amber-400 bg-amber-950/90 text-amber-300"
                  : "border-emerald-400 bg-emerald-950/90 text-emerald-300"
              }`}
            >
              🚦 {tlState.toUpperCase()}
            </span>
          )}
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

        {/* Left-Hand Side Trainer (Practical) / Examiner (Exam) Order & Reminder Card */}
        {runState === "running" && (
          <div
            className={`driving-coach pointer-events-none absolute left-2.5 z-10 flex max-w-xs items-center gap-2 rounded-2xl border px-3 py-2 text-[11px] shadow-lg backdrop-blur sm:max-w-sm ${
              parkingSensor ? "bottom-14" : "bottom-2.5"
            } ${
              gameLevel === "beginner"
                ? "border-amber-300/50 bg-slate-950/90 text-amber-100"
                : "border-sky-400/50 bg-slate-950/90 text-sky-100"
            }`}
          >
            <span
              className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-black text-slate-950 ${
                gameLevel === "beginner" ? "bg-amber-400" : "bg-sky-400"
              }`}
            >
              {gameLevel === "beginner" ? "教練" : "考官"}
            </span>
            <div className="min-w-0">
              <div className="font-mono text-[9px] font-black uppercase tracking-wider opacity-80">
                {gameLevel === "beginner"
                  ? "Left-Seat Trainer · 教練提示"
                  : "Left-Seat Examiner · 考官指令"}
              </div>
              <p className="leading-snug font-semibold">
                {telemetry.statusHint}
              </p>
            </div>
          </div>
        )}

        {/* Live Australian Mini-Map & Route Radar (Shows Entire Map + Route to Go!) */}
        {!isParkingScenario && runState === "running" && (
          <div className="driving-route-map pointer-events-none absolute right-2.5 bottom-2.5 z-10 rounded-xl border border-slate-600/90 bg-slate-950/90 p-1.5 shadow-xl backdrop-blur">
            <div className="mb-0.5 flex items-center justify-between px-1 font-mono text-[8px] font-black text-sky-300">
              <span>AU ROUTE MAP</span>
              <span>GPS</span>
            </div>
            <svg
              viewBox="-92 -232 126 250"
              className="h-28 w-20 rounded-lg bg-emerald-950/80 sm:h-36 sm:w-24"
            >
              {/* Paved Australian Roads */}
              <rect x="-4.2" y="-112" width="8.4" height="126" fill="#334155" />
              <rect x="-86" y="-90" width="118" height="10" fill="#334155" />
              <circle cx="-76" cy="-85" r="11" fill="#334155" />
              <rect x="-42.2" y="-230" width="8.4" height="150" fill="#334155" />
              <circle cx="-38" cy="-135" r="13" fill="#334155" />
              <circle cx="-38" cy="-135" r="5" fill="#15803d" />

              {/* Highlighted Cyan Route to Go (Per Scenario Route!) */}
              <polyline
                points={
                  scenarioId === "suburban-stop"
                    ? "-1.8,0 -1.8,-87.2 22,-87.2"
                    : scenarioId === "roundabout" || scenarioId === "coastal-hills"
                    ? "-1.8,0 -1.8,-82.8 -39.8,-82.8 -39.8,-122 -47,-135 -39.8,-148 -39.8,-162"
                    : scenarioId === "school-merge" || scenarioId === "express-mock"
                    ? "-12,-82.8 -76,-82.8 -76,-87.2 -39.8,-87.2 -39.8,-122 -47,-135 -39.8,-148 -39.8,-220"
                    : "-1.8,0 -1.8,-82.8 -76,-82.8 -76,-87.2 -39.8,-87.2 -39.8,-122 -47,-135 -39.8,-148 -39.8,-220"
                }
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.4"
                strokeDasharray="4 3"
              />

              {/* Key Checkpoints & Scenario Finish Pin */}
              <circle cx="-1.8" cy="-45" r="2.6" fill="#ef4444" />
              <circle cx="-1.8" cy="-85" r="2.8" fill="#fbbf24" />
              <circle
                cx={scenarioId === "suburban-stop" ? 22 : -38}
                cy={
                  scenarioId === "suburban-stop"
                    ? -85
                    : scenarioId === "roundabout" || scenarioId === "coastal-hills"
                    ? -162
                    : -220
                }
                r="3.8"
                fill="#22c55e"
              />

              {/* Live Player Car Marker */}
              <circle
                cx={playerMapPos.x}
                cy={playerMapPos.z}
                r="4.2"
                fill="#facc15"
                stroke="#0f172a"
                strokeWidth="1.5"
              />
            </svg>
          </div>
        )}

        {/* Live Parking Sensor Radar HUD during Parking Exercises */}
        {parkingSensor && runState === "running" && (
          <div className="driving-parking-radar absolute bottom-2.5 left-2.5 z-10 rounded-xl border border-slate-700 bg-slate-950/90 px-3 py-2 text-[11px] backdrop-blur">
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

        {/* Interactive Pause-and-Teach Coaching Card (邊玩邊停教學) */}
        {activeTutorial && runState === "running" && (
          <div className="driving-tutorial-overlay absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-[2px]">
            <div className="w-full max-w-md rounded-2xl border-2 border-amber-400 bg-slate-900/95 p-4 text-left shadow-2xl">
              <span className="inline-block rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 font-mono text-[10px] font-black text-amber-300">
                {activeTutorial.badge}
              </span>
              <h3 className="mt-2 text-base font-black text-white sm:text-lg">
                {activeTutorial.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                {activeTutorial.en}
              </p>
              <p className="mt-1.5 rounded-lg bg-slate-800/80 px-2.5 py-1.5 text-xs font-semibold leading-relaxed text-amber-200">
                {activeTutorial.zh}
              </p>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold text-emerald-300">
                  {activeTutorial.actionHint}
                </span>
                <Button variant="primary" size="sm" onClick={resumeTutorial}>
                  Continue · 繼續
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Real-Time Head-Movement Mirror & Blind-Spot Overlay (Combined with Keyboard) */}
        <HeadCamOverlay
          enabled={headCamEnabled}
          onPoseUpdate={handleHeadPoseUpdate}
          onZoneTriggered={handleHeadZoneTriggered}
        />

        {userPaused && runState === "running" && !activeTutorial && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-slate-950/75 p-4 text-center backdrop-blur-[2px]">
            <h3 className="text-xl font-black text-white">Game Paused</h3>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Button variant="primary" size="md" onClick={() => setUserPaused(false)}>
                <Play className="h-4 w-4" />
                Resume Drive
              </Button>
              <Button variant="secondary" size="md" onClick={stopGame}>
                <Square className="h-4 w-4" />
                Stop Game
              </Button>
            </div>
          </div>
        )}

        {runState === "ready" && (
          <div className="driving-start-overlay absolute inset-0 z-30 flex flex-col items-center justify-start overflow-y-auto bg-slate-950/85 p-4 text-center backdrop-blur-[2px] sm:justify-center sm:p-6">
            <span className="rounded-full border border-lplate/40 bg-lplate/15 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-lplate sm:text-[11px]">
              {scenarioMeta.badge} · 3D DRIVING LAB
            </span>
            <h2 className="mt-2 text-lg font-black text-white sm:text-2xl">
              {scenarioMeta.title}
            </h2>
            <p className="driving-start-description mt-1.5 max-w-md text-[11px] leading-relaxed text-slate-300 sm:text-xs">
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

            {/* 3D Scene Theme Selector */}
            <div className="mt-2.5 inline-flex flex-wrap justify-center gap-1 rounded-xl border border-slate-700 bg-slate-900/90 p-1">
              {(
                [
                  { id: "sunset", label: "🌅 Sunset" },
                  { id: "day", label: "☀️ Daylight" },
                  { id: "night", label: "🌙 Night" },
                  { id: "rain", label: "🌧️ Rainy" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSceneTheme(t.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition-all ${
                    sceneTheme === t.id
                      ? "bg-sky-500 text-slate-950 shadow"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2.5">
              <Button
                variant="primary"
                size="md"
                onClick={startDrive}
              >
                <Play className="h-4 w-4" />
                Start 3D Drive
              </Button>
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  setHeadCamEnabled(true);
                  startDrive();
                }}
              >
                <Eye className="h-4 w-4" />
                Start + Head Movement Cam
              </Button>
            </div>
            <p className="driving-mobile-help mt-3 text-xs text-slate-300">Hold GAS with your right thumb and steer with your left. Tap D / R to change gear. Release the pedals to slow down.</p>
            <p className="driving-keyboard-help mt-3 font-mono text-[10px] text-slate-400 sm:text-[11px]">
              W/S/A/D = Drive · Q/E = Turn Signals · M/H or Head Cam = Mirror &amp; Blind-Spot Checks · R = Gear · C = View
            </p>
          </div>
        )}
        {immersive && (runState === "passed" || runState === "failed") && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-slate-950/85 p-4 text-center">
            <h2 className="text-2xl font-black text-white">{runState === "passed" ? "Drive complete" : "Try again"}</h2>
            <p className="text-slate-200">Score: {snapshot.overallScore} / 100</p>
            <div className="flex gap-3"><Button onClick={() => resetWorld(true)}>Drive again</Button><Button variant="secondary" onClick={toggleImmersive}>View results</Button></div>
          </div>
        )}
      </div>

      {/* Mobile & Desktop 3D Controls: Left, Right, Stop, Gas, Gear D/R, Restart */}
      <div className="driving-desktop-controls flex flex-wrap items-center gap-2 rounded-2xl border border-slate-800 bg-road-card p-2.5">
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
          onClick={() => toggleIndicator("left")}
          title="Left Turn Signal (Q)"
          className={`flex h-14 px-2.5 flex-shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-black sm:h-12 ${
            activeIndicator === "left"
              ? "border-amber-400 bg-amber-400 text-slate-950 animate-pulse"
              : "border-slate-700 bg-slate-900 text-amber-300"
          }`}
        >
          ◀ Q
        </button>

        <button
          type="button"
          onClick={() => toggleIndicator("right")}
          title="Right Turn Signal (E)"
          className={`flex h-14 px-2.5 flex-shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-black sm:h-12 ${
            activeIndicator === "right"
              ? "border-amber-400 bg-amber-400 text-slate-950 animate-pulse"
              : "border-slate-700 bg-slate-900 text-amber-300"
          }`}
        >
          E ▶
        </button>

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
