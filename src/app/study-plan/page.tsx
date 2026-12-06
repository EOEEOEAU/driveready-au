"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  HelpCircle,
  RefreshCw,
  Send,
  Sparkles,
  Sprout,
} from "lucide-react";
import { AU_STATE_LIST, getStateConfig, SpecificAUState } from "@/data/states";
import {
  AiStudyPlan,
  DEFAULT_LOCAL_STATE,
  driveReadyRepo,
  KnowledgeLevel,
  LocalDriveReadyState,
} from "@/lib/storage";
import { Button } from "@/components/ui/Button";

const BEGINNER_QUICK_QUESTIONS = [
  "Who gives way at an Australian roundabout?",
  "What is the difference between a STOP sign and GIVE WAY sign?",
  "What does 'Keep Left Unless Overtaking' mean?",
  "When do 40 km/h School Zones apply?",
];

export default function StudyPlanPage() {
  const [appState, setAppState] =
    useState<LocalDriveReadyState>(DEFAULT_LOCAL_STATE);
  const [mounted, setMounted] = useState(false);

  // Generator form state
  const [showBuilder, setShowBuilder] = useState(false);
  const [knowledgeLevel, setKnowledgeLevel] = useState<KnowledgeLevel>("zero");
  const [goal, setGoal] = useState("Pass Learner Theory & Practical Test");
  const [targetWeeks, setTargetWeeks] = useState<number>(4);
  const [dailyMinutes, setDailyMinutes] = useState<number>(20);
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Beginner AI Q&A state
  const [qaInput, setQaInput] = useState("");
  const [qaLoading, setQaLoading] = useState(false);
  const [qaAnswer, setQaAnswer] = useState<{
    question: string;
    answer: string;
  } | null>(null);

  useEffect(() => {
    const loaded = driveReadyRepo.getState();
    setAppState(loaded);
    if (loaded.authUser?.knowledgeLevel) {
      setKnowledgeLevel(loaded.authUser.knowledgeLevel);
    }
    setShowBuilder(!loaded.studyPlan);
    setMounted(true);
  }, []);

  const stateCfg = useMemo(
    () => getStateConfig(appState.selectedState),
    [appState.selectedState]
  );

  const plan = appState.studyPlan;

  const progress = useMemo(() => {
    if (!plan || plan.steps.length === 0) {
      return { done: 0, total: 0, pct: 0, nextStep: null };
    }
    const done = plan.steps.filter((s) => s.completed).length;
    const total = plan.steps.length;
    const nextStep = plan.steps.find((s) => !s.completed) ?? null;
    return {
      done,
      total,
      pct: Math.round((done / total) * 100),
      nextStep,
    };
  }, [plan]);

  const groupedWeeks = useMemo(() => {
    if (!plan) return [];
    const map = new Map<
      number,
      { week: number; title: string; steps: AiStudyPlan["steps"] }
    >();
    for (const step of plan.steps) {
      const existing = map.get(step.week);
      if (existing) {
        existing.steps.push(step);
      } else {
        map.set(step.week, {
          week: step.week,
          title: step.weekTitle,
          steps: [step],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.week - b.week);
  }, [plan]);

  const handleGeneratePlan = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setGenerating(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/ai/study-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stateCode: appState.selectedState,
          knowledgeLevel,
          goal,
          targetWeeks,
          dailyMinutes,
          studentName: appState.authUser?.name ?? "",
        }),
      });
      const data = (await res.json()) as { plan?: AiStudyPlan; error?: string };
      if (!res.ok || !data.plan) {
        throw new Error(data.error || "Could not build study plan.");
      }
      const next = driveReadyRepo.saveStudyPlan(data.plan);
      setAppState(next);
      setShowBuilder(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not generate study plan."
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleAskBeginnerAi = async (questionText: string) => {
    const cleanQ = questionText.trim();
    if (!cleanQ || qaLoading) return;
    setQaInput(cleanQ);
    setQaLoading(true);
    try {
      const res = await fetch("/api/ai/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stateCode: appState.selectedState,
          questionText: cleanQ,
          selectedOption: "I am a total beginner with zero driving knowledge",
          correctOption: `Plain-English ${stateCfg.code} beginner driving rule`,
          baseExplanation: `Explain simply for a brand-new learner driver in ${stateCfg.name} (${stateCfg.code}).`,
          handbookRef: `${stateCfg.name} Road Rules Handbook`,
        }),
      });
      const data = (await res.json()) as { explanation?: string };
      setQaAnswer({
        question: cleanQ,
        answer:
          data.explanation ??
          `In ${stateCfg.name}, always keep left, obey posted signs, and check Practice Mode for step-by-step diagrams.`,
      });
    } catch {
      setQaAnswer({
        question: cleanQ,
        answer: `In ${stateCfg.name}, always keep left, obey speed signs (${stateCfg.schoolZoneSpeedKmh} km/h in school zones), and stop completely at red STOP signs.`,
      });
    } finally {
      setQaLoading(false);
    }
  };

  if (!mounted) {
    return (
      <div className="mx-auto max-w-4xl rounded-2xl border border-slate-800 bg-road-card p-8 text-center text-sm text-slate-400">
        Loading AI Study Plan...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-road-card px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-highway/20 text-green-400">
            <Sprout className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-black text-white">
              Zero-Knowledge AI Study Plan
            </h1>
            <p className="text-xs text-slate-400">
              Personalised step-by-step {stateCfg.name} ({stateCfg.code}) roadmap
              from day one
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Australian State"
            value={appState.selectedState}
            onChange={(e) =>
              setAppState(
                driveReadyRepo.setSelectedState(e.target.value as SpecificAUState)
              )
            }
            className="rounded-xl border border-lplate/40 bg-slate-900 px-3 py-1.5 text-xs font-black text-lplate focus:outline-none"
          >
            {AU_STATE_LIST.map((st) => (
              <option key={st.code} value={st.code}>
                {st.code} — {st.name}
              </option>
            ))}
          </select>

          {plan && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowBuilder((v) => !v)}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {showBuilder ? "Close Setup" : "Rebuild Plan"}
            </Button>
          )}
        </div>
      </div>

      {/* Simple 3-Step AI Study Plan Builder */}
      {showBuilder && (
        <form
          onSubmit={handleGeneratePlan}
          className="space-y-5 rounded-2xl border-2 border-lplate/40 bg-road-card p-5 sm:p-6"
        >
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lplate/15 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-lplate">
              <Sparkles className="h-3.5 w-3.5" />
              AI Beginner Coach
            </span>
            <h2 className="mt-2 text-xl font-black text-white">
              Start From Scratch — Let AI Build Your Study Plan
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Never driven or read the handbook before? Pick your level and pace
              below and we&apos;ll map every lesson for {stateCfg.name}.
            </p>
          </div>

          {/* Step 1: Current Level */}
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              1. Your Starting Level
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {(
                [
                  {
                    id: "zero",
                    emoji: "🌱",
                    title: "Zero Knowledge",
                    desc: "Brand new to road rules & driving",
                  },
                  {
                    id: "some-theory",
                    emoji: "📘",
                    title: "Know Some Basics",
                    desc: "Read a bit, need structured drills",
                  },
                  {
                    id: "ready-for-test",
                    emoji: "🏁",
                    title: "Near Test Ready",
                    desc: "Focus on mocks, HPT & weak spots",
                  },
                ] as Array<{
                  id: KnowledgeLevel;
                  emoji: string;
                  title: string;
                  desc: string;
                }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setKnowledgeLevel(opt.id)}
                  className={`rounded-xl border-2 p-3.5 text-left transition-all ${
                    knowledgeLevel === opt.id
                      ? "border-lplate bg-lplate/10"
                      : "border-slate-800 bg-slate-900/70 hover:border-slate-600"
                  }`}
                >
                  <div className="text-lg">{opt.emoji}</div>
                  <p className="mt-1 text-sm font-black text-white">
                    {opt.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: Goal & Pace */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-300">
                2. Main Goal
              </label>
              <select
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white"
              >
                <option value="Get Learner Permit (Theory Test)">
                  Get Learner Permit (Theory)
                </option>
                <option value="Pass Learner Theory & Practical Test">
                  Theory + 2D Practical Readiness
                </option>
                <option value="Pass Hazard Test (HPT) & Practical PDA">
                  Hazard Test (HPT) &amp; PDA
                </option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-300">
                3. Timeline
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[2, 4, 8].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setTargetWeeks(w)}
                    className={`rounded-xl border py-2 text-xs font-black ${
                      targetWeeks === w
                        ? "border-highway bg-highway/20 text-green-300"
                        : "border-slate-700 bg-slate-900 text-slate-300"
                    }`}
                  >
                    {w} wks
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-300">
                4. Daily Time
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[15, 20, 30].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDailyMinutes(m)}
                    className={`rounded-xl border py-2 text-xs font-black ${
                      dailyMinutes === m
                        ? "border-lplate bg-lplate/15 text-lplate"
                        : "border-slate-700 bg-slate-900 text-slate-300"
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>
          </div>

          {errorMsg && (
            <p className="rounded-xl border border-pplate/50 bg-pplate/15 px-3 py-2 text-xs text-rose-300">
              {errorMsg}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-slate-400">
              Powered by DriveReady Free AI · Includes instant links into
              untimed Practice Mode &amp; 2D Sim
            </p>
            <Button type="submit" variant="primary" size="lg" disabled={generating}>
              <Sparkles className="h-4 w-4" />
              {generating
                ? "Building Your AI Plan..."
                : "Generate My AI Study Plan"}
            </Button>
          </div>
        </form>
      )}

      {/* Active Study Plan View */}
      {plan && (
        <>
          {/* Summary + Next Recommended Step */}
          <div className="rounded-2xl border border-slate-800 bg-road-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-highway/20 px-2.5 py-0.5 text-[10px] font-black uppercase text-green-300">
                    {plan.stateCode} · {plan.targetWeeks} Weeks ·{" "}
                    {plan.dailyMinutes} min/day
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Coach: {plan.providerUsed}
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
                  {plan.summary}
                </p>
              </div>

              <div className="min-w-[140px] rounded-xl border border-slate-800 bg-slate-900 p-3 text-center">
                <p className="text-[10px] font-bold uppercase text-slate-400">
                  Plan Progress
                </p>
                <p className="mt-0.5 font-mono text-2xl font-black text-lplate">
                  {progress.pct}%
                </p>
                <p className="text-[11px] text-slate-400">
                  {progress.done}/{progress.total} steps
                </p>
              </div>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-900">
              <div
                className="h-full rounded-full bg-highway transition-all duration-300"
                style={{ width: `${progress.pct}%` }}
              />
            </div>

            {progress.nextStep && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-lplate/40 bg-lplate/10 px-4 py-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-wider text-lplate">
                    Recommended Next Step
                  </p>
                  <p className="text-sm font-black text-white">
                    {progress.nextStep.title}
                  </p>
                </div>
                <Link href={progress.nextStep.actionHref}>
                  <Button variant="primary" size="sm">
                    {progress.nextStep.actionLabel}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Zero-Knowledge Essential Cheat Sheet */}
          <div className="rounded-2xl border border-slate-800 bg-road-card p-5">
            <div className="mb-3 flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-lplate" />
              <h2 className="text-sm font-black text-white">
                Zero-Knowledge Essentials ({plan.stateCode})
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {plan.starterBasics.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5"
                >
                  <p className="text-xs font-black text-lplate">{item.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    {item.tip}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Week-by-Week Interactive Checklist */}
          <div className="space-y-4">
            {groupedWeeks.map((group) => (
              <div
                key={group.week}
                className="rounded-2xl border border-slate-800 bg-road-card p-5"
              >
                <h3 className="text-sm font-black text-white">{group.title}</h3>
                <div className="mt-3 space-y-2.5">
                  {group.steps.map((step) => (
                    <div
                      key={step.id}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 transition-all ${
                        step.completed
                          ? "border-highway/40 bg-highway/10"
                          : "border-slate-800 bg-slate-900/70"
                      }`}
                    >
                      <div className="flex flex-1 items-start gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setAppState(
                              driveReadyRepo.toggleStudyPlanStep(step.id)
                            )
                          }
                          aria-label={
                            step.completed
                              ? "Mark step incomplete"
                              : "Mark step complete"
                          }
                          className="mt-0.5 text-slate-400 hover:text-green-400"
                        >
                          {step.completed ? (
                            <CheckCircle2 className="h-5 w-5 text-green-400" />
                          ) : (
                            <Circle className="h-5 w-5" />
                          )}
                        </button>
                        <div>
                          <p
                            className={`text-sm font-bold ${
                              step.completed
                                ? "text-slate-400 line-through"
                                : "text-white"
                            }`}
                          >
                            {step.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {step.description}
                          </p>
                          <span className="mt-1 inline-flex items-center gap-1 font-mono text-[10px] text-slate-500">
                            <Clock className="h-3 w-3" />~{step.estimatedMinutes}{" "}
                            min · +35 XP
                          </span>
                        </div>
                      </div>

                      <Link href={step.actionHref}>
                        <Button
                          variant={step.completed ? "secondary" : "primary"}
                          size="sm"
                        >
                          {step.actionLabel} →
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Ask AI Anything — Zero-Knowledge Plain-English Q&A */}
      <div className="rounded-2xl border border-slate-800 bg-road-card p-5">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-blue-400" />
          <h2 className="text-sm font-black text-white">
            Ask AI Driving Coach Anything (Beginner Friendly)
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          No question is too basic — ask about any road sign, line marking, or{" "}
          {stateCfg.code} rule.
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {BEGINNER_QUICK_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => handleAskBeginnerAi(q)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:border-lplate hover:text-lplate"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAskBeginnerAi(qaInput);
          }}
          className="mt-3 flex gap-2"
        >
          <input
            type="text"
            value={qaInput}
            onChange={(e) => setQaInput(e.target.value)}
            placeholder={`Ask about ${stateCfg.code} road rules (e.g. "What does a double white line mean?")`}
            className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-lplate focus:outline-none"
          />
          <Button type="submit" variant="primary" size="sm" disabled={qaLoading}>
            <Send className="h-3.5 w-3.5" />
            {qaLoading ? "Thinking..." : "Ask AI"}
          </Button>
        </form>

        {qaAnswer && (
          <div className="mt-3 rounded-xl border border-blue-500/30 bg-slate-900/90 p-3.5 text-xs">
            <p className="font-bold text-blue-300">Q: {qaAnswer.question}</p>
            <p className="mt-1.5 leading-relaxed text-slate-200">
              {qaAnswer.answer}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
