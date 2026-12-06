"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertOctagon,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Eye,
  Flag,
  Hand,
  RotateCcw,
  ScanEye,
  ShieldAlert,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import { PdaSnapshot } from "@/lib/pdaScoring";
import { Button } from "@/components/ui/Button";

export interface LiveWarningAlert {
  severity: "danger" | "warning" | "success";
  title: string;
  detail: string;
}

export interface LiveTelemetry {
  speedKmh: number;
  speedLimitKmh: number;
  indicator: "none" | "left" | "right";
  mirrorAgeSec: number; // < 4 is fresh
  headCheckAgeSec: number; // < 3 is fresh
  stopHoldSec: number; // 0..1.5 for stop scenario
  stopCompleted: boolean;
  elapsedSec: number;
  timeLeftSec?: number;
  statusHint: string;
  checkpointProgress?: { current: number; total: number; label: string };
  activeAlert?: LiveWarningAlert | null;
}

interface AssessorHUDProps {
  telemetry: LiveTelemetry;
  snapshot: PdaSnapshot;
  runState: "ready" | "running" | "passed" | "failed";
  muted: boolean;
  headCamEnabled: boolean;
  handGestureEnabled: boolean;
  autoSignalEnabled: boolean;
  onToggleMute: () => void;
  onToggleHeadCam: () => void;
  onToggleHandGesture: () => void;
  onToggleAutoSignal: () => void;
  onRestart: () => void;
  onNextScenario: () => void;
}

