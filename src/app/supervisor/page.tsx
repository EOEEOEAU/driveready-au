"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertOctagon,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  History,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
  ThumbsUp,
  Trophy,
  Undo2,
  Volume2,
} from "lucide-react";
import { getStateConfig } from "@/data/states";
import { SUPERVISOR_QUESTS, SupervisorQuest } from "@/data/quests";
import {
  DEFAULT_LOCAL_STATE,
  driveReadyRepo,
  LocalDriveReadyState,
  SupervisorFaultCounts,
} from "@/lib/storage";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

type TapKey = keyof SupervisorFaultCounts | "greatHazardSpot";

interface TapEvent {
  key: TapKey;
  label: string;
  timestampSec: number;
}

const EMPTY_FAULTS: SupervisorFaultCounts = {
  missedHeadCheck: 0,
  brakedBeforeSignalling: 0,
  rollingStop: 0,
  speedCreep: 0,
  lateIndicator: 0,
  verbalIntervention: 0,
};

function formatElapsed(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function SupervisorPage() {
  const [appState, setAppState] =
    useState<LocalDriveReadyState>(DEFAULT_LOCAL_STATE);
  const [safetyConfirmed, setSafetyConfirmed] = useState(false);
  const [phase, setPhase] = useState<"select" | "live" | "debrief">("select");
  const [selectedQuest, setSelectedQuest] = useState<SupervisorQuest>(
    SUPERVISOR_QUESTS[0]
  );

  // Live Drive state
  const [elapsedSec, setElapsedSec] = useState(0);
  const [faults, setFaults] = useState<SupervisorFaultCounts>({
    ...EMPTY_FAULTS,
  });
  const [positives, setPositives] = useState(0);
  const [tapHistory, setTapHistory] = useState<TapEvent[]>([]);
  const [lastFlash, setLastFlash] = useState<string | null>(null);

  // Post-drive debrief state
  const [loggedMinutes, setLoggedMinutes] = useState(15);
  const [notes, setNotes] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [debriefBullets, setDebriefBullets] = useState<string[]>([]);
  const [simulatedPassed, setSimulatedPassed] = useState(true);
  const [sessionSaved, setSessionSaved] = useState(false);

  useEffect(() => {
    setAppState(driveReadyRepo.getState());
  }, []);

  useEffect(() => {
    if (phase !== "live") return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const stateCfg = useMemo(
    () => getStateConfig(appState.selectedState),
    [appState.selectedState]
  );

  const handleStartDrive = () => {
    setElapsedSec(0);
    setFaults({ ...EMPTY_FAULTS });
    setPositives(0);
    setTapHistory([]);
    setDebriefBullets([]);
    setNotes("");
    setSessionSaved(false);
    setPhase("live");
  };

  const handleSilentTap = (key: TapKey, label: string) => {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(key === "verbalIntervention" ? [60, 40, 60] : 25);
      } catch {
        // ignore
      }
    }

    if (key === "greatHazardSpot") {
      setPositives((p) => p + 1);
    } else {
      setFaults((prev) => ({ ...prev, [key]: prev[key] + 1 }));
    }

    setTapHistory((prev) => [
      { key, label, timestampSec: elapsedSec },
      ...prev,
    ]);
    setLastFlash(label);
    window.setTimeout(() => setLastFlash(null), 1200);
  };

  const handleUndoLast = () => {
    if (tapHistory.length === 0) return;
    const [latest, ...rest] = tapHistory;
    if (latest.key === "greatHazardSpot") {
      setPositives((p) => Math.max(0, p - 1));
    } else {
      const faultKey = latest.key;
      setFaults((prev) => ({
        ...prev,
        [faultKey]: Math.max(0, prev[faultKey] - 1),
      }));
    }
    setTapHistory(rest);
  };

  const handleEndDrive = async () => {
    const mins = Math.max(1, Math.round(elapsedSec / 60) || selectedQuest.targetMinutes);
    setLoggedMinutes(mins);

    const minorTotal =
      faults.missedHeadCheck +
      faults.brakedBeforeSignalling +
      faults.speedCreep +
      faults.lateIndicator;
    const passed =
      faults.verbalIntervention === 0 &&
      faults.rollingStop === 0 &&
      minorTotal <= 5;
    setSimulatedPassed(passed);
    setPhase("debrief");

    setAiLoading(true);
    try {
      const res = await fetch("/api/ai/debrief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stateCode: appState.selectedState,
          questTitle: selectedQuest.title,
          durationMinutes: mins,
          simulatedPassed: passed,
          faults,
          positives,
        }),
      });
      const data = await res.json();
      const bullets: string[] = Array.isArray(data.bullets)
        ? data.bullets
        : [
            "Great effort getting supervised road time toward your state logbook.",
            "Focus next drive on Mirror -> Signal -> Head Check consistency before turns and merges.",
            "Keep reinforcing smooth early braking and full wheel stops behind Stop lines.",
          ];
      setDebriefBullets(bullets);

      const saved = await driveReadyRepo.saveSupervisorSession({
        id: `sup-${Date.now()}`,
        stateCode: appState.selectedState,
        questId: selectedQuest.id,
        questTitle: selectedQuest.title,
        durationMinutes: mins,
        simulatedPassed: passed,
        faults,
        positives,
        aiDebriefBullets: bullets,
        completedAt: new Date().toISOString(),
      });
      setAppState(saved);
      setSessionSaved(true);
    } catch {
      const fallback = [
        `Logged ${mins} supervised minutes on "${selectedQuest.title}" (${appState.selectedState}).`,
        "Review any tapped faults together while parked — calm, specific feedback builds fast muscle memory.",
        "Repeat this quest next week aiming for zero verbal interventions and extra hazard spots.",
      ];
      setDebriefBullets(fallback);
      const saved = await driveReadyRepo.saveSupervisorSession({
        id: `sup-${Date.now()}`,
        stateCode: appState.selectedState,
        questId: selectedQuest.id,
        questTitle: selectedQuest.title,
        durationMinutes: mins,
        simulatedPassed: passed,
        faults,
        positives,
        aiDebriefBullets: fallback,
        completedAt: new Date().toISOString(),
      });
      setAppState(saved);
      setSessionSaved(true);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSpeakDebrief = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const text = `DriveReady Australia post-drive coaching summary. ${
      simulatedPassed
        ? "Simulated PDA result: Pass."
        : "Simulated PDA result: Needs more practice."
    } ${debriefBullets.join(" ")}`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-AU";
    utter.rate = 0.98;
    window.speechSynthesis.speak(utter);
  };

  const totalLoggedHours = (appState.totalLoggedMinutes / 60).toFixed(1);
  const logbookPct = Math.min(
    100,
    Math.round(
      (appState.totalLoggedMinutes / (stateCfg.logbookHoursGoal * 60)) * 100
    )
  );

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Mandatory Full-Screen Safety Gate */}
      <Modal
        open={!safetyConfirmed}
        dismissible={false}
        borderAccent="blue"
      >
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-regulatory/20 text-blue-400">
            <ShieldAlert className="h-9 w-9" />
          </div>
          <span className="mt-3 inline-block rounded-full bg-pplate px-3 py-1 text-[11px] font-black uppercase tracking-widest text-white">
            MANDATORY ROAD SAFETY GATE
          </span>
          <h2 className="mt-3 text-xl font-black text-white">
            Supervising Passenger Only
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
            Australian law strictly prohibits learner drivers from touching a
            mobile device. Confirm you are the{" "}
            <span className="font-bold text-lplate">
              supervising passenger
            </span>
            .
          </p>
          <div className="mt-4 rounded-xl border border-slate-700 bg-slate-900/90 p-3 text-left text-xs text-slate-400">
            • Tap fault buttons silently so the learner stays focused on the road.
            <br />• Wait until the vehicle is safely parked with the handbrake on
            before reviewing the AI coaching debrief together.
          </div>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Button
              variant="info"
              size="lg"
              onClick={() => setSafetyConfirmed(true)}
            >
              I Confirm — I am the Supervising Passenger
            </Button>
            <Link href="/">
              <Button variant="secondary" size="lg" fullWidth>
                Return to Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </Modal>

      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="rounded-xl border border-slate-700 bg-road-card p-2 text-slate-300 hover:text-white"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-blue-400" />
              <h1 className="text-xl font-black tracking-tight text-white">
                Supervisor Assessor Mode
              </h1>
            </div>
            <p className="text-xs text-slate-400">
              Real-world passenger scorecard · {stateCfg.name} Logbook ({totalLoggedHours} / {stateCfg.logbookHoursGoal} hrs)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-regulatory/40 bg-regulatory/15 px-3 py-1.5 text-xs font-bold text-blue-300">
          <Clock className="h-4 w-4" />
          <span>{logbookPct}% Logbook Goal</span>
        </div>
      </div>

      {/* PHASE 1: PRE-DRIVE QUEST SELECTOR */}
      {phase === "select" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-road-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-white">
                1. Choose a Real-World Driving Quest
              </h2>
              <span className="text-xs text-slate-400">
                Select mission before departing
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SUPERVISOR_QUESTS.map((quest) => {
                const active = quest.id === selectedQuest.id;
                return (
                  <button
                    key={quest.id}
                    onClick={() => setSelectedQuest(quest)}
                    className={`rounded-2xl border-2 p-4 text-left transition-all ${
                      active
                        ? "border-regulatory bg-regulatory/15 shadow-glowBlue"
                        : "border-slate-800 bg-slate-900/70 hover:border-slate-600"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-bold text-lplate">
                        {quest.targetMinutes} MIN · +{quest.xpReward} XP
                      </span>
                      <span className="text-[10px] font-bold uppercase text-blue-300">
                        {quest.difficulty}
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-black text-white">
                      {quest.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      {quest.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Selected Quest Briefing */}
            <div className="mt-5 rounded-xl border border-slate-700 bg-slate-900/90 p-4">
              <p className="text-xs font-extrabold uppercase tracking-wider text-blue-400">
                Active Mission Brief — {selectedQuest.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {selectedQuest.objective}
              </p>
              <ul className="mt-3 space-y-1.5 text-xs text-slate-300">
                {selectedQuest.checklist.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-green-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex justify-end">
                <Button variant="info" size="lg" onClick={handleStartDrive}>
                  <Play className="h-4 w-4" />
                  Begin Supervised Drive
                </Button>
              </div>
            </div>
          </div>

          {/* Supervisor Session History */}
          <div className="rounded-2xl border border-slate-800 bg-road-card p-5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-white">
              <History className="h-4 w-4 text-blue-400" />
              <span>Logged Supervised Drives</span>
            </div>
            {appState.supervisorSessions.length === 0 ? (
              <p className="mt-2 text-xs text-slate-400">
                No drives logged yet. Complete a quest above to track hours
                toward your {stateCfg.code} {stateCfg.logbookHoursGoal}-hour
                logbook goal.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {appState.supervisorSessions.slice(0, 6).map((sess) => (
                  <div
                    key={sess.id}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-white">{sess.questTitle}</p>
                      <p className="text-[11px] text-slate-400">
                        {sess.durationMinutes} min · {sess.positives} hazard
                        spots ·{" "}
                        {new Date(sess.completedAt).toLocaleDateString("en-AU")}
                      </p>
                    </div>
                    <span
                      className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-black ${
                        sess.simulatedPassed
                          ? "bg-highway/20 text-green-400"
                          : "bg-pplate/20 text-rose-400"
                      }`}
                    >
                      {sess.simulatedPassed ? "SIM PASS" : "COACH"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PHASE 2: LIVE PASSENGER SCORECARD */}
      {phase === "live" && (
        <div className="space-y-4">
          {/* Live Drive Status Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-regulatory/50 bg-road-card p-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-blue-400">
                <span className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
                Live Silent Assessor Pad
              </span>
              <h2 className="text-base font-black text-white">
                {selectedQuest.title}
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 font-mono text-lg font-black text-lplate">
                {formatElapsed(elapsedSec)}
              </div>
              <Button variant="danger" size="md" onClick={handleEndDrive}>
                <Square className="h-4 w-4" />
                End Drive
              </Button>
            </div>
          </div>

          {lastFlash && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-center text-xs font-bold text-lplate"
            >
              Logged silently: {lastFlash}
            </motion.div>
          )}

          {/* Large Thumb-Friendly Silent Tap Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <button
              onClick={() =>
                handleSilentTap("missedHeadCheck", "Missed Head Check")
              }
              className="flex min-h-[96px] flex-col items-center justify-center rounded-2xl border-2 border-slate-700 bg-road-card p-4 text-center transition-all active:scale-95 active:border-lplate"
            >
              <span className="font-mono text-2xl font-black text-lplate">
                {faults.missedHeadCheck}
              </span>
              <span className="mt-1 text-xs font-extrabold text-white">
                Missed Head Check
              </span>
            </button>

            <button
              onClick={() =>
                handleSilentTap(
                  "brakedBeforeSignalling",
                  "Braked Before Signalling"
                )
              }
              className="flex min-h-[96px] flex-col items-center justify-center rounded-2xl border-2 border-slate-700 bg-road-card p-4 text-center transition-all active:scale-95 active:border-lplate"
            >
              <span className="font-mono text-2xl font-black text-lplate">
                {faults.brakedBeforeSignalling}
              </span>
              <span className="mt-1 text-xs font-extrabold text-white">
                Braked Before Signalling
              </span>
            </button>

            <button
              onClick={() => handleSilentTap("rollingStop", "Rolling Stop")}
              className="flex min-h-[96px] flex-col items-center justify-center rounded-2xl border-2 border-rose-500/40 bg-pplate/10 p-4 text-center transition-all active:scale-95 active:border-pplate"
            >
              <span className="font-mono text-2xl font-black text-rose-400">
                {faults.rollingStop}
              </span>
              <span className="mt-1 text-xs font-extrabold text-white">
                Rolling Stop
              </span>
            </button>

            <button
              onClick={() => handleSilentTap("speedCreep", "Speed Creep")}
              className="flex min-h-[96px] flex-col items-center justify-center rounded-2xl border-2 border-slate-700 bg-road-card p-4 text-center transition-all active:scale-95 active:border-lplate"
            >
              <span className="font-mono text-2xl font-black text-lplate">
                {faults.speedCreep}
              </span>
              <span className="mt-1 text-xs font-extrabold text-white">
                Speed Creep
              </span>
            </button>

            <button
              onClick={() => handleSilentTap("lateIndicator", "Late Indicator")}
              className="flex min-h-[96px] flex-col items-center justify-center rounded-2xl border-2 border-slate-700 bg-road-card p-4 text-center transition-all active:scale-95 active:border-lplate"
            >
              <span className="font-mono text-2xl font-black text-lplate">
                {faults.lateIndicator}
              </span>
              <span className="mt-1 text-xs font-extrabold text-white">
                Late Indicator
              </span>
            </button>

            <button
              onClick={() =>
                handleSilentTap(
                  "verbalIntervention",
                  "Verbal Intervention (Critical)"
                )
              }
              className="flex min-h-[96px] flex-col items-center justify-center rounded-2xl border-2 border-pplate bg-pplate/20 p-4 text-center shadow-glowRed transition-all active:scale-95"
            >
              <span className="font-mono text-2xl font-black text-rose-300">
                {faults.verbalIntervention}
              </span>
              <span className="mt-1 text-xs font-black text-white">
                Verbal Intervention (Critical)
              </span>
            </button>
          </div>

          {/* Positive Reinforcement Wide Button + Undo */}
          <div className="flex gap-3">
            <button
              onClick={() =>
                handleSilentTap("greatHazardSpot", "Great Hazard Spot (+1)")
              }
              className="flex min-h-[76px] flex-1 items-center justify-center gap-3 rounded-2xl border-2 border-highway bg-highway/20 p-4 text-white shadow-glowGreen transition-all active:scale-98"
            >
              <ThumbsUp className="h-6 w-6 text-green-400" />
              <div className="text-left">
                <p className="text-sm font-black text-green-300">
                  Great Hazard Spot (+1)
                </p>
                <p className="text-xs text-slate-300">
                  Count: <span className="font-mono font-black">{positives}</span>
                </p>
              </div>
            </button>

            <button
              onClick={handleUndoLast}
              disabled={tapHistory.length === 0}
              className="flex w-24 flex-col items-center justify-center rounded-2xl border border-slate-700 bg-slate-900 text-xs font-bold text-slate-300 hover:text-white disabled:opacity-40"
            >
              <Undo2 className="h-5 w-5" />
              <span className="mt-1">Undo</span>
            </button>
          </div>
        </div>
      )}

      {/* PHASE 3: POST-DRIVE DEBRIEF */}
      {phase === "debrief" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div
            className={`rounded-2xl border-2 bg-road-card p-6 ${
              simulatedPassed
                ? "border-highway shadow-glowGreen"
                : "border-pplate shadow-glowRed"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                    simulatedPassed
                      ? "bg-highway/20 text-green-400"
                      : "bg-pplate/20 text-rose-400"
                  }`}
                >
                  {simulatedPassed ? (
                    <Trophy className="h-8 w-8" />
                  ) : (
                    <AlertOctagon className="h-8 w-8" />
                  )}
                </div>
                <div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest ${
                      simulatedPassed
                        ? "bg-highway text-white"
                        : "bg-pplate text-white"
                    }`}
                  >
                    {simulatedPassed
                      ? "SIMULATED PDA: PASS"
                      : "SIMULATED PDA: NEEDS COACHING"}
                  </span>
                  <h2 className="mt-1 text-xl font-black text-white">
                    Post-Drive Coaching Debrief
                  </h2>
                  <p className="text-xs text-slate-400">
                    {selectedQuest.title} · +{loggedMinutes} min logged to{" "}
                    {stateCfg.code} logbook
                  </p>
                </div>
              </div>

              <Button
                variant="info"
                size="sm"
                onClick={handleSpeakDebrief}
                disabled={aiLoading || debriefBullets.length === 0}
              >
                <Volume2 className="h-4 w-4" />
                Voice Coach
              </Button>
            </div>

            {/* AI 3-Bullet Coaching Summary */}
            <div className="mt-5 rounded-xl border border-blue-500/30 bg-slate-900/90 p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-400">
                <Sparkles className="h-4 w-4" />
                <span>AI Driving Coach — 3-Point Action Plan</span>
              </div>
              {aiLoading ? (
                <p className="mt-3 text-xs text-slate-400 animate-pulse">
                  Generating warm, personalized coaching bullets for your learner...
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-100">
                  {debriefBullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="mt-1 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-regulatory/25 font-mono text-xs font-black text-blue-300">
                        {i + 1}
                      </span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* State Logbook Progress Bar */}
            <div className="mt-5 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-300">
                  {stateCfg.name} Supervised Logbook Progress
                </span>
                <span className="font-mono text-lplate">
                  {totalLoggedHours} / {stateCfg.logbookHoursGoal} hrs ({logbookPct}%)
                </span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-regulatory transition-all"
                  style={{ width: `${logbookPct}%` }}
                />
              </div>
              {sessionSaved && (
                <p className="mt-2 text-[11px] font-semibold text-green-400">
                  ✓ Session automatically saved to your DriveReady AU logbook.
                </p>
              )}
            </div>

            {/* Quick Fault Summary */}
            <div className="mt-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <div className="rounded-lg bg-slate-900 p-2.5">
                <span className="text-slate-400">Head Checks Missed</span>
                <p className="font-mono text-lg font-black text-white">
                  {faults.missedHeadCheck}
                </p>
              </div>
              <div className="rounded-lg bg-slate-900 p-2.5">
                <span className="text-slate-400">Rolling Stops</span>
                <p className="font-mono text-lg font-black text-rose-400">
                  {faults.rollingStop}
                </p>
              </div>
              <div className="rounded-lg bg-slate-900 p-2.5">
                <span className="text-slate-400">Interventions</span>
                <p className="font-mono text-lg font-black text-rose-400">
                  {faults.verbalIntervention}
                </p>
              </div>
              <div className="rounded-lg bg-slate-900 p-2.5">
                <span className="text-slate-400">Great Hazard Spots</span>
                <p className="font-mono text-lg font-black text-green-400">
                  +{positives}
                </p>
              </div>
            </div>

            {/* Optional Note Box */}
            <div className="mt-4">
              <label className="block text-[11px] font-bold uppercase text-slate-400">
                Supervisor Route Note (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Practised Canning Hwy roundabouts in light rain..."
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-lplate focus:outline-none"
              />
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-3">
              <Button variant="primary" onClick={() => setPhase("select")}>
                <RotateCcw className="h-4 w-4" />
                Log Another Drive
              </Button>
              <Link href="/">
                <Button variant="secondary">Back to Dashboard</Button>
              </Link>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
