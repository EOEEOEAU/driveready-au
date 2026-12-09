"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Square,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import {
  HPT_SCENARIOS,
  HptScenarioId,
  PDA_ITEMS,
  PdaSnapshot,
} from "@/lib/pdaScoring";
import { Button } from "@/components/ui/Button";
import { DrivingSoundEngine } from "@/lib/simAudio";

type HptActionType = "stop" | "turn";

interface HazardDefinition {
  id: string;
  name: string;
  actionType: HptActionType;
  promptLabel: string;
  cueDescription: string;
  triggerM: number; // distance where scenario cue begins
  lightRedSec?: number; // seconds traffic light stays RED before turning GREEN
  safeStartSec: number; // for "stop": 0; for "turn": seconds after triggerM when oncoming gap becomes safe
  actorM: number; // world longitudinal position (m) of the hazard
  kind:
    | "reversing-suv"
    | "bus-pedestrian"
    | "dooring-cyclist"
    | "braking-lead"
    | "right-turner"
    | "merging-ute"
    | "safe-turn-gap"
    | "traffic-light-turn"
    | "kerb-pullout"
    | "dusk-pedestrian";
}

interface HazardResult {
  id: string;
  name: string;
  actionType: HptActionType;
  cueDescription: string;
  rating: "OPTIMAL" | "GOOD" | "FAIR" | "LATE" | "MISSED";
  reactionSec: number | null;
  points: number;
}

interface HazardCanvasProps {
  scenarioId: HptScenarioId;
  onComplete: (result: {
    scenarioId: HptScenarioId;
    scenarioTitle: string;
    snapshot: PdaSnapshot;
    durationSeconds: number;
  }) => void;
  onNextScenario: () => void;
}

function getHazardsForScenario(id: HptScenarioId): HazardDefinition[] {
  if (id === "hpt-suburban") {
    return [
      {
        id: "h1",
        name: "Reversing Driveway SUV",
        actionType: "stop",
        promptLabel: "CLICK / SPACE TO BRAKE WHEN HAZARD DEVELOPS",
        cueDescription:
          "White reverse lights illuminated on the left driveway SUV before it began reversing into your lane.",
        triggerM: 55,
        safeStartSec: 0,
        actorM: 108,
        kind: "reversing-suv",
      },
      {
        id: "h2",
        name: "Traffic Light Right-Turn Gap Estimation",
        actionType: "turn",
        promptLabel: "WAIT AT RED LIGHT & ESTIMATE ONCOMING GAP — CLICK WHEN SAFE TO TURN",
        cueDescription:
          "You waited for the Red Traffic Light to turn Green and judged the oncoming car gap time safely.",
        triggerM: 185,
        lightRedSec: 1.6,
        safeStartSec: 2.8,
        actorM: 215,
        kind: "traffic-light-turn",
      },
      {
        id: "h3",
        name: "Opening Car Door + Swerving Cyclist",
        actionType: "stop",
        promptLabel: "CLICK / SPACE TO BRAKE WHEN HAZARD DEVELOPS",
        cueDescription:
          "A parked kerbside car swung its door open, forcing the cyclist ahead to swerve right into your path.",
        triggerM: 315,
        safeStartSec: 0,
        actorM: 368,
        kind: "dooring-cyclist",
      },
    ];
  }
  if (id === "hpt-school") {
    return [
      {
        id: "s1",
        name: "Child Stepping Out Behind School Bus",
        actionType: "stop",
        promptLabel: "CLICK / SPACE TO SLOW DOWN FOR SCHOOL BUS HAZARD",
        cueDescription:
          "Amber school-bus warning lights flashed as a child stepped out in the 40 km/h School Zone.",
        triggerM: 55,
        safeStartSec: 0,
        actorM: 105,
        kind: "bus-pedestrian",
      },
      {
        id: "s2",
        name: "Safe Gap to Enter Roundabout",
        actionType: "turn",
        promptLabel: "GIVE WAY TO RIGHT TRAFFIC — CLICK WHEN SAFE TO ENTER",
        cueDescription:
          "You yielded to circulating traffic from your right and entered the roundabout only once the gap was safe.",
        triggerM: 180,
        safeStartSec: 2.4,
        actorM: 228,
        kind: "safe-turn-gap",
      },
      {
        id: "s3",
        name: "Parked Car Pulling Out From School Kerb",
        actionType: "stop",
        promptLabel: "CLICK / SPACE TO BRAKE AS PARKED CAR INDICATES & PULLS OUT",
        cueDescription:
          "A green sedan parked along the school kerb flashed its right indicator and pulled out into your lane.",
        triggerM: 305,
        safeStartSec: 0,
        actorM: 355,
        kind: "kerb-pullout",
      },
    ];
  }
  if (id === "hpt-wet") {
    return [
      {
        id: "w1",
        name: "Sudden Braking in Wet Spray",
        actionType: "stop",
        promptLabel: "CLICK / SPACE TO BRAKE EARLY ON WET ROAD",
        cueDescription:
          "Red brake lights flared ahead on the rain-slicked arterial road requiring early braking.",
        triggerM: 58,
        safeStartSec: 0,
        actorM: 112,
        kind: "braking-lead",
      },
      {
        id: "w2",
        name: "Safe Gap to Overtake Stopped Vehicle",
        actionType: "turn",
        promptLabel: "WAIT FOR ONCOMING CAR — CLICK WHEN SAFE TO OVERTAKE",
        cueDescription:
          "You held back behind the hazard until the oncoming lane cleared before safely overtaking.",
        triggerM: 190,
        safeStartSec: 2.5,
        actorM: 242,
        kind: "safe-turn-gap",
      },
      {
        id: "w3",
        name: "Wet-Road Slip-Lane Ute Cut-In",
        actionType: "stop",
        promptLabel: "CLICK / SPACE TO BRAKE FOR MERGING UTE",
        cueDescription:
          "An orange ute accelerated out of the left slip lane into your wet-weather braking zone.",
        triggerM: 320,
        safeStartSec: 0,
        actorM: 375,
        kind: "merging-ute",
      },
    ];
  }
  return [
    {
      id: "d1",
      name: "Oncoming Car Turning Right Across Your Path",
      actionType: "stop",
      promptLabel: "CLICK / SPACE TO BRAKE — ONCOMING CAR TURNING ACROSS PATH",
      cueDescription:
        "An oncoming sedan flashed its right indicator at the unlit dusk junction and turned directly across your lane.",
      triggerM: 58,
      safeStartSec: 0,
      actorM: 110,
      kind: "right-turner",
    },
    {
      id: "d2",
      name: "Dusk Traffic Light & Headlight Gap Estimation",
      actionType: "turn",
      promptLabel: "WAIT FOR GREEN LIGHT & ESTIMATE HEADLIGHT GAP — CLICK WHEN SAFE",
      cueDescription:
        "You waited for Green at the dusk crossroads and estimated the oncoming headlight gap time accurately.",
      triggerM: 185,
      lightRedSec: 1.8,
      safeStartSec: 3.0,
      actorM: 215,
      kind: "traffic-light-turn",
    },
    {
      id: "d3",
      name: "Pedestrian Crossing in Dim Dusk Light",
      actionType: "stop",
      promptLabel: "CLICK / SPACE TO BRAKE FOR DUSK PEDESTRIAN",
      cueDescription:
        "A runner in dark clothing stepped onto the dusk highway crossing under the streetlamps.",
      triggerM: 315,
      safeStartSec: 0,
      actorM: 368,
      kind: "dusk-pedestrian",
    },
  ];
}

type HazardKind = HazardDefinition["kind"];

const HAZARD_TEMPLATES: Record<
  HazardKind,
  {
    name: string;
    actionType: HptActionType;
    promptLabel: string;
    cueDescription: string;
    lightRedSec?: number;
    safeStartSec: number;
  }