export function AssessorHUD({
  telemetry,
  snapshot,
  runState,
  muted,
  headCamEnabled,
  handGestureEnabled,
  autoSignalEnabled,
  onToggleMute,
  onToggleHeadCam,
  onToggleHandGesture,
  onToggleAutoSignal,
  onRestart,
  onNextScenario,
}: AssessorHUDProps) {
  const overSpeed = telemetry.speedKmh > telemetry.speedLimitKmh + 1;
  const mirrorFresh = telemetry.mirrorAgeSec < 4;
  const headCheckFresh = telemetry.headCheckAgeSec < 3;

  return (
    <div className="space-y-2">
      {/* Ultra-Simple Responsive Driving HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-road-card px-2.5 py-2 sm:px-3.5">
        {/* Left: Speed + Limit Sign + Mirror/Blind-Spot Status */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-pplate bg-white font-mono text-xs font-black text-slate-950 shadow">
              {telemetry.speedLimitKmh}
            </div>
            <div className="leading-tight">
              <span
                className={`font-mono text-xl font-black ${
                  overSpeed ? "text-rose-400" : "text-white"
                }`}
              >
                {Math.round(telemetry.speedKmh)}
              </span>
              <span className="ml-1 text-[10px] font-semibold text-slate-400">
                km/h
              </span>
            </div>
          </div>

          <div className="hidden h-6 w-px bg-slate-800 sm:block" />

          <span
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors ${
              mirrorFresh
                ? "border-sky-400/70 bg-sky-500/15 text-sky-300"
                : "border-slate-800 bg-slate-900 text-slate-400"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            {headCamEnabled ? "↑ Mirror" : "Mirror"}
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors ${
              headCheckFresh
                ? "border-lplate/70 bg-lplate/15 text-lplate"
                : "border-slate-800 bg-slate-900 text-slate-400"
            }`}
          >
            <ScanEye className="h-3.5 w-3.5" />
            {headCamEnabled ? "→ Blind Spot" : "Blind Spot"}
          </span>
        </div>

        {/* Right: Hand Gestures + Head Cam + Auto-Signal + Score + Mute */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleHandGesture}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-black transition-all ${
              handGestureEnabled
                ? "border-lplate bg-lplate text-slate-950 shadow-glowYellow"
                : "border-lplate/60 bg-lplate/15 text-lplate hover:bg-lplate/25"
            }`}
          >
            <Hand className="h-3.5 w-3.5" />
            <span>{handGestureEnabled ? "Hand Gestures ON" : "Hand Gestures"}</span>
          </button>

          <button
            type="button"
            onClick={onToggleHeadCam}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-black transition-all ${
              headCamEnabled
                ? "border-highway bg-highway/20 text-green-300 shadow-glowGreen"
                : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white"
            }`}
          >
            {headCamEnabled ? (
              <Camera className="h-3.5 w-3.5" />
            ) : (
              <CameraOff className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">
              {headCamEnabled ? "Head Cam ON" : "Head Cam"}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleAutoSignal}
            title="Automatically flick indicators when steering across lanes or exiting roundabouts"
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors ${
              autoSignalEnabled
                ? "border-blue-500/50 bg-blue-500/15 text-blue-300"
                : "border-slate-800 bg-slate-900 text-slate-400"
            }`}
          >
            <Sparkles className="h-3 w-3" />
            Auto-Signal {autoSignalEnabled ? "ON" : "OFF"}
          </button>

          {telemetry.checkpointProgress && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-highway/40 bg-highway/10 px-2 py-1 font-mono text-[11px] font-black text-green-300">
              <Flag className="h-3 w-3" />
              {telemetry.checkpointProgress.current}/
              {telemetry.checkpointProgress.total}
            </span>
          )}

          {telemetry.timeLeftSec !== undefined && (
            <span
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-[11px] font-black ${
                telemetry.timeLeftSec <= 12
                  ? "border-pplate bg-pplate/25 text-rose-300 animate-pulse"
                  : "border-slate-700 bg-slate-900 text-lplate"
              }`}
              title="Scenario Countdown Timer"
            >
              <Clock className="h-3 w-3" />
              {Math.max(0, Math.ceil(telemetry.timeLeftSec))}s
            </span>
          )}

          <span className="rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-[11px] font-black text-white">
            {snapshot.overallScore}%
          </span>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
            className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-slate-500" />
            ) : (
              <Volume2 className="h-4 w-4 text-lplate" />
            )}
          </button>
        </div>
      </div>

      {/* Single Guidance / Warning Alert Line */}
      <AnimatePresence mode="wait">
        {snapshot.instantFailReason ? (
          <motion.div
            key="instant-fail"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-2.5 rounded-xl border-2 border-pplate bg-pplate/20 px-3.5 py-2 shadow-glowRed"
          >
            <AlertOctagon className="h-5 w-5 flex-shrink-0 text-rose-400" />
            <div className="flex-1 text-xs">
              <span className="font-black uppercase text-rose-300">
                Instant Fail:{" "}
              </span>
              <span className="font-bold text-white">
                {snapshot.instantFailReason}
              </span>
            </div>
          </motion.div>
        ) : telemetry.activeAlert ? (
          <motion.div
            key={`alert-${telemetry.activeAlert.title}`}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`flex items-center justify-between gap-2 rounded-xl border-2 px-3.5 py-2 text-xs ${
              telemetry.activeAlert.severity === "danger"
                ? "border-pplate bg-pplate/25 text-white shadow-glowRed animate-pulse"
                : telemetry.activeAlert.severity === "warning"
                ? "border-lplate bg-lplate/20 text-lplate shadow-glowYellow"
                : "border-highway bg-highway/20 text-green-300 shadow-glowGreen"
            }`}
          >
            <div className="flex items-center gap-2">
              <AlertOctagon className="h-4 w-4 flex-shrink-0" />
              <span>
                <strong className="uppercase">
                  {telemetry.activeAlert.title}:{" "}
                </strong>
                {telemetry.activeAlert.detail}
              </span>
            </div>
            <span className="font-mono text-[11px] opacity-80">
              {telemetry.elapsedSec.toFixed(1)}s
            </span>
          </motion.div>
        ) : (
          <motion.div
            key="hint"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-3.5 py-2 text-xs"
          >
            <span className="font-medium text-slate-200">
              {telemetry.statusHint}
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              {telemetry.elapsedSec.toFixed(1)}s
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* End-of-Run PDA Assessment Scorecard */}
      {(runState === "passed" || runState === "failed") && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-2xl border-2 bg-road-card p-5 ${
            snapshot.passed
              ? "border-highway shadow-glowGreen"
              : "border-pplate shadow-glowRed"
          }`}
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                  snapshot.passed
                    ? "bg-highway/20 text-green-400"
                    : "bg-pplate/20 text-rose-400"
                }`}
              >
                {snapshot.passed ? (
                  <Trophy className="h-6 w-6" />
                ) : (
                  <ShieldAlert className="h-6 w-6" />
                )}
              </div>
              <div>
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest ${
                    snapshot.passed
                      ? "bg-highway text-white"
                      : "bg-pplate text-white"
                  }`}
                >
                  {snapshot.passed ? "PASS" : "FAIL"}
                </span>
                <h3 className="mt-0.5 text-lg font-black text-white">
                  Road Test Score: {snapshot.overallScore}/100
                </h3>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="primary" size="sm" onClick={onRestart}>
                <RotateCcw className="h-4 w-4" />
                Retry
              </Button>
              <Button variant="secondary" size="sm" onClick={onNextScenario}>
                Next Scenario →
              </Button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {snapshot.items.map((item) => (
              <div
                key={item.item}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white">
                    {item.item}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {item.criticalFaults > 0
                      ? `${item.criticalFaults} Critical`
                      : item.faults > 0
                      ? `${item.faults} Minor`
                      : "Clean"}
                  </p>
                </div>
                <span
                  className={`ml-2 font-mono text-sm font-black ${
                    item.status === "FAIL"
                      ? "text-rose-400"
                      : item.status === "WATCH"
                      ? "text-lplate"
                      : "text-green-400"
                  }`}
                >
                  {item.score}%
                </span>
              </div>
            ))}
          </div>

          {snapshot.events.length > 0 && (
            <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Assessor Log
              </p>
              <div className="max-h-32 space-y-1.5 overflow-y-auto pr-1 text-xs">
                {snapshot.events.map((ev, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 rounded-lg bg-slate-900/70 px-2.5 py-1.5"
                  >
                    <span className="font-mono text-[11px] text-slate-500">
                      {ev.timestampSec.toFixed(1)}s
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        ev.severity === "critical"
                          ? "bg-pplate/25 text-rose-300"
                          : ev.severity === "minor"
                          ? "bg-lplate/20 text-lplate"
                          : "bg-highway/20 text-green-300"
                      }`}
                    >
                      {ev.item}
                    </span>
                    <span className="text-slate-200">{ev.message}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {snapshot.passed && (
            <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-green-400">
              <CheckCircle2 className="h-4 w-4" />
              Saved to your Pass Readiness &amp; XP!
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
