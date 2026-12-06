"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CarFront,
  CheckCircle2,
  Flame,
  GraduationCap,
  Link2,
  Lock,
  ShieldCheck,
  Sparkles,
  Sprout,
  Unlock,
} from "lucide-react";
import {
  AU_STATE_LIST,
  getStateConfig,
  SpecificAUState,
} from "@/data/states";
import { SEED_QUESTIONS } from "@/data/seedQuestions";
import {
  DEFAULT_LOCAL_STATE,
  driveReadyRepo,
  LocalDriveReadyState,
} from "@/lib/storage";
import { calculateReadiness } from "@/lib/readinessEngine";
import { Button } from "@/components/ui/Button";
import {
  HumanVerification,
  isSessionHumanVerified,
} from "@/components/ui/HumanVerification";

export default function DashboardPage() {
  const [appState, setAppState] =
    useState<LocalDriveReadyState>(DEFAULT_LOCAL_STATE);
  const [mounted, setMounted] = useState(false);
  const [unlockAllOverride, setUnlockAllOverride] = useState(false);
  const [humanVerified, setHumanVerified] = useState(false);

  useEffect(() => {
    const loaded = driveReadyRepo.getState();
    setAppState(loaded);
    if (loaded.authUser?.knowledgeLevel === "ready-for-test") {
      setUnlockAllOverride(true);
    }
    setHumanVerified(isSessionHumanVerified());
    setMounted(true);
  }, []);

  const stateCfg = useMemo(
    () => getStateConfig(appState.selectedState),
    [appState.selectedState]
  );
  const readiness = useMemo(() => calculateReadiness(appState), [appState]);

  const activeStudent = useMemo(
    () =>
      appState.students.find((s) => s.id === appState.activeStudentId) ??
      appState.students[0] ??
      null,
    [appState.students, appState.activeStudentId]
  );

  // Progressive 4-Step Learning Unlock Status
  const totalQuestionsAnswered = useMemo(
    () =>
      Object.values(appState.questionProgress).reduce(
        (sum, p) => sum + p.attempts,
        0
      ),
    [appState.questionProgress]
  );

  const step1Done =
    Boolean(appState.studyPlan) || totalQuestionsAnswered >= 3;
  const step2Unlocked = unlockAllOverride || step1Done;
  const step2Done = totalQuestionsAnswered >= 10 || appState.mockExams.length > 0;
  const step3Unlocked =
    unlockAllOverride ||
    step2Done ||
    Boolean(activeStudent?.simAllocatedByTrainer);
  const step3Done = appState.simRuns.length > 0;
  const step4Unlocked = unlockAllOverride || step3Done;
  const step4Done =
    appState.mockExams.some((m) => m.passed) ||
    appState.trainerLink?.status === "accepted";

  const completedSteps = [step1Done, step2Done, step3Done, step4Done].filter(
    Boolean
  ).length;

  const steps = [
    {
      num: 1,
      title: "Step 1 · Zero-Knowledge Basics & AI Study Plan",
      subtitle: `Start from scratch in ${stateCfg.name}. Build your AI roadmap and learn essential road signs.`,
      unlocked: true,
      done: step1Done,
      requirement: "Ready to start now",
      cta: appState.studyPlan ? "Continue AI Study Plan" : "Start Step 1",
      href: "/study-plan",
      icon: Sprout,
    },
    {
      num: 2,
      title: `Step 2 · Theory Pool Practice (${SEED_QUESTIONS.length} AU Questions)`,
      subtitle:
        "Practise untimed questions by scenario (Give Way, Roundabouts, School Zones, Signs) until confident.",
      unlocked: step2Unlocked,
      done: step2Done,
      requirement: `Complete Step 1 (or answer 10 questions — ${Math.min(
        totalQuestionsAnswered,
        10
      )}/10 done)`,
      cta: "Open Theory Pool",
      href: "/quiz/practice",
      icon: BookOpen,
    },
    {
      num: 3,
      title: "Step 3 · 2D Cockpit Driving Sim & Hazard Test",
      subtitle:
        "Drive behind the windscreen with curving turns, realistic engine audio, Head Cam checks & HPT.",
      unlocked: step3Unlocked,
      done: step3Done,
      requirement: "Answer 10+ theory questions in Step 2 to unlock",
      cta: "Drive 2D Simulator",
      href: "/simulator",
      icon: CarFront,
    },
    {
      num: 4,
      title: `Step 4 · Official ${stateCfg.code} Mock Exam & My Trainer`,
      subtitle: `Pass the timed ${stateCfg.testName} (${stateCfg.passPercent}%) and link your driving trainer for real road sessions.`,
      unlocked: step4Unlocked,
      done: step4Done,
      requirement: "Complete 1 run in the 2D Simulator (Step 3) to unlock",
      cta: "Take Official Mock",
      href: "/quiz/mock",
      secondaryCta:
        appState.trainerLink?.status === "accepted"
          ? "My Trainer"
          : "Accept Trainer Link",
      secondaryHref: "/my-trainer",
      icon: GraduationCap,
    },
  ];

  if (mounted && !humanVerified) {
    return (
      <div className="mx-auto max-w-md space-y-5 py-10">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-slate-950 bg-lplate text-3xl font-black text-slate-950 shadow-glowYellow">
            <ShieldCheck className="h-7 w-7 text-slate-950" />
          </div>
          <h1 className="mt-4 text-2xl font-black tracking-tight text-white">
            Quick Human Check
          </h1>
          <p className="mt-1.5 text-xs text-slate-400">
            Verify you&apos;re human to enter DriveReady AU and start your
            4-step Australian driving path.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-road-card p-6">
          <HumanVerification onVerified={setHumanVerified} />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Trainer Preview Notice */}
      {mounted && appState.authUser?.role === "trainer" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-highway/40 bg-highway/15 px-4 py-2.5 text-xs">
          <span className="font-bold text-green-300">
            Signed in as Trainer ({appState.authUser.name})
          </span>
          <Link href="/trainer">
            <Button variant="success" size="sm">
              Open Trainer Portal →
            </Button>
          </Link>
        </div>
      )}

      {/* Simple Top Bar: State + Progress */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-road-card px-4 py-3">
        <div className="flex items-center gap-3">
          <select
            aria-label="Select Australian State"
            value={appState.selectedState}
            onChange={(e) =>
              setAppState(
                driveReadyRepo.setSelectedState(
                  e.target.value as SpecificAUState
                )
              )
            }
            className="rounded-xl border border-lplate/50 bg-slate-900 px-3 py-1.5 text-xs font-black text-lplate focus:outline-none"
          >
            {AU_STATE_LIST.map((st) => (
              <option key={st.code} value={st.code}>
                {st.code} — {st.name}
              </option>
            ))}
          </select>
          <span className="hidden text-xs text-slate-400 sm:inline">
            Readiness:{" "}
            <strong className="font-mono text-white">
              {mounted ? readiness.overallPct : 0}%
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs font-black">
          <span className="inline-flex items-center gap-1 rounded-xl bg-lplate/10 px-2.5 py-1.5 font-mono text-lplate">
            <Sparkles className="h-3.5 w-3.5" />
            {mounted ? appState.xp : 0} XP
          </span>
          <span className="inline-flex items-center gap-1 rounded-xl bg-orange-500/10 px-2.5 py-1.5 font-mono text-orange-300">
            <Flame className="h-3.5 w-3.5" />
            {mounted ? appState.dailyStreak : 0}d
          </span>
        </div>
      </div>

      {/* Simple Step-by-Step Header */}
      <div className="rounded-2xl border border-slate-800 bg-road-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-black text-white">
              Your 4-Step Driving Path ({stateCfg.code})
            </h1>
            <p className="mt-0.5 text-xs text-slate-400">
              Complete each step in order to unlock the next level — simple and
              stress-free.
            </p>
          </div>
          <span className="rounded-full bg-highway/20 px-3 py-1 font-mono text-xs font-black text-green-300">
            {mounted ? completedSteps : 0} / 4 Steps
          </span>
        </div>

        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-900">
          <div
            className="h-full rounded-full bg-lplate transition-all duration-300"
            style={{ width: `${Math.round(((mounted ? completedSteps : 0) / 4) * 100)}%` }}
          />
        </div>
      </div>

      {/* Clean 4-Step Unlocking Roadmap Cards */}
      <div className="space-y-3">
        {steps.map((step) => {
          const Icon = step.icon;
          const isCurrent = step.unlocked && !step.done;
          if (mounted && !humanVerified) {
    return (
      <div className="mx-auto max-w-md space-y-5 py-10">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-slate-950 bg-lplate text-3xl font-black text-slate-950 shadow-glowYellow">
            <ShieldCheck className="h-7 w-7 text-slate-950" />
          </div>
          <h1 className="mt-4 text-2xl font-black tracking-tight text-white">
            Quick Human Check
          </h1>
          <p className="mt-1.5 text-xs text-slate-400">
            Verify you&apos;re human to enter DriveReady AU and start your
            4-step Australian driving path.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-road-card p-6">
          <HumanVerification onVerified={setHumanVerified} />
        </div>
      </div>
    );
  }

  return (
            <div
              key={step.num}
              className={`rounded-2xl border-2 p-5 transition-all ${
                step.done
                  ? "border-highway/50 bg-highway/10"
                  : isCurrent
                  ? "border-lplate bg-road-card shadow-glowYellow"
                  : "border-slate-800 bg-road-card/60 opacity-75"
              }`}
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl ${
                      step.done
                        ? "bg-highway/25 text-green-400"
                        : step.unlocked
                        ? "bg-lplate/20 text-lplate"
                        : "bg-slate-800 text-slate-500"
                    }`}
                  >
                    {step.done ? (
                      <CheckCircle2 className="h-6 w-6" />
                    ) : step.unlocked ? (
                      <Icon className="h-5 w-5" />
                    ) : (
                      <Lock className="h-5 w-5" />
                    )}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-black text-white sm:text-base">
                        {step.title}
                      </h2>
                      {step.done ? (
                        <span className="rounded-full bg-highway px-2 py-0.5 text-[10px] font-black uppercase text-white">
                          Done
                        </span>
                      ) : step.unlocked ? (
                        <span className="rounded-full bg-lplate px-2 py-0.5 text-[10px] font-black uppercase text-slate-950">
                          Unlocked
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-black uppercase text-slate-400">
                          Locked
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {step.subtitle}
                    </p>
                    {!step.unlocked && (
                      <p className="mt-1.5 text-[11px] font-semibold text-amber-300">
                        🔒 {step.requirement}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-shrink-0 flex-wrap items-center gap-2">
                  {step.unlocked ? (
                    <>
                      <Link href={step.href}>
                        <Button
                          variant={step.done ? "secondary" : "primary"}
                          size="sm"
                        >
                          {step.cta}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                      {step.secondaryHref && step.secondaryCta && (
                        <Link href={step.secondaryHref}>
                          <Button variant="success" size="sm">
                            <Link2 className="h-3.5 w-3.5" />
                            {step.secondaryCta}
                          </Button>
                        </Link>
                      )}
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-500">
                      <Lock className="h-3.5 w-3.5" />
                      Locked
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Subtle Skip-Ahead Toggle for Experienced Learners */}
      {mounted && !unlockAllOverride && (!step2Unlocked || !step3Unlocked || !step4Unlocked) && (
        <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-2.5 text-xs text-slate-400">
          <span>Already know the basics and want to jump ahead?</span>
          <button
            type="button"
            onClick={() => setUnlockAllOverride(true)}
            className="inline-flex items-center gap-1 font-bold text-lplate hover:underline"
          >
            <Unlock className="h-3.5 w-3.5" />
            Unlock All Steps
          </button>
        </div>
      )}
    </div>
  );
}
