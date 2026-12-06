"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CarFront,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  Crown,
  Eye,
  History,
  Link2,
  Lock,
  Sparkles,
  UserCheck,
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
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

function formatTrialTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function SimulatorContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "hpt" ? "hpt" : "road-mock";

  const [appState, setAppState] =
    useState<LocalDriveReadyState>(DEFAULT_LOCAL_STATE);
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<"hpt" | "road-mock">(initialTab);
  const [hptScenarioId, setHptScenarioId] =
    useState<HptScenarioId>("hpt-suburban");
  const [roadScenarioId, setRoadScenarioId] =
    useState<RoadScenarioId>("pda-full-mock");
  const [showDetails, setShowDetails] = useState(false);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [unlockToast, setUnlockToast] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setAppState(driveReadyRepo.getState());
    sync();
    setMounted(true);
    window.addEventListener("driveready-state-change", sync);
    return () => window.removeEventListener("driveready-state-change", sync);
  }, []);

  const activeStudent = useMemo(() => {
    const id = appState.authUser?.studentId ?? appState.activeStudentId;
    return (
      appState.students.find((s) => s.id === id) ?? appState.students[0] ?? null
    );
  }, [appState.authUser?.studentId, appState.activeStudentId, appState.students]);

  const isTrainer = appState.authUser?.role === "trainer";
  const isAllocatedByTrainer = Boolean(activeStudent?.simAllocatedByTrainer);
  const isProSubscribed = isTrainer
    ? appState.trainerSubscriptionActive
    : appState.simSubscriptionActive;
  const hasUnlimitedAccess = isProSubscribed || (!isTrainer && isAllocatedByTrainer);
  const activeTrialRemainingSec = isTrainer
    ? appState.trainerTrialRemainingSec
    : appState.simTrialRemainingSec;
  const isTrialMode = mounted && !hasUnlimitedAccess;
  const trialExpired = isTrialMode && activeTrialRemainingSec <= 0;

  // Live 5-minute free trial countdown (both Students and Trainers!)
  useEffect(() => {
    if (!isTrialMode || trialExpired) return;
    const timer = window.setInterval(() => {
      const next = isTrainer
        ? driveReadyRepo.consumeTrainerTrialSeconds(1)
        : driveReadyRepo.consumeSimTrialSeconds(1);
      setAppState(next);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isTrialMode, trialExpired, isTrainer]);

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

  const handleActivateSubscription = (planName: string) => {
    const updated = isTrainer
      ? driveReadyRepo.activateTrainerSubscription(planName)
      : driveReadyRepo.activateSimSubscription(planName);
    setAppState(updated);
    setUpgradeModalOpen(false);
    setUnlockToast(`★ ${planName} unlocked — Unlimited 2D Sim access active!`);
    window.setTimeout(() => setUnlockToast(null), 3500);
  };

  const hasPassedScenario = (id: SimScenarioId) =>
    appState.simRuns.some((r) => r.scenarioId === id && r.passed);

  if (!mounted) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-800 bg-road-card p-8 text-center text-sm text-slate-400">
        Loading Driving Simulator...
      </div>
    );
  }

  // 5-Minute Trial Expired -> Subscription Unlock Screen (or Trainer Allocation)
  if (trialExpired) {
    return (
      <div className="mx-auto max-w-xl space-y-5 py-4">
        <div className="rounded-2xl border-2 border-lplate/60 bg-road-card p-6 text-center sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-lplate/15 text-lplate">
            <Lock className="h-7 w-7" />
          </div>
          <span className="mt-3 inline-block rounded-full bg-lplate/20 px-3 py-1 font-mono text-[10px] font-black uppercase tracking-wider text-lplate">
            5-Minute Free Trial Ended
          </span>
          <h1 className="mt-2 text-2xl font-black text-white">
            Unlock Unlimited 2D Driving Simulator
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            Your 5-minute free trial is complete! Upgrade to{" "}
            <strong className="text-lplate">DriveReady Student Pro</strong> for
            unlimited cockpit road mocks, turning drills, Head-Cam tracking, and
            Hazard Perception Tests — or ask your driving trainer to allocate
            access to your account.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-3 text-left sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-700 bg-slate-900/90 p-4">
              <p className="text-xs font-black uppercase text-slate-300">
                Monthly Pro
              </p>
              <p className="mt-1 font-mono text-2xl font-black text-white">
                $9.99
                <span className="text-xs font-normal text-slate-400"> /mo</span>
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Unlimited 2D Cockpit Sim, HPT &amp; Head-Cam checks
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-3 w-full"
                onClick={() => handleActivateSubscription("Monthly Pro ($9.99/mo)")}
              >
                Unlock Monthly Pro
              </Button>
            </div>

            <div className="rounded-2xl border-2 border-lplate bg-lplate/10 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-black uppercase text-lplate">
                  Test-Ready Pass
                </p>
                <span className="rounded bg-lplate px-1.5 py-0.5 text-[9px] font-black text-slate-950">
                  BEST VALUE
                </span>
              </div>
              <p className="mt-1 font-mono text-2xl font-black text-white">
                $24.99
                <span className="text-xs font-normal text-slate-300">
                  {" "}
                  /3 mos
                </span>
              </p>
              <p className="mt-1 text-[11px] text-slate-300">
                Full 2D Sim + HPT + All 214 Theory Scenarios
              </p>
              <Button
                variant="primary"
                size="sm"
                className="mt-3 w-full"
                onClick={() =>
                  handleActivateSubscription("Test-Ready Pass ($24.99 / 3 mos)")
                }
              >
                <Crown className="h-3.5 w-3.5" />
                Unlock 3-Month Pass
              </Button>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 border-t border-slate-800 pt-4 text-xs">
            <Link href="/my-trainer">
              <Button variant="success" size="sm">
                <Link2 className="h-3.5 w-3.5" />
                Or Get Allocated by My Trainer →
              </Button>
            </Link>
            <Link href="/quiz/practice">
              <Button variant="secondary" size="sm">
                Continue Free Theory Pool
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Access / 5-Min Trial Status Banner */}
      {unlockToast && (
        <div className="flex items-center gap-2 rounded-xl border border-lplate/50 bg-lplate/15 px-4 py-2 text-xs font-bold text-lplate">
          <Sparkles className="h-4 w-4" />
          {unlockToast}
        </div>
      )}

      {isTrialMode ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-lplate/50 bg-lplate/10 px-4 py-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-lplate">
            <Clock className="h-4 w-4" />
            <span>
              {isTrainer ? "Trainer" : "Student"} Free Trial:{" "}
              <strong className="font-mono text-sm">
                {formatTrialTime(activeTrialRemainingSec)}
              </strong>{" "}
              left · Subscribe for unlimited Theory &amp; 2D Sim.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link href={isTrainer ? "/pricing?tab=trainer" : "/pricing"}>
              <Button variant="secondary" size="sm">
                View Plans
              </Button>
            </Link>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setUpgradeModalOpen(true)}
            >
              <Crown className="h-3.5 w-3.5" />
              Unlock Unlimited
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-highway/50 bg-highway/15 px-4 py-2 text-xs font-bold text-green-300">
          <span className="inline-flex items-center gap-1.5">
            {!isTrainer && isAllocatedByTrainer ? (
              <>
                <UserCheck className="h-4 w-4" />
                2D Sim Allocated by Your Trainer — Unlimited Access
              </>
            ) : (
              <>
                <Crown className="h-4 w-4 text-lplate" />
                {isTrainer
                  ? `Trainer Subscription Active (${appState.trainerSubscriptionPlan ?? "Pro"})`
                  : `DriveReady Pro Active (${appState.simSubscriptionPlan ?? "Subscribed"})`}{" "}
                — Unlimited Access
              </>
            )}
          </span>
        </div>
      )}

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
              {appState.selectedState} · Curving Roads, Timed Turns &amp; Head Cam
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

      {/* Compact Single-Row Scenario Pill Selector */}
      {activeTab === "road-mock" ? (
        <div className="flex flex-wrap items-center gap-2">
          {SIM_SCENARIOS.map((sc) => {
            const active = sc.id === roadScenarioId;
            const passed = hasPassedScenario(sc.id);
            return (
              <button
                key={sc.id}
                onClick={() => setRoadScenarioId(sc.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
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
        <div className="flex flex-wrap items-center gap-2">
          {HPT_SCENARIOS.map((sc) => {
            const active = sc.id === hptScenarioId;
            const passed = hasPassedScenario(sc.id);
            return (
              <button
                key={sc.id}
                onClick={() => setHptScenarioId(sc.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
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

      {/* Subscription Unlock Modal */}
      <Modal
        open={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
        title="Unlock Unlimited 2D Driving Simulator"
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-slate-300">
            Enjoy unlimited access to all 4 curving road scenarios, timed turns,
            Head-Cam mirror checks, and Australian Hazard Perception Tests.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-700 bg-slate-900 p-4">
              <p className="text-xs font-black text-slate-300">Monthly Pro</p>
              <p className="mt-1 font-mono text-xl font-black text-white">
                $9.99/mo
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-3 w-full"
                onClick={() => handleActivateSubscription("Monthly Pro ($9.99/mo)")}
              >
                Unlock Monthly
              </Button>
            </div>
            <div className="rounded-xl border-2 border-lplate bg-lplate/10 p-4">
              <p className="text-xs font-black text-lplate">Test-Ready Pass</p>
              <p className="mt-1 font-mono text-xl font-black text-white">
                $24.99 / 3m
              </p>
              <Button
                variant="primary"
                size="sm"
                className="mt-3 w-full"
                onClick={() =>
                  handleActivateSubscription("Test-Ready Pass ($24.99 / 3 mos)")
                }
              >
                <Crown className="h-3.5 w-3.5" />
                Unlock 3-Month Pass
              </Button>
            </div>
          </div>
          <p className="text-center text-[11px] text-slate-400">
            Connected to a driving instructor? Ask them to click{" "}
            <strong className="text-green-300">Allocate 2D Sim</strong> in their
            Trainer Portal for free student access.
          </p>
        </div>
      </Modal>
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
