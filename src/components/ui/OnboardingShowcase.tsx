"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  CarFront,
  Crown,
  GraduationCap,
  PlayCircle,
  Sparkles,
  Sprout,
  Volume2,
} from "lucide-react";

interface OnboardingSlide {
  step: string;
  title: string;
  subtitle: string;
  highlight: string;
  accent: "yellow" | "green" | "blue";
  icon: React.ComponentType<{ className?: string }>;
}

const SLIDES: OnboardingSlide[] = [
  {
    step: "Step 1 · AI Study Plan",
    title: "Start from Zero Knowledge",
    subtitle:
      "Pick your Australian state (NSW, VIC, QLD, WA, SA, TAS, ACT, NT) and get a personalised study roadmap.",
    highlight: "All 8 Australian States Supported",
    accent: "yellow",
    icon: Sprout,
  },
  {
    step: "Step 2 · 214 AU Questions",
    title: "Master Road Rules by Scenario",
    subtitle:
      "Practise Give Way, Roundabouts, School Zones & Signs with plain-English explanations.",
    highlight: "214 Real AU Road-Rule Scenarios",
    accent: "green",
    icon: BookOpen,
  },
  {
    step: "Step 3 · 2D Racing-Lab Sim",
    title: "Drive Hands-Free with Gestures",
    subtitle:
      "Behind-the-windscreen curves, AR lane guides & camera hand gestures (✊ Stone = Gas, L/R Hand = Turn, ✋✋ = Stop).",
    highlight: "No Keyboard Needed on Mobile",
    accent: "yellow",
    icon: CarFront,
  },
  {
    step: "Step 4 · Mock & Apple Pay",
    title: "Official Mocks & Trainer Sync",
    subtitle:
      "Try every feature free for 5 mins every 60 mins, or unlock unlimited access with Apple Pay / Apple ID.",
    highlight: "Student & Driving Trainer Portals",
    accent: "blue",
    icon: GraduationCap,
  },
];

export function OnboardingShowcase() {
  const [mode, setMode] = useState<"animated" | "video">("animated");
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (mode !== "animated") return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % SLIDES.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [mode]);

  const current = SLIDES[activeIdx];
  const Icon = current.icon;

  return (
    <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-800 bg-road-card p-5 sm:p-6">
      {/* Top Switcher: Animated Onboarding vs Narrated VO Video */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-lplate/15 px-3 py-1 text-[11px] font-black text-lplate">
          <Sparkles className="h-3.5 w-3.5" />
          Interactive Onboarding
        </span>

        <div className="inline-flex rounded-xl border border-slate-700 bg-slate-950 p-1">
          <button
            type="button"
            onClick={() => setMode("animated")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-[11px] font-black transition-all ${
              mode === "animated"
                ? "bg-lplate text-slate-950 shadow-glowYellow"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Sparkles className="h-3 w-3" />
            Animated Tour
          </button>
          <button
            type="button"
            onClick={() => setMode("video")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-[11px] font-black transition-all ${
              mode === "video"
                ? "bg-highway text-white shadow-glowGreen"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <PlayCircle className="h-3 w-3" />
            Video + VO
          </button>
        </div>
      </div>

      {mode === "video" ? (
        <motion.div
          key="video-mode"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="space-y-2.5"
        >
          <video
            controls
            autoPlay
            playsInline
            preload="metadata"
            poster="/demos/onboarding-poster.png"
            className="aspect-video w-full rounded-xl border border-slate-700 bg-black shadow-xl"
          >
            <source
              src="/demos/DriveReady-AU-Onboarding-VO.mp4"
              type="video/mp4"
            />
          </video>
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1 font-bold text-green-300">
              <Volume2 className="h-3.5 w-3.5" />
              Narrated Onboarding Walkthrough (0:33 HD)
            </span>
            <span>All 8 AU States</span>
          </div>
        </motion.div>
      ) : (
        <div className="space-y-4">
          {/* Animated Hero Card Stage */}
          <div className="relative min-h-[210px] overflow-hidden rounded-2xl border border-slate-700/80 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-5">
            {/* Subtle animated radial glow */}
            <motion.div
              aria-hidden="true"
              animate={{
                scale: [1, 1.15, 1],
                opacity: [0.22, 0.36, 0.22],
              }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className={`pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full blur-2xl ${
                current.accent === "green"
                  ? "bg-highway"
                  : current.accent === "blue"
                  ? "bg-sky-500"
                  : "bg-lplate"
              }`}
            />

            <AnimatePresence mode="wait">
              <motion.div
                key={current.step}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.32, ease: "easeOut" }}
                className="relative z-10 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-black uppercase ${
                      current.accent === "green"
                        ? "bg-highway/25 text-green-300"
                        : current.accent === "blue"
                        ? "bg-sky-500/25 text-sky-300"
                        : "bg-lplate/20 text-lplate"
                    }`}
                  >
                    {current.step}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-lplate">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>

                <h2 className="text-xl font-black tracking-tight text-white">
                  {current.title}
                </h2>
                <p className="text-xs leading-relaxed text-slate-300">
                  {current.subtitle}
                </p>

                <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950/80 px-2.5 py-1 text-[11px] font-bold text-slate-200">
                  <Crown className="h-3.5 w-3.5 text-lplate" />
                  {current.highlight}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Interactive Step Progress Pills */}
          <div className="grid grid-cols-4 gap-1.5">
            {SLIDES.map((s, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-label={s.step}
                  className="group space-y-1 text-left"
                >
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <motion.div
                      initial={false}
                      animate={{ width: active ? "100%" : idx < activeIdx ? "100%" : "0%" }}
                      transition={{ duration: active ? 4.1 : 0.25, ease: "linear" }}
                      className={`h-full rounded-full ${
                        active ? "bg-lplate" : "bg-highway"
                      }`}
                    />
                  </div>
                  <span
                    className={`block truncate text-[10px] font-bold ${
                      active ? "text-lplate" : "text-slate-500 group-hover:text-slate-300"
                    }`}
                  >
                    Step {idx + 1}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Compact Quick Video Launch Banner when in Animated Tour */}
      {mode === "animated" && (
        <button
          type="button"
          onClick={() => setMode("video")}
          className="flex w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-950/75 px-3.5 py-2.5 text-left transition-colors hover:border-lplate/50"
        >
          <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-200">
            <PlayCircle className="h-4 w-4 text-lplate" />
            Watch 33s Onboarding Video with Voiceover
          </span>
          <span className="font-mono text-[10px] font-black text-lplate">
            PLAY →
          </span>
        </button>
      )}
    </div>
  );
}
