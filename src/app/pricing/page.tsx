"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CarFront,
  CheckCircle2,
  Clock,
  Crown,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Sprout,
  Users,
} from "lucide-react";
import { AU_STATE_LIST } from "@/data/states";
import { SEED_QUESTIONS } from "@/data/seedQuestions";
import {
  DEFAULT_LOCAL_STATE,
  driveReadyRepo,
  LocalDriveReadyState,
} from "@/lib/storage";
import { Button } from "@/components/ui/Button";

function PricingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "trainer" ? "trainer" : "student";

  const [tab, setTab] = useState<"student" | "trainer">(initialTab);
  const [appState, setAppState] =
    useState<LocalDriveReadyState>(DEFAULT_LOCAL_STATE);
  const [mounted, setMounted] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loaded = driveReadyRepo.getState();
    setAppState(loaded);
    if (
      !searchParams.get("tab") &&
      loaded.authUser?.role === "trainer"
    ) {
      setTab("trainer");
    }
    setMounted(true);
  }, [searchParams]);

  const isSignedIn = mounted && appState.authUser !== null;

  const handleChooseStudentPlan = (planName: string) => {
    if (!isSignedIn) {
      router.push(
        `/login?mode=signup&role=student&next=${encodeURIComponent(
          "/pricing?tab=student"
        )}`
      );
      return;
    }
    const next = driveReadyRepo.activateSimSubscription(planName);
    setAppState(next);
    setToast(`★ ${planName} activated! Full Theory Pool & 2D Sim unlocked.`);
    window.setTimeout(() => router.push("/"), 1200);
  };

  const handleChooseTrainerPlan = (planName: string) => {
    if (!isSignedIn || appState.authUser?.role !== "trainer") {
      router.push(
        `/login?mode=signup&role=trainer&next=${encodeURIComponent(
          "/pricing?tab=trainer"
        )}`
      );
      return;
    }
    const next = driveReadyRepo.activateTrainerSubscription(planName);
    setAppState(next);
    setToast(`★ ${planName} activated! Unlimited Trainer Portal & 2D Sim unlocked.`);
    window.setTimeout(() => router.push("/trainer"), 1200);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 py-4">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-road-card p-6 text-center sm:p-10">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-lplate/40 bg-lplate/15 px-3.5 py-1 text-[11px] font-black uppercase tracking-wider text-lplate">
          <Sparkles className="h-3.5 w-3.5" />
          All 8 Australian States · 5-Min Free Trial Included
        </span>
        <h1 className="mx-auto mt-3 max-w-3xl text-3xl font-black tracking-tight text-white sm:text-4xl">
          Full AU Theory Test Pool &amp; 2D Windscreen Driving Simulator
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
          Start with a <strong className="text-lplate">5-minute free trial</strong>{" "}
          across {SEED_QUESTIONS.length}+ road-rule scenarios and our curving 2D
          cockpit simulator with Head-Cam blind-spot tracking — then subscribe
          for unlimited Student or Driving Trainer access.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {!isSignedIn ? (
            <>
              <Link href="/login?mode=signup&role=student">
                <Button variant="primary" size="lg">
                  Start 5-Min Free Student Trial
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/login?mode=signup&role=trainer">
                <Button variant="success" size="lg">
                  <Users className="h-4 w-4" />
                  Trainer 5-Min Trial
                </Button>
              </Link>
            </>
          ) : (
            <Link
              href={appState.authUser?.role === "trainer" ? "/trainer" : "/"}
            >
              <Button variant="secondary" size="lg">
                Return to My Dashboard →
              </Button>
            </Link>
          )}
        </div>

        {/* 8 AU States Badges */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-1.5">
          {AU_STATE_LIST.map((st) => (
            <span
              key={st.code}
              className="rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1 font-mono text-[10px] font-bold text-slate-300"
            >
              {st.code}
            </span>
          ))}
        </div>
      </section>

      {toast && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-highway/60 bg-highway/20 px-4 py-3 text-xs font-bold text-green-300">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Plan Role Switcher: Student vs Driving Trainer */}
      <div className="mx-auto grid max-w-md grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-road-card p-1.5">
        <button
          type="button"
          onClick={() => setTab("student")}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-black transition-all sm:text-sm ${
            tab === "student"
              ? "bg-lplate text-slate-950 shadow-glowYellow"
              : "text-slate-300 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <GraduationCap className="h-4 w-4" />
          Student Plans
        </button>
        <button
          type="button"
          onClick={() => setTab("trainer")}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-black transition-all sm:text-sm ${
            tab === "trainer"
              ? "bg-highway text-white shadow-glowGreen"
              : "text-slate-300 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <Users className="h-4 w-4" />
          Trainer Plans
        </button>
      </div>

      {/* STUDENT SUBSCRIPTION TIERS */}
      {tab === "student" ? (
        <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {/* Free 5-Min Trial */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-road-card p-6">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-0.5 font-mono text-[10px] font-bold text-slate-300">
                <Clock className="h-3 w-3" /> 5-MIN FREE TRIAL
              </span>
              <h2 className="mt-3 text-lg font-black text-white">
                Starter Trial
              </h2>
              <p className="mt-1 font-mono text-3xl font-black text-white">
                $0
                <span className="text-xs font-normal text-slate-400">
                  {" "}
                  / 5 mins
                </span>
              </p>
              <p className="mt-2 text-xs text-slate-400">
                Test the full Theory Pool and 2D Cockpit Simulator free for 5
                minutes before subscribing.
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  5 mins Full Theory Test &amp; Scenario Pool
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  5 mins 2D Cockpit Sim &amp; Head Cam
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  Zero-Knowledge AI Study Plan
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  Accept Trainer Invite Link
                </li>
              </ul>
            </div>
            <div className="mt-6">
              <Link href={isSignedIn ? "/" : "/login?mode=signup&role=student"}>
                <Button variant="secondary" className="w-full">
                  {isSignedIn ? "Continue Trial" : "Sign Up Free"}
                </Button>
              </Link>
            </div>
          </div>

          {/* Student Monthly Pro */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-700 bg-road-card p-6">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/20 px-2.5 py-0.5 font-mono text-[10px] font-black text-blue-300">
                UNLIMITED ACCESS
              </span>
              <h2 className="mt-3 text-lg font-black text-white">
                Student Monthly Pro
              </h2>
              <p className="mt-1 font-mono text-3xl font-black text-white">
                $9.99
                <span className="text-xs font-normal text-slate-400">
                  {" "}
                  /month
                </span>
              </p>
              <p className="mt-2 text-xs text-slate-400">
                Cancel anytime. Full unlimited access to every theory question,
                mock exam &amp; 2D simulation.
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-200">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-lplate" />
                  Unlimited {SEED_QUESTIONS.length}+ AU Theory Pool &amp; Mocks
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-lplate" />
                  Unlimited 2D Windscreen Driving Sim &amp; Turns
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-lplate" />
                  Unlimited Australian Hazard Perception Test (HPT)
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-lplate" />
                  Webcam Head-Cam Mirror &amp; Blind-Spot Sensor
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-lplate" />
                  AI Study Plan &amp; Deep Rule Explanations
                </li>
              </ul>
            </div>
            <div className="mt-6">
              <Button
                variant="info"
                className="w-full"
                onClick={() =>
                  handleChooseStudentPlan("Student Monthly Pro ($9.99/mo)")
                }
              >
                {mounted && appState.simSubscriptionActive
                  ? "★ Active — Switch Plan"
                  : "Unlock Monthly Pro"}
              </Button>
            </div>
          </div>

          {/* Test-Ready 3-Month Pass */}
          <div className="flex flex-col justify-between rounded-2xl border-2 border-lplate bg-lplate/10 p-6 shadow-glowYellow">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-lplate px-2.5 py-0.5 font-mono text-[10px] font-black text-slate-950">
                <Crown className="h-3 w-3" /> BEST VALUE · SAVE 17%
              </span>
              <h2 className="mt-3 text-lg font-black text-white">
                Test-Ready 3-Month Pass
              </h2>
              <p className="mt-1 font-mono text-3xl font-black text-white">
                $24.99
                <span className="text-xs font-normal text-slate-300">
                  {" "}
                  / 3 months
                </span>
              </p>
              <p className="mt-2 text-xs text-slate-300">
                Built to carry you from zero driving knowledge all the way to
                passing your Learner &amp; PDA test.
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-100">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  Everything in Student Monthly Pro
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  All 10 Scenario Practice Pools + Red Flag Vault
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  Full 4-Checkpoint PDA Road Mock + HPT
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  Trainer Link Progress Sync &amp; Session Booking
                </li>
              </ul>
            </div>
            <div className="mt-6">
              <Button
                variant="primary"
                className="w-full"
                onClick={() =>
                  handleChooseStudentPlan("Test-Ready Pass ($24.99 / 3 mos)")
                }
              >
                <Crown className="h-4 w-4" />
                Unlock 3-Month Pass
              </Button>
            </div>
          </div>
        </section>
      ) : (
        /* TRAINER SUBSCRIPTION TIERS */
        <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {/* Trainer 5-Min Trial */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-road-card p-6">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-0.5 font-mono text-[10px] font-bold text-slate-300">
                <Clock className="h-3 w-3" /> 5-MIN FREE TRIAL
              </span>
              <h2 className="mt-3 text-lg font-black text-white">
                Trainer Trial
              </h2>
              <p className="mt-1 font-mono text-3xl font-black text-white">
                $0
                <span className="text-xs font-normal text-slate-400">
                  {" "}
                  / 5 mins
                </span>
              </p>
              <p className="mt-2 text-xs text-slate-400">
                Explore the full Driving Trainer Portal, 2D Sim &amp; student
                invite links free for 5 minutes.
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  5 mins Full Trainer Portal Trial
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  Test Student Bookings &amp; Logbook CSV
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  Preview 2D Cockpit Sim &amp; Theory Pool
                </li>
              </ul>
            </div>
            <div className="mt-6">
              <Link
                href={
                  isSignedIn && appState.authUser?.role === "trainer"
                    ? "/trainer"
                    : "/login?mode=signup&role=trainer"
                }
              >
                <Button variant="secondary" className="w-full">
                  Start Trainer Trial
                </Button>
              </Link>
            </div>
          </div>

          {/* Solo Instructor Pro */}
          <div className="flex flex-col justify-between rounded-2xl border-2 border-highway bg-highway/10 p-6 shadow-glowGreen">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-highway px-2.5 py-0.5 font-mono text-[10px] font-black text-white">
                <ShieldCheck className="h-3 w-3" /> MOST POPULAR FOR TRAINERS
              </span>
              <h2 className="mt-3 text-lg font-black text-white">
                Solo Instructor Pro
              </h2>
              <p className="mt-1 font-mono text-3xl font-black text-white">
                $29
                <span className="text-xs font-normal text-slate-300">
                  {" "}
                  /month
                </span>
              </p>
              <p className="mt-2 text-xs text-slate-300">
                Everything an independent Australian driving instructor needs to
                manage students and allocate 2D Sim access.
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-100">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  Unlimited Student Roster &amp; Invite Links
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  Allocate Unlimited 2D Sim to Your Students
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  Lesson Bookings, Approvals &amp; Payment Status
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  Official Logbook Sign-Off + CSV Export
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  Behaviour Logging &amp; Theory Task Allocation
                </li>
              </ul>
            </div>
            <div className="mt-6">
              <Button
                variant="success"
                className="w-full"
                onClick={() =>
                  handleChooseTrainerPlan("Solo Instructor Pro ($29/mo)")
                }
              >
                {mounted && appState.trainerSubscriptionActive
                  ? "★ Active — Solo Instructor Pro"
                  : "Unlock Solo Instructor Pro"}
              </Button>
            </div>
          </div>

          {/* Driving School Team */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-700 bg-road-card p-6">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-lplate/15 px-2.5 py-0.5 font-mono text-[10px] font-black text-lplate">
                UP TO 10 INSTRUCTORS
              </span>
              <h2 className="mt-3 text-lg font-black text-white">
                Driving School Team
              </h2>
              <p className="mt-1 font-mono text-3xl font-black text-white">
                $79
                <span className="text-xs font-normal text-slate-400">
                  {" "}
                  /month
                </span>
              </p>
              <p className="mt-2 text-xs text-slate-400">
                Built for Australian driving schools managing multiple
                instructors and high learner volumes.
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-200">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-lplate" />
                  Everything in Solo Instructor Pro
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-lplate" />
                  Up to 10 Accredited Instructor Seats
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-lplate" />
                  Unlimited Student 2D Sim &amp; Theory Allocations
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-lplate" />
                  Priority AI Study Plan &amp; School Branding
                </li>
              </ul>
            </div>
            <div className="mt-6">
              <Button
                variant="primary"
                className="w-full"
                onClick={() =>
                  handleChooseTrainerPlan("Driving School Team ($79/mo)")
                }
              >
                Unlock Driving School Team
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* Feature Highlights Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-road-card p-5">
          <BookOpen className="h-5 w-5 text-lplate" />
          <h3 className="mt-2.5 text-sm font-black text-white">
            Full AU Theory Pool
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            {SEED_QUESTIONS.length}+ questions across all 10 official road-rule
            categories with Practice Mode, Mock Exams, and instant handbook
            explanations.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-road-card p-5">
          <CarFront className="h-5 w-5 text-green-400" />
          <h3 className="mt-2.5 text-sm font-black text-white">
            2D Cockpit Sim &amp; Head Cam
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            First-person Australian windscreen view with curving turns, timed
            scenarios, webcam mirror/blind-spot tracking, and HPT hazard clips.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-road-card p-5">
          <Sprout className="h-5 w-5 text-blue-400" />
          <h3 className="mt-2.5 text-sm font-black text-white">
            Zero-Knowledge AI + Trainers
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Brand-new learners get a personalised AI study plan, and accredited
            trainers can link students, log hours, and allocate 2D Sim access.
          </p>
        </div>
      </section>
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl rounded-2xl border border-slate-800 bg-road-card p-8 text-center text-sm text-slate-400">
          Loading Subscriptions...
        </div>
      }
    >
      <PricingContent />
    </Suspense>
  );
}
