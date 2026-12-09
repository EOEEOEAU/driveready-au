"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CarFront,
  CheckCircle2,
  Eye,
  GraduationCap,
  ShieldCheck,
  Sprout,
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
  const [humanVerified, setHumanVerified] = useState(false);

  useEffect(() => {
    const loaded = driveReadyRepo.getState();
    setAppState(loaded);
    // The sample workspace is public, isolated data and needs no account verification.
    setHumanVerified(loaded.authUser?.provider === "demo" || isSessionHumanVerified());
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

  // Progressive 4-Step Learning Status (All steps 1-click accessible — no lock friction)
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
  const step2Done = totalQuestionsAnswered >= 10 || appState.mockExams.length > 0;
  const step3Done = appState.mockExams.some((m) => m.passed);
  const step4Done = appState.simRuns.some((r) => r.passed);

  const completedSteps = [step1Done, step2Done, step3Done, step4Done].filter(
    Boolean
  ).length;

  const mockPassCount = appState.mockExams.filter((m) => m.passed).length;
  const simPassCount = appState.simRuns.filter((r) => r.passed).length;

  const steps = [
    {
      num: 1,
      shortLabel: "Basics",
      title: "Step 1 · Zero-Knowledge Basics & AI Study Plan",
      subtitle: `Start from scratch in ${stateCfg.name}. Visual road signs & personalised AI study roadmap.`,
      done: step1Done,
      metric: appState.studyPlan ? "Plan Ready" : "2 min setup",
      cta: appState.studyPlan ? "Open Study Plan" : "Start Basics",
      href: "/study-plan",
      secondaryHref: null as string | null,
      secondaryCta: null as string | null,
      icon: Sprout,
      accent: "emerald",
    },
    {
      num: 2,
      shortLabel: "Theory Pool",
      title: `Step 2 · Theory Pool (${SEED_QUESTIONS.length} AU Questions)`,
      subtitle:
        "Untimed practice by topic: Give Way, Roundabouts, School Zones & Road Signs.",
      done: step2Done,
      metric: `${totalQuestionsAnswered} answered`,
      cta: "Practise Theory",
      href: "/quiz/practice",
      secondaryHref: null as string | null,
      secondaryCta: null as string | null,
      icon: BookOpen,
      accent: "sky",
    },
    {
      num: 3,
      shortLabel: "Theory Mock",
      title: `Step 3 · Official ${stateCfg.code} Theory Mock Exam`,
      subtitle: `Timed ${stateCfg.testName} simulation — score ${stateCfg.passPercent}%+ before hitting the road.`,
      done: step3Done,
      metric: mockPassCount > 0 ? `${mockPassCount} passed` : `Pass ${stateCfg.passPercent}%`,
      cta: "Take Theory Mock",
      href: "/quiz/mock",
      secondaryHref: null as string | null,
      secondaryCta: null as string | null,
      icon: GraduationCap,
      accent: "amber",
    },
    {
      num: 4,
      shortLabel: "3D Drive & HPT",
      title: "Step 4 · 3D Drive Test (12 Routes) & HPT (20 Clips)",
      subtitle:
        "Practise 12 Australian 3D PDA Road & Parking routes plus 20 Hazard Perception scenarios with 3 live mirrors.",
      done: step4Done,
      metric: `${simPassCount} passed · 12 routes · 20 HPT`,
      cta: "3D Road Test",
      href: "/simulator",
      secondaryHref: "/simulator?tab=hpt",
      secondaryCta: "20-Clip HPT",
      icon: CarFront,
      accent: "rose",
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

  const readinessPct = mounted ? readiness.overallPct : 0;
  const ringCircumference = 2 * Math.PI * 34;
  const ringOffset = ringCircumference * (1 - readinessPct / 100);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Visual Infographic Hero with Autoplaying Background Promo Video */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 p-5 shadow-2xl">
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          poster="/app-store/AppStore-Promo-1200x630.png"
          src="/promo-video.mp4"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-slate-950/85 via-slate-900/70 to-slate-950/90" />
        <div className="relative z-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* SVG Radial Readiness Gauge */}
            <div className="relative flex h-20 w-20 flex-shrink-0 items-center justify-center">
              <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="7"
                />
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  fill="none"
                  stroke={readinessPct >= 75 ? "#22c55e" : "#facc15"}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-black text-white">
                  {readinessPct}%
                </span>
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  Ready
                </span>
              </div>
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-lplate/40 bg-lplate/10 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-lplate">
                1-CLICK AUSTRALIAN LICENCE PATH
              </span>
              <h1 className="mt-1.5 text-xl font-black text-white sm:text-2xl">
                {stateCfg.name} Driving Roadmap
              </h1>
              <p className="mt-0.5 text-xs text-slate-400">
                Theory Mock first, then 3D Road &amp; HPT — jump straight into any step in 1 click.
              </p>
            </div>
          </div>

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
            className="rounded-xl border border-lplate/50 bg-slate-900 px-3 py-2 text-xs font-black text-lplate focus:outline-none"
          >
            {AU_STATE_LIST.map((st) => (
              <option key={st.code} value={st.code}>
                {st.code} — {st.name}
              </option>
            ))}
          </select>
        </div>

        {/* Connected 4-Stage Visual Pipeline (1-Click Nodes) */}
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <Link
                key={s.num}
                href={s.href}
                className={`group relative flex items-center gap-2.5 rounded-2xl border p-2.5 transition-all hover:-translate-y-0.5 ${
                  s.done
                    ? "border-highway/50 bg-highway/15 text-white"
                    : "border-slate-800 bg-slate-900/80 text-slate-200 hover:border-lplate/60"
                }`}
              >
                <div
                  className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl font-black ${
                    s.done
                      ? "bg-highway text-white"
                      : "bg-lplate/15 text-lplate group-hover:bg-lplate group-hover:text-slate-950"
                  }`}
                >
                  {s.done ? <CheckCircle2 className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Step 0{s.num}
                  </p>
                  <p className="truncate text-xs font-black text-white">
                    {s.shortLabel}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Infographic Telemetry Strip */}
        <div className="mt-3 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 px-2 py-2">
            <p className="text-sm font-black text-lplate">{mounted ? completedSteps : 0}/4</p>
            <p className="text-[10px] text-slate-400">Steps Done</p>
          </div>
          <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 px-2 py-2">
            <p className="text-sm font-black text-sky-300">{mounted ? totalQuestionsAnswered : 0}</p>
            <p className="text-[10px] text-slate-400">Theory Qs</p>
          </div>
          <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 px-2 py-2">
            <p className="text-sm font-black text-amber-300">{mounted ? mockPassCount : 0}</p>
            <p className="text-[10px] text-slate-400">Mock Passes</p>
          </div>
          <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 px-2 py-2">
            <p className="text-sm font-black text-green-400">{mounted ? simPassCount : 0}</p>
            <p className="text-[10px] text-slate-400">3D / HPT Passes</p>
          </div>
        </div>
        </div>
      </div>

      {/* Visual Infographic Step Cards (Theory Mock ABOVE 3D Drive Test, 1-Click Launch) */}
      <div className="grid gap-3 sm:grid-cols-2">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.num}
              className={`flex flex-col justify-between rounded-2xl border-2 p-5 transition-all ${
                step.done
                  ? "border-highway/50 bg-highway/10"
                  : "border-slate-800 bg-road-card hover:border-lplate/60"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl ${
                        step.done
                          ? "bg-highway/25 text-green-400"
                          : "bg-lplate/15 text-lplate"
                      }`}
                    >
                      {step.done ? (
                        <CheckCircle2 className="h-6 w-6" />
                      ) : (
                        <Icon className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <span className="font-mono text-[10px] font-black uppercase tracking-widest text-slate-400">
                        {step.metric}
                      </span>
                      <h2 className="text-sm font-black text-white sm:text-base">
                        {step.title}
                      </h2>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                      step.done
                        ? "bg-highway text-white"
                        : "bg-lplate text-slate-950"
                    }`}
                  >
                    {step.done ? "Done" : "Ready"}
                  </span>
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                  {step.subtitle}
                </p>

                {/* Step-Specific Visual Infographic Graphic */}
                {step.num === 1 && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-600 text-[9px] font-black text-white">
                      STOP
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-red-500 bg-white text-[10px] font-black text-slate-950">
                      40
                    </span>
                    <span className="flex h-7 items-center rounded-lg bg-amber-400 px-2 text-[9px] font-black text-slate-950">
                      GIVE WAY
                    </span>
                    <span className="ml-auto text-[10px] font-bold text-emerald-300">
                      AI Sign Guide →
                    </span>
                  </div>
                )}

                {step.num === 2 && (
                  <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                    <div className="flex justify-between text-[10px] font-bold text-slate-400">
                      <span>Theory Mastery</span>
                      <span className="text-sky-300">
                        {Math.min(100, Math.round((totalQuestionsAnswered / 25) * 100))}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-sky-400 transition-all"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((totalQuestionsAnswered / 25) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {step.num === 3 && (
                  <div className="mt-3 flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-950/30 px-3 py-2">
                    <span className="text-[11px] font-bold text-amber-200">
                      {stateCfg.testName}
                    </span>
                    <span className="rounded-md bg-amber-400 px-2 py-0.5 font-mono text-[10px] font-black text-slate-950">
                      Pass ≥ {stateCfg.passPercent}%
                    </span>
                  </div>
                )}

                {step.num === 4 && (
                  <div className="mt-3 grid grid-cols-3 gap-1.5 text-center">
                    <div className="rounded-lg border border-slate-800 bg-slate-950/70 py-1.5">
                      <p className="text-xs font-black text-green-400">12</p>
                      <p className="text-[9px] text-slate-400">Road Routes</p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-950/70 py-1.5">
                      <p className="text-xs font-black text-lplate">20</p>
                      <p className="text-[9px] text-slate-400">HPT Clips</p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-950/70 py-1.5">
                      <p className="text-xs font-black text-sky-300">3x</p>
                      <p className="text-[9px] text-slate-400">Live Mirrors</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Link href={step.href} className="flex-1">
                  <Button
                    variant={step.done ? "secondary" : "primary"}
                    size="sm"
                    className="w-full justify-center"
                  >
                    {step.cta}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
                {step.secondaryHref && step.secondaryCta && (
                  <Link href={step.secondaryHref}>
                    <Button variant="secondary" size="sm">
                      <Eye className="h-3.5 w-3.5 text-lplate" />
                      {step.secondaryCta}
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
