"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CarFront,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Gift,
  Layers,
  Link2,
  ShoppingBag,
  Skull,
  Sparkles,
  Sprout,
  Timer,
  Trophy,
  UserCheck,
  Zap,
} from "lucide-react";
import {
  AU_STATE_LIST,
  getStateConfig,
  SpecificAUState,
} from "@/data/states";
import { SEED_QUESTIONS } from "@/data/seedQuestions";
import {
  AllocatedTask,
  BADGE_DEFINITIONS,
  DAILY_MISSIONS,
  DailyMissionDef,
  DEFAULT_LOCAL_STATE,
  driveReadyRepo,
  getDriverRank,
  LocalDriveReadyState,
  POWERUP_SHOP,
  PowerUpType,
} from "@/lib/storage";
import { calculateReadiness } from "@/lib/readinessEngine";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

export default function DashboardPage() {
  const [appState, setAppState] =
    useState<LocalDriveReadyState>(DEFAULT_LOCAL_STATE);
  const [mounted, setMounted] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopToast, setShopToast] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<"quests" | "categories" | "badges">(
    "quests"
  );

  useEffect(() => {
    setAppState(driveReadyRepo.getState());
    setMounted(true);
  }, []);

  const stateCfg = useMemo(
    () => getStateConfig(appState.selectedState),
    [appState.selectedState]
  );
  const readiness = useMemo(() => calculateReadiness(appState), [appState]);
  const rankInfo = useMemo(() => getDriverRank(appState.xp), [appState.xp]);

  const activeStudent = useMemo(
    () =>
      appState.students.find((s) => s.id === appState.activeStudentId) ??
      appState.students[0] ??
      null,
    [appState.students, appState.activeStudentId]
  );

  const pendingTasks = useMemo(
    () =>
      activeStudent
        ? appState.allocatedTasks.filter(
            (t) => t.studentId === activeStudent.id && t.status !== "completed"
          )
        : [],
    [appState.allocatedTasks, activeStudent]
  );

  const nextLesson = useMemo(
    () =>
      activeStudent
        ? appState.lessonBookings.find(
            (b) => b.studentId === activeStudent.id && b.status === "Scheduled"
          ) ?? null
        : null,
    [appState.lessonBookings, activeStudent]
  );

  const handleBuy = (itemId: PowerUpType) => {
    const res = driveReadyRepo.buyPowerUp(itemId);
    setAppState(res.state);
    setShopToast(res.success ? "Power-up added to inventory!" : "Not enough coins.");
    window.setTimeout(() => setShopToast(null), 2000);
  };

  const handleClaim = (id: DailyMissionDef["id"]) => {
    setAppState(driveReadyRepo.claimDailyMission(id));
  };

  const getTaskHref = (task: AllocatedTask): string => {
    switch (task.taskType) {
      case "theory-mock":
        return "/quiz/mock";
      case "theory-category":
        return task.targetCategory
          ? `/quiz/practice?cat=${encodeURIComponent(task.targetCategory)}`
          : "/quiz/practice";
      case "time-attack":
        return "/quiz/time-attack";
      case "hpt-sim":
        return "/simulator?tab=hpt";
      case "road-mock-sim":
        return "/simulator?tab=road-mock";
      case "real-road-drill":
        return "/my-trainer";
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Role / Sign-In Banner */}
      {mounted && !appState.authUser && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-lplate/30 bg-lplate/10 px-4 py-2.5 text-xs">
          <span className="font-semibold text-slate-200">
            New here? Sign in as a{" "}
            <strong className="text-lplate">Student</strong> (zero-knowledge AI
            plan included) or <strong className="text-green-300">Trainer</strong>.
          </span>
          <div className="flex items-center gap-2">
            <Link href="/login?role=student">
              <Button variant="primary" size="sm">
                Student Login
              </Button>
            </Link>
            <Link href="/login?role=trainer">
              <Button variant="secondary" size="sm">
                Trainer Login
              </Button>
            </Link>
          </div>
        </div>
      )}

      {mounted && appState.authUser?.role === "trainer" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-highway/40 bg-highway/15 px-4 py-2.5 text-xs">
          <span className="font-bold text-green-300">
            Signed in as Trainer ({appState.authUser.name}) — previewing student
            dashboard.
          </span>
          <Link href="/trainer">
            <Button variant="success" size="sm">
              Return to Trainer Portal →
            </Button>
          </Link>
        </div>
      )}

      {/* Compact Top Control Bar: State + XP/Coins/Shop */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-road-card px-4 py-3">
        <div className="flex items-center gap-3">
          <select
            aria-label="Select Australian State"
            value={appState.selectedState}
            onChange={(e) =>
              setAppState(
                driveReadyRepo.setSelectedState(e.target.value as SpecificAUState)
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
            Pass {stateCfg.passPercent}% · L-Max{" "}
            {typeof stateCfg.learnerMaxSpeedKmh === "number"
              ? `${stateCfg.learnerMaxSpeedKmh} km/h`
              : "Posted"}{" "}
            · School {stateCfg.schoolZoneSpeedKmh} km/h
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
          <button
            onClick={() => setShopOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 font-mono text-amber-300 hover:bg-amber-500/25"
          >
            <span>🪙 {mounted ? appState.roadCoins : 100}</span>
            <ShoppingBag className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Clean Hero Card: Pass Readiness + Active Student Quick Focus */}
      <section className="flex flex-col items-center justify-between gap-6 rounded-2xl border border-slate-800 bg-road-card p-6 sm:flex-row">
        <ProgressRing
          percentage={mounted ? readiness.overallPct : 0}
          size={146}
          strokeWidth={12}
          label={mounted ? readiness.statusLabel : "Ready"}
        />

        <div className="flex-1 space-y-3 text-center sm:text-left">
          <div>
            <span className="rounded-full bg-slate-800 px-2.5 py-0.5 font-mono text-[10px] font-bold text-lplate">
              RANK {mounted ? rankInfo.current.level : 1} ·{" "}
              {mounted ? rankInfo.current.title : "L-Plate Rookie"} ·{" "}
              {SEED_QUESTIONS.length} AU QUESTIONS
            </span>
            <h1 className="mt-2 text-2xl font-black text-white">
              {stateCfg.testName}
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Start from zero knowledge with your AI study plan, practise the
              full theory pool, and accept your trainer&apos;s invite link to
              manage progress &amp; sessions.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            <Link href="/quiz/practice">
              <Button variant="primary">
                <Layers className="h-4 w-4" />
                Practice Theory Pool
              </Button>
            </Link>
            <Link href="/simulator">
              <Button variant="success">
                <CarFront className="h-4 w-4" />
                {mounted && activeStudent?.simAllocatedByTrainer
                  ? "2D Sim (Trainer Unlocked)"
                  : mounted && appState.simSubscriptionActive
                  ? "2D Sim (Pro)"
                  : mounted && appState.simTrialRemainingSec > 0
                  ? `2D Sim (${Math.ceil(appState.simTrialRemainingSec / 60)}m Trial)`
                  : "Unlock 2D Sim"}
              </Button>
            </Link>
            <Link href="/my-trainer">
              <Button variant="secondary">
                <Link2 className="h-4 w-4 text-green-400" />
                {mounted && appState.trainerLink?.status === "accepted"
                  ? "My Trainer"
                  : "Accept Trainer Link"}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Active AI Study Plan Quick Progress Banner */}
      {mounted && appState.studyPlan && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-highway/40 bg-highway/10 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-highway/20 text-green-400">
              <Sprout className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-black text-white">
                AI Study Plan ({appState.studyPlan.stateCode}) ·{" "}
                {appState.studyPlan.steps.filter((s) => s.completed).length}/
                {appState.studyPlan.steps.length} steps done
              </p>
              <p className="text-[11px] text-slate-300">
                Next:{" "}
                {appState.studyPlan.steps.find((s) => !s.completed)?.title ??
                  "All steps complete!"}
              </p>
            </div>
          </div>
          <Link href="/study-plan">
            <Button variant="success" size="sm">
              Continue Plan →
            </Button>
          </Link>
        </section>
      )}

      {/* Trainer-Assigned Banner (Only shows if active student has a booking or task — super clean!) */}
      {mounted && activeStudent && (nextLesson || pendingTasks.length > 0) && (
        <section className="rounded-2xl border border-regulatory/40 bg-regulatory/10 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-black uppercase tracking-wider text-blue-300">
              Trainer Plan for {activeStudent.name}
            </span>
            {appState.authUser?.role === "trainer" && (
              <Link
                href="/trainer"
                className="text-xs font-bold text-blue-300 hover:underline"
              >
                Manage in Trainer Portal →
              </Link>
            )}
          </div>

          {nextLesson && (
            <p className="mt-2 rounded-xl bg-slate-900/80 px-3 py-2 text-xs text-slate-200">
              📅 <strong className="text-lplate">Next Lesson:</strong>{" "}
              {nextLesson.date} at {nextLesson.startTime} (
              {nextLesson.durationMinutes}m) — {nextLesson.lessonFocus}
            </p>
          )}

          {pendingTasks.length > 0 && (
            <div className="mt-2.5 space-y-2">
              {pendingTasks.slice(0, 2).map((task) => (
                <div
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-900/90 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-bold text-white">{task.title}</span>
                    <span className="ml-2 font-mono text-[10px] text-amber-300">
                      +{task.xpReward} XP · +{task.coinReward} 🪙
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link href={getTaskHref(task)}>
                      <Button variant="primary" size="sm">
                        Start →
                      </Button>
                    </Link>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setAppState(
                          driveReadyRepo.updateTaskStatus(task.id, "completed")
                        )
                      }
                    >
                      Done
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Clean 3-Card Student Hub: Theory Pool, 2D Sim Trial/Pro, & My Trainer */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Card 1: Theory Pool & Mock Exams */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-road-card p-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-lplate/15 p-2.5 text-lplate">
                <BookOpen className="h-5 w-5" />
              </div>
              <span className="font-mono text-[11px] font-bold text-lplate">
                {SEED_QUESTIONS.length} Qs
              </span>
            </div>
            <h2 className="mt-3 text-base font-black text-white">
              Theory Pool &amp; Mock
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Untimed Practice by scenario, Official {stateCfg.code} Mock Exam,
              60s Blitz &amp; Sudden Death.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            <Link href="/quiz/practice">
              <Button variant="primary" size="sm">
                <Layers className="h-3.5 w-3.5" /> Practice
              </Button>
            </Link>
            <Link href="/quiz/mock">
              <Button variant="secondary" size="sm">
                Mock
              </Button>
            </Link>
            <Link href="/quiz/time-attack">
              <Button variant="secondary" size="sm">
                <Timer className="h-3.5 w-3.5 text-orange-400" /> Blitz
              </Button>
            </Link>
            <Link href="/quiz/sudden-death">
              <Button variant="secondary" size="sm">
                <Skull className="h-3.5 w-3.5 text-rose-400" /> SD
              </Button>
            </Link>
            <Link href="/quiz/daily">
              <Button variant="secondary" size="sm">
                <Zap className="h-3.5 w-3.5 text-lplate" /> Daily
              </Button>
            </Link>
          </div>
        </div>

        {/* Card 2: 2D Sim (5-Min Free Trial -> Pro Subscription or Trainer Allocated) */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-road-card p-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-highway/15 p-2.5 text-green-400">
                <CarFront className="h-5 w-5" />
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-black text-lplate">
                {mounted && activeStudent?.simAllocatedByTrainer ? (
                  <span className="text-green-400">✓ TRAINER ALLOCATED</span>
                ) : mounted && appState.simSubscriptionActive ? (
                  <>
                    <Crown className="h-3 w-3" /> PRO UNLIMITED
                  </>
                ) : mounted && appState.simTrialRemainingSec > 0 ? (
                  <>
                    <Clock className="h-3 w-3" />{" "}
                    {Math.floor(appState.simTrialRemainingSec / 60)}:
                    {String(appState.simTrialRemainingSec % 60).padStart(
                      2,
                      "0"
                    )}{" "}
                    TRIAL
                  </>
                ) : (
                  <span className="text-rose-400">TRIAL ENDED</span>
                )}
              </span>
            </div>
            <h2 className="mt-3 text-base font-black text-white">
              2D Driving Simulator
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Try free for 5 minutes with curving turns &amp; Head Cam — unlock
              via Pro subscription or Trainer allocation.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/simulator">
              <Button variant="success" size="sm">
                <CarFront className="h-3.5 w-3.5" />
                {mounted &&
                !activeStudent?.simAllocatedByTrainer &&
                !appState.simSubscriptionActive &&
                appState.simTrialRemainingSec <= 0
                  ? "Unlock 2D Sim"
                  : "Launch 2D Sim"}
              </Button>
            </Link>
          </div>
        </div>

        {/* Card 3: My Driving Trainer (Accept Invite Link -> Progress & Sessions) */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-road-card p-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-regulatory/20 p-2.5 text-blue-400">
                {mounted && appState.trainerLink?.status === "accepted" ? (
                  <UserCheck className="h-5 w-5" />
                ) : (
                  <Link2 className="h-5 w-5" />
                )}
              </div>
              <span className="font-mono text-[10px] font-bold text-blue-300">
                {mounted && appState.trainerLink?.status === "accepted"
                  ? "LINKED"
                  : "INVITE LINK"}
              </span>
            </div>
            <h2 className="mt-3 text-base font-black text-white">
              {mounted && appState.trainerLink?.status === "accepted"
                ? appState.trainerLink.trainerName
                : "Accept Trainer Link"}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {mounted && appState.trainerLink?.status === "accepted"
                ? "Trainer tracks your progress, allocates 2D Sim & books sessions."
                : "Accept your trainer's invite link to share progress & book sessions."}
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/my-trainer">
              <Button variant="info" size="sm">
                <Link2 className="h-3.5 w-3.5" />
                {mounted && appState.trainerLink?.status === "accepted"
                  ? "Book Session"
                  : "Accept Link"}
              </Button>
            </Link>
            <Link href="/study-plan">
              <Button variant="secondary" size="sm">
                <Sprout className="h-3.5 w-3.5 text-green-400" /> AI Plan
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Tidy Tabbed Progress Section (Quests | Categories | Badges) */}
      <section className="rounded-2xl border border-slate-800 bg-road-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5 rounded-xl bg-slate-900 p-1 text-xs font-bold">
            <button
              onClick={() => setDetailTab("quests")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${
                detailTab === "quests"
                  ? "bg-lplate text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Gift className="h-3.5 w-3.5" /> Daily Quests
            </button>
            <button
              onClick={() => setDetailTab("categories")}
              className={`rounded-lg px-3 py-1.5 ${
                detailTab === "categories"
                  ? "bg-lplate text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              10 Categories
            </button>
            <button
              onClick={() => setDetailTab("badges")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${
                detailTab === "badges"
                  ? "bg-lplate text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Trophy className="h-3.5 w-3.5" /> Badges (
              {mounted ? appState.unlockedBadges.length : 0}/
              {BADGE_DEFINITIONS.length})
            </button>
          </div>
        </div>

        {detailTab === "quests" && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {DAILY_MISSIONS.map((m) => {
              const cur = mounted
                ? Math.min(m.target, m.getCurrent(appState.dailyMissions))
                : 0;
              const done = cur >= m.target;
              const claimed =
                mounted && appState.dailyMissions.claimedIds.includes(m.id);
              return (
                <div
                  key={m.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/75 p-3.5"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-white">
                    <span>{m.title}</span>
                    <span className="font-mono text-lplate">
                      {cur}/{m.target}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[11px]">
                    <span className="font-mono text-amber-300">
                      +{m.xpReward} XP · +{m.coinReward} 🪙
                    </span>
                    {claimed ? (
                      <span className="font-bold text-green-400">✓ Claimed</span>
                    ) : done ? (
                      <button
                        onClick={() => handleClaim(m.id)}
                        className="rounded-lg bg-lplate px-2.5 py-1 font-black text-slate-950"
                      >
                        Claim
                      </button>
                    ) : (
                      <span className="text-slate-500">Active</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {detailTab === "categories" && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {readiness.categoryStats.map((cat) => (
              <Link
                key={cat.category}
                href={`/quiz/category?cat=${encodeURIComponent(cat.category)}`}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 text-xs hover:border-lplate"
              >
                <span className="font-bold text-slate-200">{cat.category}</span>
                <span className="flex items-center gap-1 font-mono font-bold text-lplate">
                  {mounted && cat.accuracyPct >= 85 && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-green-400" />
                  )}
                  {mounted ? cat.accuracyPct : 0}%
                </span>
              </Link>
            ))}
          </div>
        )}

        {detailTab === "badges" && (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
            {BADGE_DEFINITIONS.map((b) => {
              const unlocked =
                mounted && appState.unlockedBadges.includes(b.id);
              return (
                <div
                  key={b.id}
                  title={b.description}
                  className={`rounded-xl border p-2.5 text-center ${
                    unlocked
                      ? "border-lplate/60 bg-lplate/10"
                      : "border-slate-800 bg-slate-900/50 opacity-45 grayscale"
                  }`}
                >
                  <div className="text-xl">{b.icon}</div>
                  <p className="mt-1 text-[10px] font-bold text-white">
                    {b.title}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Power-Up Shop Modal */}
      <Modal
        open={shopOpen}
        onClose={() => setShopOpen(false)}
        title="Garage Power-Up Shop"
        borderAccent="yellow"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-black text-amber-300">
            <span>Balance: 🪙 {appState.roadCoins}</span>
            <span className="font-mono text-xs text-slate-300">
              🎯 {appState.inventory.hints5050} · 🚀{" "}
              {appState.inventory.doubleXpTokens} · 🛡️{" "}
              {appState.inventory.shields}
            </span>
          </div>
          {shopToast && (
            <p className="text-center text-xs font-bold text-lplate">
              {shopToast}
            </p>
          )}
          {POWERUP_SHOP.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-xl">{item.icon}</span>
                <div>
                  <p className="text-xs font-extrabold text-white">
                    {item.name}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {item.description}
                  </p>
                </div>
              </div>
              <Button
                variant={appState.roadCoins >= item.cost ? "primary" : "secondary"}
                size="sm"
                disabled={appState.roadCoins < item.cost}
                onClick={() => handleBuy(item.id)}
              >
                🪙 {item.cost}
              </Button>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
