"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Play,
  RotateCcw,
  ShieldAlert,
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

interface HazardDefinition {
  id: string;
  name: string;
  cueDescription: string;
  triggerM: number; // longitudinal distance (m) where cue begins developing
  actorM: number; // world longitudinal position (m) of the hazard
  kind:
    | "reversing-suv"
    | "bus-pedestrian"
    | "dooring-cyclist"
    | "braking-lead"
    | "right-turner"
    | "merging-ute";
}

interface HazardResult {
  id: string;
  name: string;
  cueDescription: string;
  rating: "OPTIMAL" | "LATE" | "MISSED";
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

const CANVAS_W = 800;
const CANVAS_H = 460;
const HORIZON_Y = 185;
const DASH_Y = 365;
const ROAD_HALF_W_BOTTOM = 430;
const ROAD_HALF_W_HORIZON = 34;

function projectPt(
  distM: number,
  laneX: number
): { x: number; y: number; scale: number } | null {
  if (distM < -3 || distM > 170) return null;
  const depth = Math.max(2.5, distM + 7);
  const scale = 12 / depth;
  const y = HORIZON_Y + (DASH_Y - HORIZON_Y) * Math.min(1.25, scale * 1.12);
  const halfW =
    ROAD_HALF_W_HORIZON +
    (ROAD_HALF_W_BOTTOM - ROAD_HALF_W_HORIZON) * Math.min(1.25, scale * 1.12);
  // Player sits in Australian left lane (laneX = -0.95)
  const relLane = laneX - -0.95;
  const x = CANVAS_W / 2 + (relLane / 1.55) * halfW;
  return { x, y, scale };
}

function getHazardsForScenario(id: HptScenarioId): HazardDefinition[] {
  if (id === "hpt-suburban") {
    return [
      {
        id: "h1",
        name: "Reversing Driveway SUV",
        cueDescription:
          "White reverse lights illuminated on the left driveway SUV before it began reversing into your left lane.",
        triggerM: 65,
        actorM: 122,
        kind: "reversing-suv",
      },
      {
        id: "h2",
        name: "Pedestrian Behind Stopped Bus",
        cueDescription:
          "Bus amber hazard lights flashed on the left kerb as a pedestrian stepped out from in front of the bus.",
        triggerM: 215,
        actorM: 272,
        kind: "bus-pedestrian",
      },
      {
        id: "h3",
        name: "Opening Car Door + Swerving Cyclist",
        cueDescription:
          "A parked kerbside car swung its door open, forcing the cyclist ahead to swerve right into your path.",
        triggerM: 365,
        actorM: 422,
        kind: "dooring-cyclist",
      },
    ];
  }
  return [
    {
      id: "d1",
      name: "Sudden Braking Lead Car",
      cueDescription:
        "Red brake lights flared suddenly on the lead car directly ahead in dusk traffic.",
      triggerM: 65,
      actorM: 112,
      kind: "braking-lead",
    },
    {
      id: "d2",
      name: "Oncoming Right-Turner Cut-In",
      cueDescription:
        "An oncoming car activated its right amber indicator and turned across your lane prematurely.",
      triggerM: 215,
      actorM: 272,
      kind: "right-turner",
    },
    {
      id: "d3",
      name: "Aggressive Left Slip-Lane Ute",
      cueDescription:
        "An orange ute accelerated rapidly from the left slip lane straight into your path.",
      triggerM: 365,
      actorM: 422,
      kind: "merging-ute",
    },
  ];
}

export function HazardCanvas({
  scenarioId,
  onComplete,
  onNextScenario,
}: HazardCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const soundRef = useRef<DrivingSoundEngine>(new DrivingSoundEngine());
  const scenarioMeta =
    HPT_SCENARIOS.find((s) => s.id === scenarioId) ?? HPT_SCENARIOS[0];
  const hazards = getHazardsForScenario(scenarioId);

  const [phase, setPhase] = useState<"ready" | "running" | "finished">("ready");
  const phaseRef = useRef<"ready" | "running" | "finished">("ready");
  const [muted, setMuted] = useState(false);

  const [results, setResults] = useState<HazardResult[]>([]);
  const [falseAlarms, setFalseAlarms] = useState(0);
  const [hudBanner, setHudBanner] = useState<{
    text: string;
    tone: "green" | "yellow" | "red" | "neutral";
  }>({
    text: "Look out your windscreen and press SPACE / Click / REACT the instant a real hazard develops!",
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
    flashText: "",
    flashColor: "#FACC15",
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
      s.flashText = "";
      s.flashTimer = 0;

      if (autoStart) {
        soundRef.current.startEngine();
      } else {
        soundRef.current.stopEngine();
      }

      setResults([]);
      setFalseAlarms(0);
      setHazardIndexHud(1);
      setHudBanner({
        text: "Watch the road through your windscreen. Tap REACT (Space / S / Click) the moment a developing hazard begins!",
        tone: "neutral",
      });

      const nextPhase = autoStart ? "running" : "ready";
      phaseRef.current = nextPhase;
      setPhase(nextPhase);
    },
    [scenarioMeta.speedKmh]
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
          r.rating === "OPTIMAL"
            ? "info"
            : r.rating === "LATE"
            ? "minor"
            : "critical",
        message: `${r.name}: ${r.rating}${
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

  const handleReact = useCallback(() => {
    if (phaseRef.current === "ready") {
      resetTest(true);
      return;
    }
    if (phaseRef.current !== "running") return;

    const s = simRef.current;
    const currentH = hazards[s.activeHazardIdx];
    if (!currentH) return;

    s.brakingTimer = 1.3;
    soundRef.current.playBrakeScreech(210);

    if (!s.hazardTriggered) {
      s.falseAlarmsCount += 1;
      setFalseAlarms(s.falseAlarmsCount);
      soundRef.current.playFalseAlarm();
      s.flashText = "⚠ TOO EARLY! (-1 pt false alarm)";
      s.flashColor = "#FB7185";
      s.flashTimer = 1.4;
      setHudBanner({
        text: "Too early! Wait for an actual developing hazard cue before braking.",
        tone: "yellow",
      });
      return;
    }

    if (s.hazardResolved) return;

    s.hazardResolved = true;
    const rt = s.hazardActiveSec;
    let rating: HazardResult["rating"] = "OPTIMAL";
    let points = 5;

    if (rt <= 1.4) {
      rating = "OPTIMAL";
      points = 5;
      soundRef.current.playSuccessChime();
      s.flashText = `✓ OPTIMAL EARLY REACTION! ${rt.toFixed(2)}s (+5/5)`;
      s.flashColor = "#4ADE80";
      setHudBanner({
        text: `Awesome spot! Reacted in ${rt.toFixed(2)}s — safely braked for "${currentH.name}".`,
        tone: "green",
      });
    } else {
      rating = "LATE";
      points = 3;
      soundRef.current.playCautionAlert();
      s.flashText = `⚠ LATE REACTION: ${rt.toFixed(2)}s (+3/5)`;
      s.flashColor = "#FACC15";
      setHudBanner({
        text: `Safe stop, slightly late (${rt.toFixed(2)}s). Watch for the earlier visual cue on "${currentH.name}".`,
        tone: "yellow",
      });
    }
    s.flashTimer = 2.0;

    s.collectedResults.push({
      id: currentH.id,
      name: currentH.name,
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

  // 60 FPS First-Person Windscreen HPT Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const drawVehicle = (
      ctx: CanvasRenderingContext2D,
      distM: number,
      laneX: number,
      color: string,
      opts?: {
        isBus?: boolean;
        isCyclist?: boolean;
        brakeLights?: boolean;
        reverseLights?: boolean;
        blinkAmber?: boolean;
        doorOpenRight?: boolean;
        oncoming?: boolean;
      }
    ) => {
      const pt = projectPt(distM, laneX);
      if (!pt) return;
      const w = (opts?.isBus ? 86 : opts?.isCyclist ? 22 : 66) * pt.scale * 1.45;
      const h = (opts?.isBus ? 92 : opts?.isCyclist ? 38 : 48) * pt.scale * 1.45;
      if (w < 4) return;

      ctx.save();
      ctx.translate(pt.x, pt.y);

      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.beginPath();
      ctx.ellipse(0, 2, w * 0.56, h * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();

      if (opts?.isCyclist) {
        ctx.fillStyle = "#0F172A";
        ctx.fillRect(-w * 0.15, -h * 0.65, w * 0.3, h * 0.65);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0, -h * 0.8, w * 0.38, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = color;
        ctx.strokeStyle = "#0F172A";
        ctx.lineWidth = Math.max(1, 2 * pt.scale);
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h, w, h * 0.88, Math.max(2, 6 * pt.scale));
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
        ctx.fillRect(-w * 0.38, -h * 0.86, w * 0.76, h * 0.32);

        if (opts?.doorOpenRight) {
          ctx.fillStyle = "#FACC15";
          ctx.fillRect(w / 2 - 2, -h * 0.72, w * 0.34, h * 0.5);
        }

        if (opts?.brakeLights) {
          ctx.fillStyle = "#EF4444";
          ctx.shadowColor = "#EF4444";
          ctx.shadowBlur = 18;
          ctx.fillRect(-w * 0.46, -h * 0.48, w * 0.22, h * 0.18);
          ctx.fillRect(w * 0.24, -h * 0.48, w * 0.22, h * 0.18);
          ctx.shadowBlur = 0;
        }
        if (opts?.reverseLights) {
          ctx.fillStyle = "#FFFFFF";
          ctx.shadowColor = "#FFFFFF";
          ctx.shadowBlur = 18;
          ctx.fillRect(-w * 0.28, -h * 0.46, w * 0.56, h * 0.15);
          ctx.shadowBlur = 0;
        }
        if (opts?.blinkAmber) {
          ctx.fillStyle = "#F59E0B";
          ctx.shadowColor = "#FACC15";
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(-w * 0.38, -h * 0.38, Math.max(3, 5 * pt.scale), 0, Math.PI * 2);
          ctx.arc(w * 0.38, -h * 0.38, Math.max(3, 5 * pt.scale), 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
        if (opts?.oncoming) {
          ctx.fillStyle = "#FEF08A";
          ctx.shadowColor = "#FEF08A";
          ctx.shadowBlur = 14;
          ctx.fillRect(-w * 0.44, -h * 0.45, w * 0.18, h * 0.14);
          ctx.fillRect(w * 0.26, -h * 0.45, w * 0.18, h * 0.14);
          ctx.shadowBlur = 0;
        }
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const s = simRef.current;
      const isDusk = scenarioMeta.lighting === "dusk";

      if (phaseRef.current === "running") {
        s.elapsedSec += dt;
        if (s.flashTimer > 0) s.flashTimer = Math.max(0, s.flashTimer - dt);

        if (s.brakingTimer > 0) {
          s.brakingTimer = Math.max(0, s.brakingTimer - dt);
          s.speedKmh = Math.max(14, s.speedKmh - 55 * dt);
        } else {
          s.speedKmh = Math.min(scenarioMeta.speedKmh, s.speedKmh + 28 * dt);
        }

        const speedMs = (s.speedKmh / 3.6) * 1.4;
        s.distM += speedMs * dt;
        soundRef.current.updateEngine(s.speedKmh);

        const currentH = hazards[s.activeHazardIdx];
        if (currentH) {
          if (!s.hazardTriggered && s.distM >= currentH.triggerM) {
            s.hazardTriggered = true;
            s.hazardActiveSec = 0;
            s.cueSoundPlayed = false;
          }
          if (s.hazardTriggered) {
            if (!s.cueSoundPlayed) {
              s.cueSoundPlayed = true;
              if (currentH.kind === "reversing-suv") {
                soundRef.current.playReverseBeep();
              } else if (
                currentH.kind === "right-turner" ||
                currentH.kind === "merging-ute"
              ) {
                soundRef.current.playHorn();
              } else {
                soundRef.current.playCautionAlert();
              }
            }
            s.hazardActiveSec += dt;
            if (!s.hazardResolved && s.hazardActiveSec >= 2.4) {
              s.hazardResolved = true;
              s.brakingTimer = 1.0;
              soundRef.current.playHorn();
              soundRef.current.playCrashAlarm();
              s.flashText = "🚨 MISSED HAZARD! (0/5) — EMERGENCY BRAKE!";
              s.flashColor = "#E11D48";
              s.flashTimer = 2.0;
              s.collectedResults.push({
                id: currentH.id,
                name: currentH.name,
                cueDescription: currentH.cueDescription,
                rating: "MISSED",
                reactionSec: null,
                points: 0,
              });
              setResults([...s.collectedResults]);
              setHudBanner({
                text: `Missed "${currentH.name}"! Early cue: ${currentH.cueDescription}`,
                tone: "red",
              });
            }

            if (s.distM >= currentH.actorM + 14 && s.hazardResolved) {
              s.activeHazardIdx += 1;
              s.hazardTriggered = false;
              s.hazardResolved = false;
              s.hazardActiveSec = 0;
              if (s.activeHazardIdx >= hazards.length) {
                finishHpt();
              } else {
                setHazardIndexHud(s.activeHazardIdx + 1);
              }
            }
          }
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const blink = Math.floor(s.elapsedSec * 3.5) % 2 === 0;

          // Sky (Daytime AU blue vs Dusk orange/indigo)
          const skyGrad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
          if (isDusk) {
            skyGrad.addColorStop(0, "#090F24");
            skyGrad.addColorStop(0.65, "#312E81");
            skyGrad.addColorStop(1, "#EA580C");
          } else {
            skyGrad.addColorStop(0, "#0C2D57");
            skyGrad.addColorStop(0.65, "#2563EB");
            skyGrad.addColorStop(1, "#93C5FD");
          }
          ctx.fillStyle = skyGrad;
          ctx.fillRect(0, 0, CANVAS_W, HORIZON_Y);

          // Ground verge
          ctx.fillStyle = isDusk ? "#0B1914" : "#14532D";
          ctx.fillRect(0, HORIZON_Y, CANVAS_W, CANVAS_H - HORIZON_Y);

          // Perspective Road Polygon
          const lt = projectPt(165, -1.52)!;
          const rt = projectPt(165, 1.52)!;
          const lb = projectPt(0, -1.52)!;
          const rb = projectPt(0, 1.52)!;
          ctx.fillStyle = isDusk ? "#141D2E" : "#1E293B";
          ctx.beginPath();
          ctx.moveTo(lt.x, lt.y);
          ctx.lineTo(rt.x, rt.y);
          ctx.lineTo(rb.x, rb.y);
          ctx.lineTo(lb.x, lb.y);
          ctx.closePath();
          ctx.fill();

          // Kerbs & Double Centre Line
          ctx.strokeStyle = "#94A3B8";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(lt.x, lt.y);
          ctx.lineTo(lb.x, lb.y);
          ctx.moveTo(rt.x, rt.y);
          ctx.lineTo(rb.x, rb.y);
          ctx.stroke();

          const ct = projectPt(165, 0.45)!;
          const cb = projectPt(0, 0.45)!;
          ctx.strokeStyle = "#F8FAFC";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(ct.x, ct.y);
          ctx.lineTo(cb.x, cb.y);
          ctx.stroke();

          // Dashed lane line
          const dashSp = 18;
          const fDash = dashSp - (s.distM % dashSp);
          for (let d = fDash; d < 155; d += dashSp) {
            const p1 = projectPt(d, -0.5);
            const p2 = projectPt(d + 7, -0.5);
            if (p1 && p2) {
              ctx.strokeStyle = "#CBD5E1";
              ctx.lineWidth = Math.max(1.5, 4 * p1.scale);
              ctx.beginPath();
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.stroke();
            }
          }

          // Dusk Headlight Beam cast onto road ahead
          if (isDusk) {
            const beam = ctx.createRadialGradient(
              CANVAS_W / 2,
              DASH_Y,
              20,
              CANVAS_W / 2,
              HORIZON_Y + 70,
              260
            );
            beam.addColorStop(0, "rgba(254, 240, 138, 0.2)");
            beam.addColorStop(1, "rgba(254, 240, 138, 0)");
            ctx.fillStyle = beam;
            ctx.fillRect(0, HORIZON_Y, CANVAS_W, DASH_Y - HORIZON_Y);
          }

          // Render Hazards in 3D Perspective
          hazards.forEach((hz, idx) => {
            const d = hz.actorM - s.distM;
            if (d < -3 || d > 160) return;
            const isCurrent = idx === s.activeHazardIdx;
            const prog =
              isCurrent && s.hazardTriggered
                ? Math.min(1, s.hazardActiveSec / 2.2)
                : idx < s.activeHazardIdx
                ? 1
                : 0;

            if (hz.kind === "reversing-suv") {
              const suvLane = -1.78 + prog * 0.82;
              drawVehicle(ctx, d, suvLane, "#94A3B8", {
                reverseLights: prog > 0.04,
                blinkAmber: blink && prog > 0.04,
              });
            } else if (hz.kind === "bus-pedestrian") {
              drawVehicle(ctx, d + 4, -1.42, "#2563EB", {
                isBus: true,
                blinkAmber: blink && prog > 0.04,
              });
              const pedLane = -1.4 + prog * 0.72;
              const pedPt = projectPt(d - 2, pedLane);
              if (pedPt && pedPt.scale > 0.06) {
                const ps = pedPt.scale * 1.7;
                ctx.fillStyle = "#F97316";
                ctx.fillRect(pedPt.x - 8 * ps, pedPt.y - 34 * ps, 16 * ps, 26 * ps);
                ctx.fillStyle = "#FDE68A";
                ctx.beginPath();
                ctx.arc(pedPt.x, pedPt.y - 42 * ps, 7 * ps, 0, Math.PI * 2);
                ctx.fill();
              }
            } else if (hz.kind === "dooring-cyclist") {
              drawVehicle(ctx, d + 2, -1.48, "#A78BFA", {
                doorOpenRight: prog > 0.06,
                blinkAmber: blink && prog > 0.06,
              });
              const cycLane = -1.12 + prog * 0.45;
              drawVehicle(ctx, d - 5, cycLane, "#22D3EE", { isCyclist: true });
            } else if (hz.kind === "braking-lead") {
              drawVehicle(ctx, Math.max(8, d - prog * 14), -0.95, "#38BDF8", {
                brakeLights: prog > 0.04,
              });
            } else if (hz.kind === "right-turner") {
              const turnLane = 0.98 - prog * 1.9;
              drawVehicle(ctx, d, turnLane, "#FB7185", {
                oncoming: true,
                blinkAmber: blink && prog > 0.04,
              });
            } else if (hz.kind === "merging-ute") {
              const uteLane = -1.85 + prog * 0.92;
              drawVehicle(ctx, d, uteLane, "#F97316", {
                blinkAmber: blink && prog > 0.04,
              });
            }
          });

          // Cockpit Frame, L-Plate, Rear-View Mirror & RHD Steering Wheel
          ctx.fillStyle = "#0B1120";
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(40, 0);
          ctx.lineTo(16, DASH_Y);
          ctx.lineTo(0, DASH_Y);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(CANVAS_W, 0);
          ctx.lineTo(CANVAS_W - 40, 0);
          ctx.lineTo(CANVAS_W - 16, DASH_Y);
          ctx.lineTo(CANVAS_W, DASH_Y);
          ctx.closePath();
          ctx.fill();

          // Dashboard
          const dashGrad = ctx.createLinearGradient(0, DASH_Y, 0, CANVAS_H);
          dashGrad.addColorStop(0, "#1E293B");
          dashGrad.addColorStop(1, "#090D16");
          ctx.fillStyle = dashGrad;
          ctx.beginPath();
          ctx.moveTo(0, DASH_Y + 12);
          ctx.quadraticCurveTo(CANVAS_W / 2, DASH_Y - 12, CANVAS_W, DASH_Y + 12);
          ctx.lineTo(CANVAS_W, CANVAS_H);
          ctx.lineTo(0, CANVAS_H);
          ctx.closePath();
          ctx.fill();

          // Speed & Brake Indicator on Dash
          const wheelX = 565;
          ctx.fillStyle = "#0F172A";
          ctx.strokeStyle = s.brakingTimer > 0 ? "#EF4444" : "#475569";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(wheelX - 80, DASH_Y + 10, 160, 50, 10);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = s.brakingTimer > 0 ? "#FB7185" : "#F8FAFC";
          ctx.font = "900 22px monospace";
          ctx.textAlign = "center";
          ctx.fillText(
            s.brakingTimer > 0 ? "BRAKING" : `${Math.round(s.speedKmh)} KM/H`,
            wheelX,
            DASH_Y + 42
          );

          // Steering Wheel Top Arc
          ctx.strokeStyle = "#334155";
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.arc(wheelX, 456, 78, Math.PI, Math.PI * 2);
          ctx.stroke();

          // HPT Progress Pill
          ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
          ctx.beginPath();
          ctx.roundRect(56, 14, 178, 30, 8);
          ctx.fill();
          ctx.fillStyle = "#FACC15";
          ctx.font = "bold 11px monospace";
          ctx.textAlign = "left";
          ctx.fillText(
            `HPT HAZARD ${Math.min(hazards.length, s.activeHazardIdx + 1)} / ${hazards.length}`,
            68,
            33
          );

          // Flashing Reaction Feedback Banner + Edge Alert
          if (s.flashTimer > 0 && s.flashText) {
            ctx.save();
            ctx.strokeStyle = s.flashColor;
            ctx.lineWidth = 12;
            ctx.globalAlpha = Math.min(0.48, s.flashTimer * 0.4);
            ctx.strokeRect(6, 6, CANVAS_W - 12, CANVAS_H - 12);
            ctx.globalAlpha = 1;

            ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
            ctx.strokeStyle = s.flashColor;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(CANVAS_W / 2 - 220, 14, 440, 44, 12);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = s.flashColor;
            ctx.font = "bold 14px monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(s.flashText, CANVAS_W / 2, 36);
            ctx.restore();
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [finishHpt, hazards, scenarioMeta.lighting, scenarioMeta.speedKmh]);

  const rawPoints = results.reduce((sum, r) => sum + r.points, 0);
  const netPoints = Math.max(0, rawPoints - Math.min(3, falseAlarms));
  const passedHpt = netPoints >= 10;

  return (
    <div className="space-y-3">
      {/* Live Status Strip */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold ${
          hudBanner.tone === "green"
            ? "border-highway/60 bg-highway/15 text-green-300"
            : hudBanner.tone === "red"
            ? "border-pplate/70 bg-pplate/20 text-rose-300"
            : hudBanner.tone === "yellow"
            ? "border-lplate/60 bg-lplate/15 text-lplate"
            : "border-slate-800 bg-slate-900/90 text-slate-200"
        }`}
      >
        <span className="flex items-center gap-2">
          <Eye className="h-4 w-4 flex-shrink-0" />
          {hudBanner.text}
        </span>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-slate-400">
            Hazard {hazardIndexHud}/3 · False Alarms: {falseAlarms}
          </span>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? "Unmute HPT sound" : "Mute HPT sound"}
            className="rounded-lg border border-slate-700 bg-slate-950 p-1.5 text-slate-300 hover:text-white"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-slate-500" />
            ) : (
              <Volume2 className="h-4 w-4 text-lplate" />
            )}
          </button>
        </div>
      </div>

      {/* First-Person Windscreen HPT Canvas */}
      <div
        onClick={() => {
          if (phase === "running") handleReact();
        }}
        className="relative cursor-pointer overflow-hidden rounded-2xl border-2 border-slate-700 bg-slate-950 shadow-2xl"
      >
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="block h-auto w-full select-none"
        />

        {phase === "ready" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 p-6 text-center backdrop-blur-[2px]">
            <span className="rounded-full border border-amber-400/50 bg-amber-400/15 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-amber-300">
              WINDSCREEN VIEW · HAZARD PERCEPTION TEST (HPT)
            </span>
            <h2 className="mt-2 text-2xl font-black text-white">
              {scenarioMeta.title}
            </h2>
            <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-slate-300">
              {scenarioMeta.description}
            </p>
            <div className="mt-5">
              <Button variant="primary" size="lg" onClick={() => resetTest(true)}>
                <Play className="h-5 w-5" />
                Start Hazard Test
              </Button>
            </div>
            <p className="mt-3 font-mono text-[11px] text-slate-400">
              Watch through the windscreen — press SPACE, S, click the road, or tap REACT!
            </p>
          </div>
        )}
      </div>

      {phase !== "finished" && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleReact}
            disabled={phase !== "running"}
            className="flex h-16 flex-1 select-none touch-none items-center justify-center gap-2 rounded-2xl border-2 border-pplate bg-gradient-to-r from-pplate to-rose-600 px-3 text-sm font-black tracking-wide text-white shadow-glowRed transition-all active:scale-[0.98] disabled:opacity-40 sm:gap-3 sm:text-base"
          >
            <AlertTriangle className="h-5 w-5 flex-shrink-0 sm:h-6 sm:w-6" />
            <span className="sm:hidden">TAP TO REACT TO HAZARD!</span>
            <span className="hidden sm:inline">REACT TO HAZARD! (SPACE / S / TAP)</span>
          </button>
          <button
            type="button"
            onClick={() => resetTest(true)}
            className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-700 bg-road-card text-slate-300 hover:text-white"
            title="Restart HPT"
          >
            <RotateCcw className="h-5 w-5" />
          </button>
        </div>
      )}

      {phase === "finished" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-2xl border-2 bg-road-card p-5 ${
            passedHpt
              ? "border-highway shadow-glowGreen"
              : "border-pplate shadow-glowRed"
          }`}
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                  passedHpt
                    ? "bg-highway/20 text-green-400"
                    : "bg-pplate/20 text-rose-400"
                }`}
              >
                {passedHpt ? (
                  <Trophy className="h-7 w-7" />
                ) : (
                  <ShieldAlert className="h-7 w-7" />
                )}
              </div>
              <div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest ${
                    passedHpt
                      ? "bg-highway text-white"
                      : "bg-pplate text-white"
                  }`}
                >
                  {passedHpt ? "HPT PASSED (COMPETENT)" : "HPT NOT YET COMPETENT"}
                </span>
                <h3 className="mt-1 text-lg font-black text-white">
                  Hazard Score: {netPoints} / 15 ({Math.round((netPoints / 15) * 100)}%)
                </h3>
                <p className="text-xs text-slate-400">
                  Pass benchmark: 10/15 · False alarms deducted: -
                  {Math.min(3, falseAlarms)} pt(s)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="primary" size="sm" onClick={() => resetTest(true)}>
                <RotateCcw className="h-4 w-4" />
                Retry HPT
              </Button>
              <Button variant="secondary" size="sm" onClick={onNextScenario}>
                Next Hazard Clip →
              </Button>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {results.map((r, i) => (
              <div
                key={r.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-xs font-extrabold text-white">
                    Hazard {i + 1}: {r.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Early Cue: {r.cueDescription}
                  </p>
                </div>
                <div className="flex items-center gap-2 whitespace-nowrap">
                  <span className="font-mono text-xs text-slate-300">
                    {r.reactionSec !== null ? `${r.reactionSec.toFixed(2)}s` : "Missed"}
                  </span>
                  <span
                    className={`rounded-lg px-2.5 py-1 font-mono text-xs font-black ${
                      r.rating === "OPTIMAL"
                        ? "bg-highway/20 text-green-400"
                        : r.rating === "LATE"
                        ? "bg-lplate/20 text-lplate"
                        : "bg-pplate/20 text-rose-400"
                    }`}
                  >
                    {r.rating} (+{r.points}/5)
                  </span>
                </div>
              </div>
            ))}
          </div>

          {passedHpt && (
            <div className="mt-3 flex items-center gap-2 text-xs font-bold text-green-400">
              <CheckCircle2 className="h-4 w-4" />
              <Zap className="h-3.5 w-3.5 text-lplate" />
              +140 XP &amp; Hazard Ace badge unlocked!
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
