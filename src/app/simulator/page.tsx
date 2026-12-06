"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CarFront,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Eye,
  History,
  XCircle,
} from "lucide-react";
import {
  HPT_SCENARIOS,
  HptScenarioId,
  PdaSnapshot,
  RoadScenarioId,
  SIM_SCENARIOS,
  SimScenarioId,
} from "@/lib/pdaScoring";
import {
  DEFAULT_LOCAL_STATE,
  driveReadyRepo,
  LocalDriveReadyState,
} from "@/lib/storage";
import { DrivingCanvas } from "@/components/sim/DrivingCanvas";
import { HazardCanvas } from "@/components/sim/HazardCanvas";

function SimulatorContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "hpt" ? "hpt" : "road-mock";

  const [appState, setAppState] =
    useState<LocalDriveReadyState>(DEFAULT_LOCAL_STATE);
  const [activeTab, setActiveTab] = useState<"hpt" | "road-mock">(initialTab);
  const [hptScenarioId, setHptScenarioId] =
    useState<HptScenarioId>("hpt-suburban");
  const [roadScenarioId, setRoadScenarioId] =
    useState<RoadScenarioId>("pda-full-mock");
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    setAppState(driveReadyRepo.getState());
  }, []);

  const isTrainer = appState.authUser?.role === "trainer";
  const activeRoadScenario =
    SIM_SCENARIOS.find((s) => s.id === roadScenarioId) ?? SIM_SCENARIOS[0];
  const activeHptScenario =
    HPT_SCENARIOS.find((s) => s.id === hptScenarioId) ?? HPT_SCENARIOS[0];

  const handleRunComplete = useCallback(
    async (result: {
      scenarioId: SimScenarioId;
      scenarioTitle: string;
      snapshot: PdaSnapshot;
      durationSeconds: number;
    }) => {
      const current = driveReadyRepo.getState();
      const updated = await driveReadyRepo.saveSimRun({
        id: `sim-${Date.now()}`,
        stateCode: current.selectedState,
        scenarioId: result.scenarioId,
        scenarioTitle: result.scenarioTitle,
        passed: result.snapshot.passed,
        score: result.snapshot.overallScore,
        durationSeconds: result.durationSeconds,
        instantFailReason: result.snapshot.instantFailReason ?? undefined,
        pdaBreakdown: result.snapshot.items,
        events: result.snapshot.events,
        completedAt: new Date().toISOString(),
      });
      setAppState(updated);
    },
    []
  );

  const handleNextRoadScenario = useCallback(() => {
    const idx = SIM_SCENARIOS.findIndex((s) => s.id === roadScenarioId);
    const next = SIM_SCENARIOS[(idx + 1) % SIM_SCENARIOS.length];
    setRoadScenarioId(next.id);
  }, [roadScenarioId]);

  const handleNextHptScenario = useCallback(() => {
    const idx = HPT_SCENARIOS.findIndex((s) => s.id === hptScenarioId);
    const next = HPT_SCENARIOS[(idx + 1) % HPT_SCENARIOS.length];
    setHptScenarioId(next.id);
  }, [hptScenarioId]);

  const hasPassedScenario = (id: SimScenarioId) =>
    appState.simRuns.some((r) => r.scenarioId === id && r.passed);

  return (
    <div className="space-y-4">
      {/* Compact Header + Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href={isTrainer ? "/trainer" : "/"}
            className="rounded-xl border border-slate-700 bg-road-card p-2 text-slate-300 hover:text-white"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-lg font-black tracking-tight text-white">
              Driving Simulator
            </h1>
            <p className="text-xs text-slate-400">
              {appState.selectedState} · Hand Gestures, Touch Pedals &amp; Head Cam
            </p>
          </div>
        </div>

        {/* Segmented Mode Toggle */}
        <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-road-card p-1">
          <button
            onClick={() => setActiveTab("road-mock")}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-black transition-all ${
              activeTab === "road-mock"
                ? "bg-highway text-white shadow-glowGreen"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <CarFront className="h-4 w-4" />
            Practical Road
          </button>
          <button
            onClick={() => setActiveTab("hpt")}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-black transition-all ${
              activeTab === "hpt"
                ? "bg-lplate text-slate-950 shadow-glowYellow"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Eye className="h-4 w-4" />
            Hazard Test (HPT)
          </button>
        </div>
      </div>

      {/* Compact Mobile-Scrollable Scenario Pill Selector */}
      {activeTab === "road-mock" ? (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
          {SIM_SCENARIOS.map((sc) => {
            const active = sc.id === roadScenarioId;
            const passed = hasPassedScenario(sc.id);
            return (
              <button
                key={sc.id}
                onClick={() => setRoadScenarioId(sc.id)}
                className={`inline-flex flex-shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                  active
                    ? "border-highway bg-highway/15 text-white"
                    : "border-slate-800 bg-road-card text-slate-300 hover:border-slate-600"
                }`}
              >
                <span>{sc.shortTitle}</span>
                <span className="font-mono text-[10px] text-slate-400">
                  {sc.speedLimitLabel}
                </span>
                {passed && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-green-400" />
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
          {HPT_SCENARIOS.map((sc) => {
            const active = sc.id === hptScenarioId;
            const passed = hasPassedScenario(sc.id);
            return (
              <button
                key={sc.id}
                onClick={() => setHptScenarioId(sc.id)}
                className={`inline-flex flex-shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                  active
                    ? "border-lplate bg-lplate/15 text-lplate"
                    : "border-slate-800 bg-road-card text-slate-300 hover:border-slate-600"
                }`}
              >
                <span>{sc.title}</span>
                <span className="font-mono text-[10px] text-slate-400">
                  {sc.hazardsCount} hazards
                </span>
                {passed && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-green-400" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Windscreen Driving / Hazard Canvas */}
      {activeTab === "road-mock" ? (
        <DrivingCanvas
          scenarioId={roadScenarioId}
          onRunComplete={handleRunComplete}
          onNextScenario={handleNextRoadScenario}
        />
      ) : (
        <HazardCanvas
          scenarioId={hptScenarioId}
          onComplete={handleRunComplete}
          onNextScenario={handleNextHptScenario}
        />
      )}

      {/* Collapsible Tips & Recent History Drawer */}
      <div className="rounded-2xl border border-slate-800 bg-road-card">
        <button
          onClick={() => setShowDetails((v) => !v)}
          className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-bold text-slate-300 hover:text-white"
        >
          <span className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-lplate" />
            Checklist, Tips &amp; Recent Runs ({appState.simRuns.length})
          </span>
          {showDetails ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {showDetails && (
          <div className="grid grid-cols-1 gap-4 border-t border-slate-800 p-4 lg:grid-cols-2">
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-slate-400">
                {activeTab === "hpt"
                  ? `HPT Tips — ${activeHptScenario.title}`
                  : `Pass Checklist — ${activeRoadScenario.shortTitle}`}
              </p>
              <ul className="mt-2.5 space-y-2 text-xs text-slate-300">
                {(activeTab === "hpt"
                  ? activeHptScenario.tips
                  : activeRoadScenario.checklist
                ).map((step, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-lplate/20 font-mono text-[10px] font-black text-lplate">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-400">
                <History className="h-3.5 w-3.5 text-blue-400" />
                Recent Runs
              </p>
              {appState.simRuns.length === 0 ? (
                <p className="mt-2.5 text-xs text-slate-400">
                  No runs yet. Finish a test to record your score and earn XP.
                </p>
              ) : (
                <div className="mt-2.5 max-h-40 space-y-2 overflow-y-auto pr-1">
                  {appState.simRuns.slice(0, 6).map((run) => (
                    <div
                      key={run.id}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        {run.passed ? (
                          <CheckCircle2 className="h-4 w-4 text-green-400" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-400" />
                        )}
                        <div>
                          <p className="font-bold text-white">
                            {run.scenarioTitle}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {run.instantFailReason
                              ? run.instantFailReason
                              : `${run.durationSeconds}s · Competent`}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`font-mono font-black ${
                          run.passed ? "text-green-400" : "text-rose-400"
                        }`}
                      >
                        {run.score}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SimulatorPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-800 bg-road-card p-8 text-center text-sm text-slate-400">
          Loading Driving Simulator...
        </div>
      }
    >
      <SimulatorContent />
    </Suspense>
  );
}