> = {
  "reversing-suv": {
    name: "Reversing Driveway SUV",
    actionType: "stop",
    promptLabel: "CLICK / SPACE TO BRAKE FOR REVERSING VEHICLE",
    cueDescription: "White reverse lights illuminated before the vehicle backed out into your lane.",
    safeStartSec: 0,
  },
  "bus-pedestrian": {
    name: "Pedestrian Stepping Past Stopped Bus",
    actionType: "stop",
    promptLabel: "CLICK / SPACE TO SLOW FOR PEDESTRIAN NEAR BUS",
    cueDescription: "Hazard lights flashed on the stopped bus as a pedestrian stepped into your lane.",
    safeStartSec: 0,
  },
  "dooring-cyclist": {
    name: "Opening Car Door & Swerving Cyclist",
    actionType: "stop",
    promptLabel: "CLICK / SPACE TO BRAKE FOR SWERVING CYCLIST",
    cueDescription: "A kerbside driver door swung open, forcing the cyclist to swerve right.",
    safeStartSec: 0,
  },
  "braking-lead": {
    name: "Sudden Braking Lead Vehicle",
    actionType: "stop",
    promptLabel: "CLICK / SPACE TO BRAKE FOR SLOWING TRAFFIC",
    cueDescription: "Red brake lights flared suddenly on the vehicle directly ahead.",
    safeStartSec: 0,
  },
  "right-turner": {
    name: "Oncoming Car Turning Across Path",
    actionType: "stop",
    promptLabel: "CLICK / SPACE TO BRAKE FOR TURNING ONCOMING CAR",
    cueDescription: "An oncoming car indicated right and turned directly across your lane.",
    safeStartSec: 0,
  },
  "merging-ute": {
    name: "Slip-Lane Merging Ute Cut-In",
    actionType: "stop",
    promptLabel: "CLICK / SPACE TO BRAKE FOR MERGING UTE",
    cueDescription: "An orange ute accelerated out of the left slip lane into your path.",
    safeStartSec: 0,
  },
  "safe-turn-gap": {
    name: "Give-Way / Overtake Gap Estimation",
    actionType: "turn",
    promptLabel: "WAIT FOR ONCOMING TRAFFIC — CLICK WHEN GAP IS SAFE",
    cueDescription: "You held back until the oncoming lane cleared before proceeding safely.",
    safeStartSec: 2.5,
  },
  "traffic-light-turn": {
    name: "Traffic Light & Right-Turn Gap Check",
    actionType: "turn",
    promptLabel: "WAIT FOR GREEN LIGHT & ONCOMING GAP — CLICK WHEN SAFE",
    cueDescription: "You waited for Green and judged the oncoming traffic gap accurately.",
    lightRedSec: 1.7,
    safeStartSec: 2.9,
  },
  "kerb-pullout": {
    name: "Kerbside Vehicle Pulling Out",
    actionType: "stop",
    promptLabel: "CLICK / SPACE TO BRAKE FOR PULLING-OUT CAR",
    cueDescription: "A parked car flashed its right indicator and pulled out from the kerb.",
    safeStartSec: 0,
  },
  "dusk-pedestrian": {
    name: "Low-Light Pedestrian Crossing",
    actionType: "stop",
    promptLabel: "CLICK / SPACE TO BRAKE FOR CROSSING PEDESTRIAN",
    cueDescription: "A pedestrian stepped onto the roadway in dim lighting conditions.",
    safeStartSec: 0,
  },
};

const EXTRA_HPT_COMBOS: Partial<Record<HptScenarioId, [HazardKind, HazardKind, HazardKind]>> = {
  "hpt-05": ["braking-lead", "traffic-light-turn", "bus-pedestrian"],
  "hpt-06": ["merging-ute", "safe-turn-gap", "braking-lead"],
  "hpt-07": ["reversing-suv", "traffic-light-turn", "dusk-pedestrian"],
  "hpt-08": ["reversing-suv", "kerb-pullout", "bus-pedestrian"],
  "hpt-09": ["dooring-cyclist", "safe-turn-gap", "right-turner"],
  "hpt-10": ["safe-turn-gap", "kerb-pullout", "braking-lead"],
  "hpt-11": ["braking-lead", "safe-turn-gap", "merging-ute"],
  "hpt-12": ["right-turner", "traffic-light-turn", "braking-lead"],
  "hpt-13": ["bus-pedestrian", "safe-turn-gap", "kerb-pullout"],
  "hpt-14": ["dusk-pedestrian", "traffic-light-turn", "right-turner"],
  "hpt-15": ["dooring-cyclist", "reversing-suv", "kerb-pullout"],
  "hpt-16": ["bus-pedestrian", "kerb-pullout", "safe-turn-gap"],
  "hpt-17": ["traffic-light-turn", "right-turner", "braking-lead"],
  "hpt-18": ["safe-turn-gap", "kerb-pullout", "dusk-pedestrian"],
  "hpt-19": ["bus-pedestrian", "merging-ute", "braking-lead"],
  "hpt-20": ["right-turner", "traffic-light-turn", "dooring-cyclist"],
};

function getResolvedHazards(id: HptScenarioId): HazardDefinition[] {
  const combo = EXTRA_HPT_COMBOS[id];
  if (!combo) return getHazardsForScenario(id);
  const triggers = [56, 184, 312];
  const actors = [108, 218, 366];
  return combo.map((kind, idx) => {
    const tpl = HAZARD_TEMPLATES[kind];
    return {
      id: `${id}-${idx + 1}`,
      name: tpl.name,
      actionType: tpl.actionType,
      promptLabel: tpl.promptLabel,
      cueDescription: tpl.cueDescription,
      triggerM: triggers[idx],
      lightRedSec: tpl.lightRedSec,
      safeStartSec: tpl.safeStartSec,
      actorM: actors[idx],
      kind,
    };
  });
}

function buildHpt3DCar(colorHex: number, isBus = false): {
  group: THREE.Group;
  brakeMat: THREE.MeshBasicMaterial;
  reverseMat: THREE.MeshBasicMaterial;
  hazardMat: THREE.MeshBasicMaterial;
  doorPivot?: THREE.Group;
} {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    metalness: 0.5,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x090f1a,
    metalness: 0.2,
    roughness: 0.06,
    clearcoat: 1.0,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });

  const w = isBus ? 2.35 : 1.9;
  const l = isBus ? 7.6 : 4.35;

  if (isBus) {
    const busBody = new THREE.Mesh(new THREE.BoxGeometry(w, 2.35, l), bodyMat);
    busBody.position.y = 1.5;
    busBody.castShadow = true;
    group.add(busBody);
    const busWin = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.8, l * 0.86), glassMat);
    busWin.position.y = 1.95;
    group.add(busWin);
  } else {
    const shape = new THREE.Shape();
    shape.moveTo(-2.1, 0.3);
    shape.quadraticCurveTo(-2.18, 0.54, -1.98, 0.7);
    shape.bezierCurveTo(-1.65, 0.8, -1.25, 0.86, -1.0, 0.9);
    shape.bezierCurveTo(-0.78, 1.2, -0.58, 1.4, -0.34, 1.44);
    shape.bezierCurveTo(0.08, 1.46, 0.45, 1.45, 0.72, 1.4);
    shape.bezierCurveTo(1.12, 1.3, 1.44, 1.04, 1.72, 0.94);
    shape.quadraticCurveTo(2.1, 0.9, 2.15, 0.62);
    shape.lineTo(2.08, 0.3);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: w * 0.9,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.05,
      bevelSegments: 3,
      curveSegments: 14,
    });
    geo.translate(0, 0, -(w * 0.45));
    geo.rotateY(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, bodyMat);
    mesh.castShadow = true;
    group.add(mesh);

    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.85, 0.06, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 })
    );
    wing.position.set(0, 1.06, l * 0.44);
    group.add(wing);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.36, 1.5), glassMat);
    glass.position.set(0, 1.15, 0.14);
    group.add(glass);
  }

  // Wheels + Alloy Rims (Mario-Kart style)
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.25 });
  for (const [wx, wz] of [
    [-w * 0.48, -l * 0.32],
    [w * 0.48, -l * 0.32],
    [-w * 0.48, l * 0.32],
    [w * 0.48, l * 0.32],
  ]) {
    const wm = new THREE.Mesh(wheelGeo, tireMat);
    wm.position.set(wx, 0.36, wz);
    wm.castShadow = true;
    const rm = new THREE.Mesh(rimGeo, rimMat);
    rm.position.set(wx, 0.36, wz);
    group.add(wm, rm);
  }

  // Headlights (-Z)
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  for (const hx of [-w * 0.34, w * 0.34]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), headMat);
    hl.position.set(hx, 0.68, -l / 2 - 0.03);
    group.add(hl);
  }

  // Brake, Reverse & Hazard Lamps (+Z)
  const brakeMat = new THREE.MeshBasicMaterial({ color: 0x7f1d1d });
  const reverseMat = new THREE.MeshBasicMaterial({ color: 0x475569 });
  const hazardMat = new THREE.MeshBasicMaterial({ color: 0x451a03 });
  for (const sx of [-w * 0.34, w * 0.34]) {
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.08), brakeMat);
    bl.position.set(sx, 0.74, l / 2 + 0.03);
    const rl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.085), reverseMat);
    rl.position.set(sx * 0.55, 0.74, l / 2 + 0.032);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.09), hazardMat);
    hl.position.set(sx * 1.25, 0.74, l / 2 + 0.035);
    group.add(bl, rl, hl);
  }

  // Optional swing-open right door (for dooring-cyclist)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(w * 0.48, 0.7, -0.4);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.95), bodyMat);
  doorPanel.position.set(0, 0, 0.45);
  doorPivot.add(doorPanel);
  group.add(doorPivot);

  return { group, brakeMat, reverseMat, hazardMat, doorPivot };
}

