"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CarFront,
  CheckCircle2,
  Eye,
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
import { Driving3DSimulator } from "@/components/sim/Driving3DSimulator";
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

  useEffect(() => {
    setAppState(driveReadyRepo.getState());
  }, []);

  const isTrainer = appState.authUser?.role === "trainer";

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
              3D Driving &amp; Parking Simulator
            </h1>
            <p className="text-xs text-slate-400">
              {appState.selectedState} · 3D Road Practical, Reverse &amp; Parallel Parking + Hand Gestures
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
            3D Road &amp; Parking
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

      {/* Main 3D Driving & Parking / Hazard Viewport */}
      {activeTab === "road-mock" ? (
        <Driving3DSimulator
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