function buildHptPerson(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.2, 0.62, 6, 10),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45 })
  );
  body.position.y = 0.68;
  body.castShadow = true;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 14, 14),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.4 })
  );
  head.position.y = 1.38;
  head.castShadow = true;
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35 })
  );
  cap.position.y = 1.43;
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.04, 0.16),
    new THREE.MeshStandardMaterial({ color: colorHex })
  );
  visor.position.set(0, 1.44, 0.2);
  g.add(body, head, cap, visor);
  return g;
}

export function HazardCanvas({
  scenarioId,
  onComplete,
  onNextScenario,
}: HazardCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const soundRef = useRef<DrivingSoundEngine>(new DrivingSoundEngine());
  const scenarioMeta =
    HPT_SCENARIOS.find((s) => s.id === scenarioId) ?? HPT_SCENARIOS[0];
  const hazards = useMemo(() => getResolvedHazards(scenarioId), [scenarioId]);

  const [phase, setPhase] = useState<"ready" | "running" | "finished">("ready");
  const phaseRef = useRef<"ready" | "running" | "finished">("ready");
  const [userPaused, setUserPaused] = useState(false);
  const userPausedRef = useRef(false);
  const [elapsedHudSec, setElapsedHudSec] = useState(0);
  const [muted, setMuted] = useState(false);

  const [results, setResults] = useState<HazardResult[]>([]);
  const [falseAlarms, setFalseAlarms] = useState(0);
  const [activePrompt, setActivePrompt] = useState<string>(
    "WATCH THE 3D ROAD — CLICK / SPACE WHEN A HAZARD DEVELOPS OR WHEN SAFE TO TURN"
  );
  const [activeActionType, setActiveActionType] = useState<HptActionType>("stop");
  const [hudBanner, setHudBanner] = useState<{
    text: string;
    tone: "green" | "yellow" | "red" | "neutral";
  }>({
    text: "Look out your 3D windscreen and press SPACE / Click / REACT for each Stop or Turn decision!",
    tone: "neutral",
  });
  const [hazardIndexHud, setHazardIndexHud] = useState(1);

  const simRef = useRef({
    distM: 0,
    speedKmh: scenarioMeta.speedKmh,
    brakingTimer: 0,
    elapsedSec: 0,
    activeHazardIdx: 0,
    hazardActiveSec: 0,
    hazardTriggered: false,
    hazardResolved: false,
    cueSoundPlayed: false,
    collectedResults: [] as HazardResult[],
    falseAlarmsCount: 0,
    tapTimes: [] as number[],
    flashText: "",
    flashTimer: 0,
  });

  useEffect(() => {
    soundRef.current.setMuted(muted);
    if (!muted && phaseRef.current === "running") {
      soundRef.current.startEngine();
    }
  }, [muted]);

  useEffect(() => {
    const sfx = soundRef.current;
    return () => {
      sfx.stopEngine();
    };
  }, []);

  const resetTest = useCallback(
    (autoStart = false) => {
      const s = simRef.current;
      s.distM = 0;
      s.speedKmh = scenarioMeta.speedKmh;
      s.brakingTimer = 0;
      s.elapsedSec = 0;
      s.activeHazardIdx = 0;
      s.hazardActiveSec = 0;
      s.hazardTriggered = false;
      s.hazardResolved = false;
      s.cueSoundPlayed = false;
      s.collectedResults = [];
      s.falseAlarmsCount = 0;
      s.tapTimes = [];
      s.flashText = "";
      s.flashTimer = 0;

      if (autoStart) soundRef.current.startEngine();
      else soundRef.current.stopEngine();

      setResults([]);
      setFalseAlarms(0);
      setElapsedHudSec(0);
      setHazardIndexHud(1);
      userPausedRef.current = false;
      setUserPaused(false);
      setActiveActionType(hazards[0]?.actionType ?? "stop");
      setActivePrompt(
        hazards[0]?.promptLabel ??
          "WATCH THE 3D ROAD — CLICK / SPACE TO REACT"
      );
      setHudBanner({
        text: "Watch the 3D road through your windscreen. Test both STOP timing and SAFE TURN gaps!",
        tone: "neutral",
      });

      const nextPhase = autoStart ? "running" : "ready";
      phaseRef.current = nextPhase;
      setPhase(nextPhase);
    },
    [hazards, scenarioMeta.speedKmh]
  );

  useEffect(() => {
    resetTest(false);
  }, [resetTest]);

  const finishHpt = useCallback(() => {
    if (phaseRef.current !== "running") return;
    phaseRef.current = "finished";
    setPhase("finished");
    soundRef.current.stopEngine();

    const s = simRef.current;
    const rawPts = s.collectedResults.reduce((acc, r) => acc + r.points, 0);
    const penalty = Math.min(3, s.falseAlarmsCount);
    const finalPts = Math.max(0, rawPts - penalty);
    const pct = Math.round((finalPts / 15) * 100);
    const passed = finalPts >= 10;

    if (passed) soundRef.current.playPassFanfare();
    else soundRef.current.playCrashAlarm();

    setResults([...s.collectedResults]);
    setFalseAlarms(s.falseAlarmsCount);

    const snapshot: PdaSnapshot = {
      items: PDA_ITEMS.map((item) => ({
        item,
        score: item === "Responsiveness" ? pct : Math.min(100, pct + 10),
        faults: passed ? 0 : 1,
        criticalFaults: 0,
        status: passed ? "PASS" : "FAIL",
      })),
      overallScore: pct,
      passed,
      instantFailReason: passed
        ? null
        : `Scored ${finalPts}/15 (${pct}%) — minimum 10/15 required to pass HPT.`,
      events: s.collectedResults.map((r, idx) => ({
        timestampSec: Number(((idx + 1) * 6).toFixed(1)),
        item: "Responsiveness",
        severity:
          r.rating === "OPTIMAL" || r.rating === "GOOD"
            ? "info"
            : r.rating === "FAIR" || r.rating === "LATE"
            ? "minor"
            : "critical",
        message: `${r.name} (${r.actionType.toUpperCase()}): ${r.rating}${
          r.reactionSec !== null ? ` (${r.reactionSec.toFixed(2)}s)` : ""
        } — ${r.points}/5 pts`,
      })),
    };

    onComplete({
      scenarioId,
      scenarioTitle: scenarioMeta.title,
      snapshot,
      durationSeconds: Math.round(s.elapsedSec),
    });
  }, [onComplete, scenarioId, scenarioMeta.title]);

  const togglePause = useCallback(() => {
    if (phaseRef.current !== "running") return;
    setUserPaused((prev) => {
      const next = !prev;
      userPausedRef.current = next;
      if (next) soundRef.current.stopEngine();
      else if (!muted) soundRef.current.startEngine();
      return next;
    });
  }, [muted]);

  const stopHpt = useCallback(() => {
    resetTest(false);
  }, [resetTest]);

  const handleReact = useCallback(() => {
    if (phaseRef.current === "ready") {
      resetTest(true);
      return;
    }
    if (phaseRef.current !== "running" || userPausedRef.current) return;

    const s = simRef.current;
    const currentH = hazards[s.activeHazardIdx];
    if (!currentH) return;

    // Anti-spam / pattern-clicking check
    const nowMs = performance.now();
    s.tapTimes = s.tapTimes.filter((t) => nowMs - t < 2500);
    s.tapTimes.push(nowMs);
    if (s.tapTimes.length >= 4) {
      s.falseAlarmsCount += 1;
      setFalseAlarms(s.falseAlarmsCount);
      soundRef.current.playFalseAlarm();
      s.flashText = "⚠ PATTERN CLICKING DETECTED (-1 pt)";
      s.flashTimer = 1.5;
      setHudBanner({
        text: "Official HPT Rule: Rapid pattern-clicking is penalised. Wait for a real cue!",
        tone: "red",
      });
      return;
    }

    if (!s.hazardTriggered) {
      s.falseAlarmsCount += 1;
      setFalseAlarms(s.falseAlarmsCount);
      soundRef.current.playFalseAlarm();
      s.flashText = "⚠ TOO EARLY! (-1 pt false alarm)";
      s.flashTimer = 1.4;
      setHudBanner({
        text: "Too early! Wait until you reach the junction or see a developing hazard.",
        tone: "yellow",
      });
      return;
    }

    if (s.hazardResolved) return;

    // Traffic-light turn check: clicking while light is RED is a violation!
    if (
      currentH.kind === "traffic-light-turn" &&
      s.hazardActiveSec < (currentH.lightRedSec ?? 1.6)
    ) {
      s.falseAlarmsCount += 1;
      setFalseAlarms(s.falseAlarmsCount);
      soundRef.current.playHorn();
      soundRef.current.playFalseAlarm();
      s.flashText = "🚨 RED TRAFFIC LIGHT! WAIT FOR GREEN (-1 pt)";
      s.flashTimer = 1.6;
      setHudBanner({
        text: "Red light! Wait for the 3D traffic light to turn GREEN, then estimate the oncoming car gap.",
        tone: "red",
      });
      return;
    }

    // Turn-Gap decision: clicking while oncoming traffic hasn't cleared is UNSAFE!
    if (currentH.actionType === "turn" && s.hazardActiveSec < currentH.safeStartSec) {
      s.falseAlarmsCount += 1;
      setFalseAlarms(s.falseAlarmsCount);
      soundRef.current.playHorn();
      soundRef.current.playFalseAlarm();
      s.flashText = "🚨 UNSAFE GAP! ESTIMATE TIME BEFORE TURNING (-1 pt)";
      s.flashTimer = 1.6;
      setHudBanner({
        text: "Unsafe gap time (< 2.2s)! Wait for the oncoming car to pass before turning.",
        tone: "red",
      });
      return;
    }

    s.hazardResolved = true;
    if (currentH.actionType === "stop") {
      s.brakingTimer = 1.3;
      soundRef.current.playBrakeScreech(210);
    } else {
      soundRef.current.playIndicatorTick(true);
    }

    const rt = Math.max(0.05, s.hazardActiveSec - currentH.safeStartSec);
    let rating: HazardResult["rating"] = "OPTIMAL";
    let points = 5;

    if (rt <= 1.1) {
      rating = "OPTIMAL";
      points = 5;
      soundRef.current.playSuccessChime();
      s.flashText = `✓ 5/5 OPTIMAL ${currentH.actionType === "turn" ? "SAFE TURN" : "BRAKE"}! (${rt.toFixed(2)}s)`;
      setHudBanner({
        text: `5/5 Optimal! ${currentH.actionType === "turn" ? "Turned in the safe gap" : "Braked early"} (${rt.toFixed(2)}s).`,
        tone: "green",
      });
    } else if (rt <= 1.75) {
      rating = "GOOD";
      points = 4;
      soundRef.current.playSuccessChime();
      s.flashText = `✓ 4/5 GOOD TIMING! (${rt.toFixed(2)}s)`;
      setHudBanner({
        text: `4/5 Good timing (${rt.toFixed(2)}s) on "${currentH.name}".`,
        tone: "green",
      });
    } else if (rt <= 2.35) {
      rating = "FAIR";
      points = 3;
      soundRef.current.playCautionAlert();
      s.flashText = `⚠ 3/5 FAIR TIMING (${rt.toFixed(2)}s)`;
      setHudBanner({
        text: `3/5 Fair (${rt.toFixed(2)}s). React a little sooner next time.`,
        tone: "yellow",
      });
    } else {
      rating = "LATE";
      points = 2;
      soundRef.current.playCautionAlert();
      s.flashText = `⚠ 2/5 LATE (${rt.toFixed(2)}s)`;
      setHudBanner({
        text: `2/5 Late (${rt.toFixed(2)}s)! Watch earlier for "${currentH.name}".`,
        tone: "yellow",
      });
    }
    s.flashTimer = 2.0;

    s.collectedResults.push({
      id: currentH.id,
      name: currentH.name,
      actionType: currentH.actionType,
      cueDescription: currentH.cueDescription,
      rating,
      reactionSec: rt,
      points,
    });
    setResults([...s.collectedResults]);
  }, [hazards, resetTest]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "KeyS" || e.code === "ArrowDown") {
        e.preventDefault();
        if (!e.repeat) handleReact();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleReact]);

  // Real Three.js 3D WebGL HPT World Loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isDusk = scenarioMeta.lighting === "dusk";
    const isWet = scenarioId === "hpt-wet" || scenarioId === "hpt-11" || scenarioId === "hpt-18";
    const isSchool =
      scenarioId === "hpt-school" || scenarioId === "hpt-13" || scenarioId === "hpt-16";
    const isSuburban = !isDusk && !isWet && !isSchool;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(
      isDusk ? 0x1e1b4b : isWet ? 0x334155 : isSchool ? 0x93c5fd : 0x60a5fa
    );
    scene.fog = new THREE.FogExp2(
      isDusk ? 0x312e81 : isWet ? 0x475569 : 0xbae6fd,
      isWet ? 0.014 : isDusk ? 0.009 : 0.0055
    );

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 440;
    const camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 240);
    const rearCamera = new THREE.PerspectiveCamera(60, 2.8, 0.2, 160);
    const leftMirrorCamera = new THREE.PerspectiveCamera(66, 2.2, 0.2, 140);
    const rightMirrorCamera = new THREE.PerspectiveCamera(66, 2.2, 0.2, 140);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    // Lighting
    const hemi = new THREE.HemisphereLight(
      isDusk ? 0x475569 : 0xe0f2fe,
      isDusk ? 0x0f172a : 0x15803d,
      isDusk ? 0.65 : 0.95
    );
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(isDusk ? 0xfdba74 : 0xfff7ed, isDusk ? 0.85 : 1.5);
    sun.position.set(25, 45, 20);
    sun.castShadow = true;
    scene.add(sun);

    // Grass & Continuous Australian Road
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(300, 560),
      new THREE.MeshStandardMaterial({ color: isDusk ? 0x064e3b : 0x166534, roughness: 0.92 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(0, -0.02, -220);
    grass.receiveShadow = true;
    scene.add(grass);

    const roadMat = new THREE.MeshStandardMaterial({
      color: isWet ? 0x111827 : isDusk ? 0x1e293b : 0x334155,
      roughness: isWet ? 0.1 : 0.42,
      metalness: isWet ? 0.38 : 0.16,
    });
    const road = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 520), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -220);
    road.receiveShadow = true;
    scene.add(road);

    // Distinct centre line (Yellow for Wet Arterial, White Australian dashed for others)
    const lineMat = new THREE.MeshBasicMaterial({ color: isWet ? 0xfacc15 : 0xf8fafc });
    const kerbRedMat = new THREE.MeshStandardMaterial({ color: isSchool ? 0xfacc15 : 0xef4444, roughness: 0.45 });
    const kerbWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
    for (let z = 10; z >= -440; z -= 6) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 2.8), lineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.015, z);
      scene.add(dash);
    }
    let kerbIdx = 0;
    for (let z = 14; z >= -440; z -= 4) {
      const mat = kerbIdx % 2 === 0 ? kerbRedMat : kerbWhiteMat;
      for (const sx of [-4.6, 4.6]) {
        const kerb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 3.96), mat);
        kerb.position.set(sx, 0.08, z);
        scene.add(kerb);
      }
      kerbIdx += 1;
    }

    // Scenario-Specific Roadside World Props!
    if (isSuburban) {
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 });
      const roofMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 });
      for (let hz = -28; hz >= -380; hz -= 46) {
        for (const sx of [-13.5, 13.5]) {
          const house = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.4, 8.2), wallMat);
          house.position.set(sx, 1.7, hz);
          const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.2, 4), roofMat);
          roof.rotation.y = Math.PI / 4;
          roof.position.set(sx, 4.5, hz);
          scene.add(house, roof);
        }
      }
    } else if (isSchool) {
      const signPoleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8 });
      const signFaceMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const schoolWallMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.7 });
      for (const sz of [-35, -145]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), signPoleMat);
        pole.position.set(-5.2, 1.3, sz);
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 0.08), signFaceMat);
        plate.position.set(-5.2, 2.5, sz);
        scene.add(pole, plate);
      }
      for (let bz = -45; bz >= -340; bz -= 65) {
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(8, 4.2, 14), schoolWallMat);
        bldg.position.set(-14.5, 2.1, bz);
        scene.add(bldg);
      }
      const zebraMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
      for (let zx = -3.6; zx <= 3.6; zx += 0.9) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 2.6), zebraMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(zx, 0.018, -109.5);
        scene.add(stripe);
      }
    } else if (isWet) {
      const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.3 });
      for (const gx of [-5.1, 5.1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 460), railMat);
        rail.position.set(gx, 0.65, -210);
        scene.add(rail);
      }
    } else if (isDusk) {
      const lampPostMat = new THREE.MeshStandardMaterial({ color: 0x334155 });
      const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      for (let lz = -20; lz >= -400; lz -= 32) {
        for (const sx of [-5.2, 5.2]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.8, 8), lampPostMat);
          post.position.set(sx, 2.4, lz);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), bulbMat);
          bulb.position.set(sx > 0 ? sx - 0.6 : sx + 0.6, 4.8, lz);
          scene.add(post, bulb);
        }
      }
    }

    const rainDrops: THREE.Mesh[] = [];
    if (isWet) {
      const rainMat = new THREE.MeshBasicMaterial({
        color: 0xcbd5e1,
        transparent: true,
        opacity: 0.45,
      });
      const rainGeo = new THREE.BoxGeometry(0.02, 0.75, 0.02);
      for (let i = 0; i < 110; i++) {
        const drop = new THREE.Mesh(rainGeo, rainMat);
        drop.position.set(
          (Math.random() - 0.5) * 14,
          1.2 + Math.random() * 6,
          -Math.random() * 26
        );
        scene.add(drop);
        rainDrops.push(drop);
      }
    }

    // Mario-Kart Lollipop Trees, Toadstool Mushrooms & Drifting Clouds
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.7 });
    const leafMat = new THREE.MeshStandardMaterial({ color: isDusk ? 0x15803d : 0x22c55e, roughness: 0.5 });
    const mushStemMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 });
    const mushCapMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 });
    const spotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let z = -12; z >= -420; z -= 22) {
      for (const sx of [-7.8, 7.8]) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 3.0, 10), trunkMat);
        trunk.position.set(sx, 1.5, z);
        const crown = new THREE.Mesh(new THREE.SphereGeometry(1.75, 14, 12), leafMat);
        crown.position.set(sx, 3.95, z);
        crown.castShadow = true;
        scene.add(trunk, crown);

        // Spotted Toadstool Mushroom beside tree
        const mx = sx > 0 ? sx - 1.6 : sx + 1.6;
        const mStem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.65, 10), mushStemMat);
        mStem.position.set(mx, 0.32, z + 3);
        const mCap = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mushCapMat);
        mCap.position.set(mx, 0.65, z + 3);
        const spot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), spotMat);
        spot.position.set(mx, 1.15, z + 3);
        scene.add(mStem, mCap, spot);
      }
    }

    const cloudMat = new THREE.MeshBasicMaterial({ color: isDusk ? 0x475569 : 0xffffff, transparent: true, opacity: 0.8 });
    for (let cz = -30; cz >= -380; cz -= 55) {
      const cloud = new THREE.Mesh(new THREE.SphereGeometry(4.5, 10, 8), cloudMat);
      cloud.scale.set(2.2, 0.65, 1.1);
      cloud.position.set((cz % 110 === 0 ? -1 : 1) * 18, 22, cz);
      scene.add(cloud);
    }

    // Player Car Hood & Steering Wheel for Authentic 3D Cockpit Windscreen
    const playerHood = new THREE.Group();
    const hoodMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.34, 1.3),
      new THREE.MeshPhysicalMaterial({ color: 0xeab308, metalness: 0.45, clearcoat: 1.0 })
    );
    hoodMesh.position.set(0, 0.65, -1.4);
    const dashMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.22, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    dashMesh.position.set(0, 0.92, -0.72);
    const wheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.024, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0x1e293b })
    );
    wheel.position.set(0.42, 1.02, -0.4);
    wheel.rotation.x = -0.28;
    playerHood.add(hoodMesh, dashMesh, wheel);
    scene.add(playerHood);

    // Spawn 3D Hazard Actors for Each of the 3 HPT Situations
    const actors = hazards.map((h) => {
      if (h.kind === "reversing-suv") {
        const suv = buildHpt3DCar(0xe2e8f0);
        suv.group.position.set(-6.2, 0, -h.actorM);
        suv.group.rotation.y = -Math.PI / 2;
        scene.add(suv.group);
        return { h, car: suv };
      }
      if (h.kind === "bus-pedestrian") {
        const bus = buildHpt3DCar(0xfacc15, true);
        bus.group.position.set(-2.5, 0, -h.actorM);
        scene.add(bus.group);
        const ped = buildHptPerson(0xf97316);
        ped.position.set(-3.9, 0, -h.actorM - 4.8);
        scene.add(ped);
        return { h, car: bus, ped };
      }
      if (h.kind === "dooring-cyclist") {
        const parked = buildHpt3DCar(0x38bdf8);
        parked.group.position.set(-3.1, 0, -h.actorM);
        scene.add(parked.group);
        const cyc = buildHptPerson(0x22d3ee);
        cyc.position.set(-1.5, 0, -h.actorM + 9);
        scene.add(cyc);
        return { h, car: parked, ped: cyc };
      }
      if (h.kind === "safe-turn-gap" || h.kind === "traffic-light-turn") {
        // Crossroad intersection + oncoming cars for Turn & Gap-Time Estimation!
        const cross = new THREE.Mesh(new THREE.PlaneGeometry(60, 11.5), roadMat);
        cross.rotation.x = -Math.PI / 2;
        cross.position.set(0, 0.004, -h.actorM);
        scene.add(cross);

        if (isSchool && h.kind === "safe-turn-gap") {
          const island = new THREE.Mesh(
            new THREE.CylinderGeometry(3.4, 3.8, 0.45, 24),
            new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 })
          );
          island.position.set(0, 0.22, -h.actorM);
          const kerbRing = new THREE.Mesh(
            new THREE.TorusGeometry(3.6, 0.22, 8, 28),
            new THREE.MeshStandardMaterial({ color: 0xfacc15 })
          );
          kerbRing.rotation.x = Math.PI / 2;
          kerbRing.position.set(0, 0.14, -h.actorM);
          scene.add(island, kerbRing);
        }

        if (isWet && h.kind === "safe-turn-gap") {
          const stopped = buildHpt3DCar(0xf8fafc);
          stopped.group.position.set(-2.0, 0, -h.actorM + 10);
          stopped.hazardMat.color.setHex(0xfbbf24);
          scene.add(stopped.group);
        }

        const oncoming = buildHpt3DCar(0xec4899);
        oncoming.group.position.set(2.0, 0, -h.actorM - 34);
        oncoming.group.rotation.y = Math.PI;
        scene.add(oncoming.group);

        const oncoming2 = buildHpt3DCar(0x38bdf8);
        oncoming2.group.position.set(2.0, 0, -h.actorM - 95);
        oncoming2.group.rotation.y = Math.PI;
        scene.add(oncoming2.group);

        let tlRedMat: THREE.MeshBasicMaterial | undefined;
        let tlGreenMat: THREE.MeshBasicMaterial | undefined;
        if (h.kind === "traffic-light-turn") {
          const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.8, 10), poleMat);
          post.position.set(-4.6, 1.4, -h.actorM - 5.5);
          const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.5, 0.5), poleMat);
          box.position.set(-4.6, 2.55, -h.actorM - 5.5);
          tlRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
          tlGreenMat = new THREE.MeshBasicMaterial({ color: 0x052e16 });
          const rL = new THREE.Mesh(new THREE.CircleGeometry(0.24, 16), tlRedMat);
          rL.position.set(-4.6, 2.9, -h.actorM - 5.24);
          const gL = new THREE.Mesh(new THREE.CircleGeometry(0.24, 16), tlGreenMat);
          gL.position.set(-4.6, 2.2, -h.actorM - 5.24);
          scene.add(post, box, rL, gL);
        }
        return { h, car: oncoming, car2: oncoming2, tlRedMat, tlGreenMat };
      }
      if (h.kind === "kerb-pullout") {
        const pullCar = buildHpt3DCar(0x22c55e);
        pullCar.group.position.set(-3.6, 0, -h.actorM);
        scene.add(pullCar.group);
        return { h, car: pullCar };
      }
      if (h.kind === "right-turner") {
        const cross = new THREE.Mesh(new THREE.PlaneGeometry(52, 9.5), roadMat);
        cross.rotation.x = -Math.PI / 2;
        cross.position.set(0, 0.004, -h.actorM);
        scene.add(cross);
        const turner = buildHpt3DCar(0xa855f7);
        turner.group.position.set(2.0, 0, -h.actorM - 10);
        turner.group.rotation.y = Math.PI;
        scene.add(turner.group);
        return { h, car: turner };
      }
      if (h.kind === "dusk-pedestrian") {
        const runner = buildHptPerson(0x475569);
        runner.position.set(-4.2, 0, -h.actorM);
        scene.add(runner);
        return { h, ped: runner };
      }
      if (h.kind === "merging-ute") {
        const ute = buildHpt3DCar(0xf97316);
        ute.group.position.set(-5.4, 0, -h.actorM + 6);
        ute.group.rotation.y = -0.22;
        scene.add(ute.group);
        return { h, car: ute };
      }
      // braking-lead
      const lead = buildHpt3DCar(0x3b82f6);
      lead.group.position.set(-1.9, 0, -h.actorM);
      scene.add(lead.group);
      return { h, car: lead };
    });

    let rafId = 0;
    let lastTime = performance.now();
    let lastHudSec = -1;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const s = simRef.current;

      if (phaseRef.current === "running" && !userPausedRef.current) {
        s.elapsedSec += dt;
        const roundedTenth = Math.floor(s.elapsedSec * 10);
        if (roundedTenth !== lastHudSec) {
          lastHudSec = roundedTenth;
          setElapsedHudSec(s.elapsedSec);
        }
        if (s.flashTimer > 0) s.flashTimer = Math.max(0, s.flashTimer - dt);

        const currentH = hazards[s.activeHazardIdx];
        const isWaitingTurn =
          currentH &&
          currentH.actionType === "turn" &&
          s.hazardTriggered &&
          !s.hazardResolved;

        if (isWaitingTurn) {
          s.speedKmh = Math.max(0, s.speedKmh - 60 * dt);
        } else if (s.brakingTimer > 0) {
          s.brakingTimer = Math.max(0, s.brakingTimer - dt);
          s.speedKmh = Math.max(12, s.speedKmh - 55 * dt);
        } else {
          s.speedKmh = Math.min(scenarioMeta.speedKmh, s.speedKmh + 28 * dt);
        }

        const speedMs = (s.speedKmh / 3.6) * 1.25;
        s.distM += speedMs * dt;
        soundRef.current.updateEngine(s.speedKmh);

        if (currentH) {
          if (!s.hazardTriggered && s.distM >= currentH.triggerM) {
            s.hazardTriggered = true;
            s.hazardActiveSec = 0;
            s.cueSoundPlayed = false;
            setActiveActionType(currentH.actionType);
            setActivePrompt(currentH.promptLabel);
          }

          if (s.hazardTriggered) {
            if (!s.cueSoundPlayed) {
              s.cueSoundPlayed = true;
              if (currentH.kind === "reversing-suv") soundRef.current.playReverseBeep();
              else if (currentH.actionType === "turn") soundRef.current.playIndicatorTick(true);
              else soundRef.current.playCautionAlert();
            }
            s.hazardActiveSec += dt;

            // Animate active 3D hazard actor!
            const act = actors[s.activeHazardIdx];
            if (act) {
              if (currentH.kind === "reversing-suv" && act.car) {
                act.car.reverseMat.color.setHex(0xffffff);
                act.car.group.position.x = -6.2 + Math.min(4.2, s.hazardActiveSec * 1.8);
              } else if (currentH.kind === "bus-pedestrian" && act.car && act.ped) {
                const blink = Math.floor(s.elapsedSec * 5) % 2 === 0;
                act.car.hazardMat.color.setHex(blink ? 0xfbbf24 : 0x451a03);
                act.ped.position.x = -3.9 + Math.min(2.4, s.hazardActiveSec * 1.2);
              } else if (currentH.kind === "dooring-cyclist" && act.car && act.ped) {
                if (act.car.doorPivot) {
                  act.car.doorPivot.rotation.y = Math.min(1.0, s.hazardActiveSec * 1.6);
                }
                act.ped.position.x = -1.5 + Math.min(0.8, s.hazardActiveSec * 0.45);
                act.ped.position.z = -currentH.actorM + 9 - s.hazardActiveSec * 4.5;
              } else if (currentH.kind === "braking-lead" && act.car) {
                act.car.brakeMat.color.setHex(0xff2a55);
              } else if (currentH.kind === "kerb-pullout" && act.car) {
                const blink = Math.floor(s.elapsedSec * 6) % 2 === 0;
                act.car.hazardMat.color.setHex(blink ? 0xfbbf24 : 0x451a03);
                act.car.group.position.x = -3.6 + Math.min(1.8, s.hazardActiveSec * 0.9);
                act.car.group.rotation.y = -Math.min(0.28, s.hazardActiveSec * 0.16);
              } else if (currentH.kind === "right-turner" && act.car) {
                const blink = Math.floor(s.elapsedSec * 6) % 2 === 0;
                act.car.hazardMat.color.setHex(blink ? 0xfbbf24 : 0x451a03);
                act.car.group.position.x = 2.0 - Math.min(4.8, s.hazardActiveSec * 2.2);
                act.car.group.position.z = -currentH.actorM - 10 + Math.min(8.5, s.hazardActiveSec * 3.8);
                act.car.group.rotation.y = Math.PI + Math.min(1.1, s.hazardActiveSec * 0.55);
              } else if (currentH.kind === "dusk-pedestrian" && act.ped) {
                act.ped.position.x = -4.2 + Math.min(2.8, s.hazardActiveSec * 1.35);
              } else if (currentH.kind === "merging-ute" && act.car) {
                act.car.group.position.x = -5.4 + Math.min(3.5, s.hazardActiveSec * 1.7);
                act.car.group.position.z -= 7.5 * dt;
              } else if (
                (currentH.kind === "safe-turn-gap" ||
                  currentH.kind === "traffic-light-turn") &&
                act.car
              ) {
                act.car.group.position.z =
                  -currentH.actorM - 34 + s.hazardActiveSec * 15.5;
                if (act.car2) {
                  act.car2.group.position.z =
                    -currentH.actorM - 95 + s.hazardActiveSec * 13.5;
                }
                if (act.tlRedMat && act.tlGreenMat) {
                  const isGreen = s.hazardActiveSec >= (currentH.lightRedSec ?? 1.6);
                  act.tlRedMat.color.setHex(isGreen ? 0x450a0a : 0xef4444);
                  act.tlGreenMat.color.setHex(isGreen ? 0x22c55e : 0x052e16);
                }
              }
            }

            const missWindow = currentH.actionType === "turn" ? currentH.safeStartSec + 2.95 : 2.95;
            if (!s.hazardResolved && s.hazardActiveSec >= missWindow) {
              s.hazardResolved = true;
              s.brakingTimer = 0.8;
              soundRef.current.playCrashAlarm();
              s.flashText =
                currentH.actionType === "turn"
                  ? "🚨 MISSED SAFE TURN GAP! (0/5)"
                  : "🚨 MISSED HAZARD! (0/5) — EMERGENCY BRAKE!";
              s.flashTimer = 2.0;
              s.collectedResults.push({
                id: currentH.id,
                name: currentH.name,
                actionType: currentH.actionType,
                cueDescription: currentH.cueDescription,
                rating: "MISSED",
                reactionSec: null,
                points: 0,
              });
              setResults([...s.collectedResults]);
              setHudBanner({
                text: `Missed "${currentH.name}"! ${currentH.cueDescription}`,
                tone: "red",
              });
            }

            if (s.hazardResolved && (currentH.actionType === "turn" || s.distM >= currentH.actorM + 10)) {
              s.activeHazardIdx += 1;
              s.hazardTriggered = false;
              s.hazardResolved = false;
              s.hazardActiveSec = 0;
              if (s.activeHazardIdx >= hazards.length) {
                finishHpt();
              } else {
                const nextH = hazards[s.activeHazardIdx];
                setHazardIndexHud(s.activeHazardIdx + 1);
                setActiveActionType(nextH.actionType);
                setActivePrompt(nextH.promptLabel);
              }
            }
          }
        }
      }

      const pz = -s.distM;
      playerHood.position.set(-1.9, 0, pz);
      if (rainDrops.length > 0 && phaseRef.current === "running" && !userPausedRef.current) {
        for (const drop of rainDrops) {
          drop.position.y -= 18 * dt;
          if (drop.position.y < 0.2) {
            drop.position.y = 6.8;
            drop.position.z = pz - 1 - Math.random() * 24;
          }
        }
      }
      camera.position.set(-1.48, 1.28, pz + 0.05);
      camera.lookAt(-1.9, 1.12, pz - 18);

      const viewW = renderer.domElement.clientWidth || width;
      const viewH = renderer.domElement.clientHeight || height;
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, viewW, viewH);
      renderer.render(scene, camera);

      // Top-Center Live Rear-View Mirror + Left & Right Side Mirrors (synced with 3D Sim)
      const mw = viewW >= 640 ? 200 : 128;
      const mh = viewW >= 640 ? 64 : 44;
      const mx = Math.round((viewW - mw) / 2);
      const my = viewH - mh - 10;
      rearCamera.position.set(-1.9, 1.45, pz + 1.1);
      rearCamera.lookAt(-1.9, 1.05, pz + 24);
      rearCamera.aspect = mw / mh;
      rearCamera.updateProjectionMatrix();
      renderer.setScissorTest(true);
      renderer.setViewport(mx, my, mw, mh);
      renderer.setScissor(mx, my, mw, mh);
      renderer.clearDepth();
      renderer.render(scene, rearCamera);

      const sideW = viewW >= 640 ? 128 : 86;
      const sideH = viewW >= 640 ? 56 : 40;
      const sideY = viewH - sideH - 52;

      leftMirrorCamera.position.set(-2.95, 1.15, pz - 0.15);
      leftMirrorCamera.lookAt(-3.6, 0.9, pz + 20);
      leftMirrorCamera.aspect = sideW / sideH;
      leftMirrorCamera.updateProjectionMatrix();
      renderer.setViewport(12, sideY, sideW, sideH);
      renderer.setScissor(12, sideY, sideW, sideH);
      renderer.clearDepth();
      renderer.render(scene, leftMirrorCamera);

      rightMirrorCamera.position.set(-0.85, 1.15, pz - 0.15);
      rightMirrorCamera.lookAt(-0.1, 0.9, pz + 20);
      rightMirrorCamera.aspect = sideW / sideH;
      rightMirrorCamera.updateProjectionMatrix();
      renderer.setViewport(viewW - sideW - 12, sideY, sideW, sideH);
      renderer.setScissor(viewW - sideW - 12, sideY, sideW, sideH);
      renderer.clearDepth();
      renderer.render(scene, rightMirrorCamera);

      renderer.setScissorTest(false);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [finishHpt, hazards, scenarioId, scenarioMeta.lighting, scenarioMeta.speedKmh]);

  const totalPts = results.reduce((a, r) => a + r.points, 0);
  const netPts = Math.max(0, totalPts - Math.min(3, falseAlarms));
  const pct = Math.round((netPts / 15) * 100);
  const passed = netPts >= 10;

  return (
    <div className="space-y-3">
      {/* Top HPT Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-road-card px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-lplate text-slate-950 font-black">
            <Eye className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {scenarioMeta.title}
            </p>
            <p className="text-sm font-black text-white">
              3D HPT Clip {Math.min(hazardIndexHud, hazards.length)} of{" "}
              {hazards.length} ·{" "}
              <span
                className={
                  activeActionType === "turn" ? "text-sky-300" : "text-lplate"
                }
              >
                {activeActionType === "turn"
                  ? "SAFE TURN TIMING"
                  : "STOP / HAZARD TIMING"}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-lg border border-sky-500/40 bg-sky-950/60 px-2.5 py-1 font-mono text-xs font-black text-sky-300">
            ⏱ {elapsedHudSec.toFixed(1)}s
          </span>
          <span
            className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-bold ${
              falseAlarms > 0
                ? "border-pplate/50 bg-pplate/15 text-rose-300"
                : "border-slate-700 bg-slate-900 text-slate-300"
            }`}
          >
            False Taps: {falseAlarms}
          </span>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:text-white"
            aria-label="Toggle HPT audio"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          {phase === "running" && (
            <>
              <button
                type="button"
                onClick={togglePause}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-black transition ${
                  userPaused
                    ? "border-amber-400 bg-amber-400 text-slate-950"
                    : "border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                }`}
              >
                {userPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                {userPaused ? "Resume" : "Pause"}
              </button>
              <button
                type="button"
                onClick={stopHpt}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/50 bg-rose-950/70 px-2.5 py-1.5 text-xs font-black text-rose-300 hover:bg-rose-900/80"
              >
                <Square className="h-3.5 w-3.5" />
                Stop
              </button>
            </>
          )}
          <Button variant="secondary" size="sm" onClick={() => resetTest(true)}>
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </Button>
        </div>
      </div>

      {/* Live Coaching Banner */}
      <div
        className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
          hudBanner.tone === "green"
            ? "border-highway/50 bg-highway/15 text-green-300"
            : hudBanner.tone === "yellow"
            ? "border-lplate/50 bg-lplate/15 text-lplate"
            : hudBanner.tone === "red"
            ? "border-pplate/60 bg-pplate/20 text-rose-300"
            : "border-slate-800 bg-slate-900/90 text-slate-200"
        }`}
      >
        {hudBanner.tone === "green" ? (
          <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
        ) : (
          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
        )}
        <span>{hudBanner.text}</span>
      </div>

      {/* Real 3D WebGL HPT Viewport */}
      <div className="relative h-[380px] w-full overflow-hidden rounded-2xl border-2 border-slate-700 bg-slate-950 shadow-2xl sm:h-[440px]">
        <div
          ref={mountRef}
          onClick={handleReact}
          className="h-full w-full cursor-pointer touch-none select-none"
        />

        {/* Top-Center Live Rear-View Mirror + Left & Right Side Mirror Bezels */}
        <div className="pointer-events-none absolute top-[10px] left-1/2 z-10 h-[44px] w-[128px] -translate-x-1/2 rounded-xl border-2 border-slate-600/90 shadow-lg sm:h-[64px] sm:w-[200px]">
          <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 rounded border border-slate-700 bg-slate-900/95 px-1.5 py-0.5 font-mono text-[8px] font-black tracking-widest text-amber-300">
            REAR MIRROR
          </span>
        </div>

        <div className="pointer-events-none absolute top-[52px] left-[12px] z-10 h-[40px] w-[86px] rounded-xl border-2 border-slate-600/90 shadow-lg sm:h-[56px] sm:w-[128px]">
          <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 rounded border border-slate-700 bg-slate-900/95 px-1.5 py-0.5 font-mono text-[8px] font-black tracking-widest text-sky-300">
            L MIRROR
          </span>
        </div>

        <div className="pointer-events-none absolute top-[52px] right-[12px] z-10 h-[40px] w-[86px] rounded-xl border-2 border-slate-600/90 shadow-lg sm:h-[56px] sm:w-[128px]">
          <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 rounded border border-slate-700 bg-slate-900/95 px-1.5 py-0.5 font-mono text-[8px] font-black tracking-widest text-sky-300">
            R MIRROR
          </span>
        </div>

        {/* User Pause Overlay */}
        {phase === "running" && userPaused && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/75 p-6 text-center backdrop-blur-[2px]">
            <span className="rounded-full border border-amber-400/50 bg-amber-400/15 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-amber-300">
              HPT PAUSED · ⏱ {elapsedHudSec.toFixed(1)}s
            </span>
            <h3 className="mt-3 text-xl font-black text-white">
              Hazard Perception Test Paused
            </h3>
            <div className="mt-4 flex items-center gap-3">
              <Button size="lg" onClick={togglePause}>
                <Play className="h-4 w-4" />
                Resume HPT
              </Button>
              <Button variant="secondary" size="lg" onClick={stopHpt}>
                <Square className="h-4 w-4" />
                Stop Test
              </Button>
            </div>
          </div>
        )}

        {/* Active Prompt Pill */}
        {phase === "running" && (
          <div
            className={`pointer-events-none absolute bottom-3 left-1/2 z-10 max-w-[92%] -translate-x-1/2 rounded-full border px-3 py-1.5 text-center font-mono text-[10px] font-black shadow-xl backdrop-blur sm:px-4 sm:text-[11px] ${
              activeActionType === "turn"
                ? "border-sky-400 bg-sky-950/90 text-sky-200"
                : "border-amber-400 bg-slate-950/90 text-amber-200"
            }`}
          >
            {activePrompt}
          </div>
        )}

        {/* Ready Overlay */}
        {phase === "ready" && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-start overflow-y-auto bg-slate-950/85 p-4 text-center backdrop-blur-[2px] sm:justify-center sm:p-6">
            <span className="rounded-full border border-lplate/40 bg-lplate/15 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-lplate sm:text-[11px]">
              OFFICIAL 3D AUSTRALIAN HPT
            </span>
            <h2 className="mt-2 text-lg font-black text-white sm:mt-3 sm:text-2xl">
              {scenarioMeta.title}
            </h2>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-300">
              {scenarioMeta.description}
            </p>
            <div className="mt-4 grid max-w-md gap-2 text-left text-xs text-slate-300">
              {scenarioMeta.tips.map((tip, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 rounded-lg bg-slate-900/90 px-3 py-2"
                >
                  <span className="font-mono font-black text-lplate">
                    0{idx + 1}
                  </span>
                  <span>{tip}</span>
                </div>
              ))}
            </div>
            <Button
              variant="primary"
              size="lg"
              className="mt-5"
              onClick={() => resetTest(true)}
            >
              <Play className="h-4 w-4" />
              Start 3D Hazard Test
            </Button>
          </div>
        )}

        {/* Finished Debrief Overlay */}
        {phase === "finished" && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center overflow-y-auto bg-slate-950/90 p-5 backdrop-blur-sm"
          >
            <div
              className={`flex items-center gap-2 rounded-full px-4 py-1 text-xs font-black uppercase tracking-wider ${
                passed
                  ? "bg-highway/20 text-green-300 border border-highway/50"
                  : "bg-pplate/20 text-rose-300 border border-pplate/50"
              }`}
            >
              {passed ? <Trophy className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
              {passed ? "HPT PASSED" : "NEEDS SHARPER TIMING"} · {netPts}/15 ({pct}%)
            </div>

            <div className="mt-3 grid w-full max-w-lg gap-2">
              {results.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5 text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">
                      {r.name}{" "}
                      <span className="ml-1 font-mono text-[10px] text-sky-300">
                        [{r.actionType.toUpperCase()}]
                      </span>
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[11px] font-black ${
                        r.rating === "OPTIMAL" || r.rating === "GOOD"
                          ? "bg-highway/25 text-green-300"
                          : r.rating === "FAIR" || r.rating === "LATE"
                          ? "bg-lplate/25 text-lplate"
                          : "bg-pplate/25 text-rose-300"
                      }`}
                    >
                      {r.rating}{" "}
                      {r.reactionSec !== null ? `(${r.reactionSec.toFixed(2)}s)` : ""} ·{" "}
                      {r.points}/5
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {r.cueDescription}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              <Button variant="secondary" size="md" onClick={() => resetTest(true)}>
                <RotateCcw className="h-4 w-4" />
                Retry Clip
              </Button>
              <Button variant="primary" size="md" onClick={onNextScenario}>
                Next Scenario →
              </Button>
            </div>
          </motion.div>
        )}
      </div>

      {/* Primary Reaction Action Button */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-road-card p-3">
        <p className="text-xs text-slate-400">
          Shortcut: Press <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-white">Space</kbd> or{" "}
          <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-white">S</kbd> or tap the button right
          when you need to <span className="font-bold text-amber-300">Stop</span> or{" "}
          <span className="font-bold text-sky-300">Turn Safely</span>.
        </p>
        <Button
          variant={activeActionType === "turn" ? "secondary" : "danger"}
          size="lg"
          onClick={handleReact}
          className="min-w-[190px] flex-shrink-0"
        >
          <Zap className="h-5 w-5" />
          {activeActionType === "turn" ? "TURN NOW (SAFE)" : "BRAKE / REACT"}
        </Button>
      </div>
    </div>
  );
}
