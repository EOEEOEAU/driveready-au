"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertOctagon,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  Eye,
  Flame,
  GraduationCap,
  HelpCircle,
  Layers,
  Lock,
  Rocket,
  RotateCcw,
  Shield,
  ShieldAlert,
  Shuffle,
  Skull,
  Sparkles,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from "lucide-react";
import {
  ALL_CATEGORIES,
  getStateConfig,
  Question,
  QuestionCategory,
} from "@/data/states";
import { SEED_QUESTIONS } from "@/data/seedQuestions";
import {
  DEFAULT_LOCAL_STATE,
  driveReadyRepo,
  LocalDriveReadyState,
} from "@/lib/storage";
import {
  buildMockExamDeck,
  evaluateMockExam,
  getCategoryDeck,
  getDailyCommuteDeck,
  getPracticePoolDeck,
  getPracticeScenarioCounts,
  getRedFlagVaultQuestions,
  getSuddenDeathDeck,
  getTimeAttackDeck,
  PracticeScenarioFilter,
  updateSM2Progress,
} from "@/lib/readinessEngine";
import { IntersectionSVG } from "@/components/quiz/IntersectionSVG";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

type QuizMode =
  | "mock"
  | "practice"
  | "sudden-death"
  | "red-flag"
  | "daily"
  | "category"
  | "time-attack";

const VALID_MODES: QuizMode[] = [
  "mock",
  "practice",
  "sudden-death",
  "red-flag",
  "daily",
  "category",
  "time-attack",
];

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function getComboMultiplier(combo: number): number {
  if (combo >= 10) return 3;
  if (combo >= 5) return 2;
  if (combo >= 3) return 1.5;
  return 1;
}

function playArcadeTone(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  freq: number,
  durationMs: number,
  type: OscillatorType = "triangle",
  gainLevel = 0.04
) {
  try {
    if (typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainLevel, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      ctx.currentTime + durationMs / 1000
    );
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // ignore audio errors
  }
}

function ConfettiBurst() {
  const pieces = Array.from({ length: 18 }, (_, i) => ({
    id: i,
    x: (i - 9) * 26 + (i % 3) * 14,
    y: -40 - (i % 4) * 24,
    rot: (i * 47) % 360,
    color: ["#FACC15", "#22C55E", "#38BDF8", "#FB7185", "#A78BFA"][i % 5],
  }));

  return (
    <div className="pointer-events-none relative mx-auto h-4 w-full overflow-visible">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          initial={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
          animate={{
            opacity: [1, 1, 0],
            x: p.x,
            y: [0, p.y, p.y + 110],
            rotate: p.rot + 220,
            scale: [1, 1.2, 0.7],
          }}
          transition={{ duration: 1.45, ease: "easeOut" }}
          style={{ backgroundColor: p.color }}
          className="absolute left-1/2 top-0 h-2.5 w-2.5 rounded-sm"
        />
      ))}
    </div>
  );
}

function QuizModeContent() {
  const params = useParams<{ mode: string }>();
  const searchParams = useSearchParams();

  const rawMode = (params?.mode ?? "mock") as QuizMode;
  const mode: QuizMode = VALID_MODES.includes(rawMode) ? rawMode : "mock";
  const initialCategory = searchParams.get("cat") as QuestionCategory | null;
  const initialPracticeFlag =
    mode === "practice" || searchParams.get("practice") === "1";

  const [appState, setAppState] =
    useState<LocalDriveReadyState>(DEFAULT_LOCAL_STATE);
  const [practiceTab, setPracticeTab] = useState<boolean>(initialPracticeFlag);
  const [practiceScenario, setPracticeScenario] =
    useState<PracticeScenarioFilter>(
      initialCategory && ALL_CATEGORIES.includes(initialCategory)
        ? initialCategory
        : "all"
    );
  const [practiceShuffle, setPracticeShuffle] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] =
    useState<QuestionCategory | null>(
      initialCategory && ALL_CATEGORIES.includes(initialCategory)
        ? initialCategory
        : null
    );
  const [deck, setDeck] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [isFinished, setIsFinished] = useState(false);

  // Gamification state
  const [combo, setCombo] = useState(0);
  const [maxComboRun, setMaxComboRun] = useState(0);
  const [sessionXp, setSessionXp] = useState(0);
  const [sessionCoins, setSessionCoins] = useState(0);
  const [timeAttackScore, setTimeAttackScore] = useState(0);
  const [lastXpToast, setLastXpToast] = useState<string | null>(null);
  const [shieldSavedBanner, setShieldSavedBanner] = useState(false);
  const [doubleXpActive, setDoubleXpActive] = useState(false);
  const [questionStartMs, setQuestionStartMs] = useState<number>(() =>
    Date.now()
  );
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [sfxMuted, setSfxMuted] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Sudden Death state
  const [suddenDeathStreak, setSuddenDeathStreak] = useState(0);
  const [instantFailQuestion, setInstantFailQuestion] =
    useState<Question | null>(null);

  // Red Flag Boss Battle state
  const [bossStreak, setBossStreak] = useState(0);
  const [vaultClearedBonus, setVaultClearedBonus] = useState(false);

  // Daily Commute reward state
  const [awardedFreeze, setAwardedFreeze] = useState(false);

  // AI Tutor Explanation state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);

  const stateCfg = useMemo(
    () => getStateConfig(appState.selectedState),
    [appState.selectedState]
  );

  const isPracticeView =
    mode === "practice" || (mode === "mock" && practiceTab);

  // 5-Minute Free Trial -> Subscription Required for Full Theory Test (Students & Trainers)
  const isTrainerUser = appState.authUser?.role === "trainer";
  const hasUnlimitedTheory = isTrainerUser
    ? appState.trainerSubscriptionActive
    : appState.simSubscriptionActive;
  const trialSecLeft = isTrainerUser
    ? appState.trainerTrialRemainingSec
    : appState.simTrialRemainingSec;
  const theoryTrialExpired =
    appState.authUser !== null && !hasUnlimitedTheory && trialSecLeft <= 0;

  useEffect(() => {
    if (!appState.authUser || hasUnlimitedTheory || trialSecLeft <= 0) return;
    const t = window.setInterval(() => {
      const next = isTrainerUser
        ? driveReadyRepo.consumeTrainerTrialSeconds(1)
        : driveReadyRepo.consumeSimTrialSeconds(1);
      setAppState(next);
    }, 1000);
    return () => window.clearInterval(t);
  }, [appState.authUser, hasUnlimitedTheory, trialSecLeft, isTrainerUser]);

  const scenarioCounts = useMemo(
    () =>
      getPracticeScenarioCounts(
        appState.selectedState,
        appState.questionProgress,
        SEED_QUESTIONS
      ),
    [appState.selectedState, appState.questionProgress]
  );

  const initSession = useCallback(
    (
      freshState: LocalDriveReadyState,
      catOverride?: QuestionCategory | null,
      practiceOpts?: {
        usePractice?: boolean;
        scenario?: PracticeScenarioFilter;
        shuffle?: boolean;
      }
    ) => {
      const st = freshState.selectedState;
      const cfg = getStateConfig(st);
      const usePractice =
        practiceOpts?.usePractice ??
        (mode === "practice" || (mode === "mock" && practiceTab));
      const activeScenario = practiceOpts?.scenario ?? practiceScenario;
      const activeShuffle = practiceOpts?.shuffle ?? practiceShuffle;

      setCurrentIdx(0);
      setSelectedOption(null);
      setAnswers({});
      setIsFinished(false);
      setInstantFailQuestion(null);
      setSuddenDeathStreak(0);
      setTimeAttackScore(0);
      setBossStreak(0);
      setVaultClearedBonus(false);
      setAwardedFreeze(false);
      setAiExplanation(null);
      setCombo(0);
      setMaxComboRun(0);
      setSessionXp(0);
      setSessionCoins(0);
      setLastXpToast(null);
      setShieldSavedBanner(false);
      setDoubleXpActive(false);
      setEliminatedIndices([]);
      setQuestionStartMs(Date.now());

      if ((mode === "mock" && usePractice) || mode === "practice") {
        setDeck(
          getPracticePoolDeck(
            st,
            activeScenario,
            freshState.questionProgress,
            SEED_QUESTIONS,
            activeShuffle
          )
        );
        setSecondsLeft(null);
      } else if (mode === "mock") {
        setDeck(
          buildMockExamDeck(st, freshState.questionProgress, SEED_QUESTIONS)
        );
        setSecondsLeft(cfg.timeLimitMinutes * 60);
      } else if (mode === "sudden-death") {
        setDeck(getSuddenDeathDeck(st, SEED_QUESTIONS));
        setSecondsLeft(null);
      } else if (mode === "time-attack") {
        setDeck(getTimeAttackDeck(st, SEED_QUESTIONS));
        setSecondsLeft(60);
      } else if (mode === "red-flag") {
        setDeck(
          getRedFlagVaultQuestions(
            st,
            freshState.questionProgress,
            SEED_QUESTIONS
          )
        );
        setSecondsLeft(null);
      } else if (mode === "daily") {
        setDeck(
          getDailyCommuteDeck(st, freshState.questionProgress, SEED_QUESTIONS)
        );
        setSecondsLeft(120);
      } else if (mode === "category") {
        const cat = catOverride !== undefined ? catOverride : selectedCategory;
        if (cat) {
          setDeck(getCategoryDeck(st, cat, SEED_QUESTIONS));
        } else {
          setDeck([]);
        }
        setSecondsLeft(null);
      }
    },
    [mode, practiceTab, practiceScenario, practiceShuffle, selectedCategory]
  );

  useEffect(() => {
    const loaded = driveReadyRepo.getState();
    setAppState(loaded);
    initSession(
      loaded,
      initialCategory && ALL_CATEGORIES.includes(initialCategory)
        ? initialCategory
        : null
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // Countdown timer for Mock, Daily & Time Attack
  useEffect(() => {
    if (secondsLeft === null || isFinished || instantFailQuestion) return;
    if (secondsLeft <= 0) {
      handleFinishSession(answers);
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, isFinished, instantFailQuestion]);

  const currentQuestion = deck[currentIdx];

  const handleUse5050 = () => {
    if (
      !currentQuestion ||
      selectedOption !== null ||
      appState.inventory.hints5050 <= 0 ||
      eliminatedIndices.length > 0
    ) {
      return;
    }
    const res = driveReadyRepo.consumePowerUp("hints5050");
    if (!res.success) return;
    setAppState(res.state);

    const wrongIndices = currentQuestion.options
      .map((_, idx) => idx)
      .filter((idx) => idx !== currentQuestion.correctIndex);
    for (let i = wrongIndices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [wrongIndices[i], wrongIndices[j]] = [wrongIndices[j], wrongIndices[i]];
    }
    setEliminatedIndices(wrongIndices.slice(0, 2));
    if (!sfxMuted) playArcadeTone(audioCtxRef, 520, 120, "sine", 0.03);
  };

  const handleActivateDoubleXp = () => {
    if (doubleXpActive || appState.inventory.doubleXpTokens <= 0) return;
    const res = driveReadyRepo.consumePowerUp("doubleXpTokens");
    if (!res.success) return;
    setAppState(res.state);
    setDoubleXpActive(true);
    setLastXpToast("🚀 2x XP BOOSTER ACTIVATED FOR THIS SESSION!");
    if (!sfxMuted) {
      playArcadeTone(audioCtxRef, 660, 90, "triangle", 0.04);
      setTimeout(() => playArcadeTone(audioCtxRef, 990, 140, "triangle", 0.04), 80);
    }
  };

  const handleFinishSession = (finalAnswers: Record<string, number>) => {
    setIsFinished(true);
    if (mode === "mock" && !isPracticeView && deck.length > 0) {
      const evaluation = evaluateMockExam(
        appState.selectedState,
        deck,
        finalAnswers
      );
      const next = driveReadyRepo.saveMockExamResult({
        id: `mock-${Date.now()}`,
        stateCode: appState.selectedState,
        score: evaluation.correctCount,
        total: evaluation.total,
        percentage: evaluation.percentage,
        passed: evaluation.passed,
        giveWayPassed:
          evaluation.giveWayPct >= (stateCfg.giveWayPassPercent ?? 0),
        completedAt: new Date().toISOString(),
      });
      setAppState(next);
    } else if (mode === "daily") {
      const res = driveReadyRepo.recordDailyCommuteCompletion();
      setAppState(res.state);
      setAwardedFreeze(res.awardedFreeze);
    } else if (mode === "time-attack") {
      const next = driveReadyRepo.saveTimeAttackScore(timeAttackScore);
      setAppState(next);
    }
  };

  const handleJumpPracticeIndex = (targetIdx: number) => {
    if (targetIdx < 0 || targetIdx >= deck.length) return;
    const nextQ = deck[targetIdx];
    setCurrentIdx(targetIdx);
    setSelectedOption(
      nextQ && answers[nextQ.id] !== undefined ? answers[nextQ.id] : null
    );
    setAiExplanation(null);
    setEliminatedIndices([]);
    setLastXpToast(null);
    setShieldSavedBanner(false);
    setQuestionStartMs(Date.now());
  };

  const handleRevealPracticeAnswer = () => {
    if (!currentQuestion || selectedOption !== null) return;
    setSelectedOption(currentQuestion.correctIndex);
    setAiExplanation(null);
    setLastXpToast("Study Reveal · Handbook rule shown below");
  };

  const handleSwitchMockPracticeTab = (toPractice: boolean) => {
    setPracticeTab(toPractice);
    const fresh = driveReadyRepo.getState();
    setAppState(fresh);
    initSession(fresh, null, {
      usePractice: toPractice,
      scenario: practiceScenario,
      shuffle: practiceShuffle,
    });
  };

  const handleSelectPracticeScenario = (scenario: PracticeScenarioFilter) => {
    setPracticeScenario(scenario);
    const fresh = driveReadyRepo.getState();
    setAppState(fresh);
    initSession(fresh, null, {
      usePractice: true,
      scenario,
      shuffle: practiceShuffle,
    });
  };

  const handleTogglePracticeShuffle = () => {
    const nextShuffle = !practiceShuffle;
    setPracticeShuffle(nextShuffle);
    const fresh = driveReadyRepo.getState();
    setAppState(fresh);
    initSession(fresh, null, {
      usePractice: true,
      scenario: practiceScenario,
      shuffle: nextShuffle,
    });
  };

  const handleSelectOption = async (optionIndex: number) => {
    if (selectedOption !== null || !currentQuestion) return;
    if (eliminatedIndices.includes(optionIndex)) return;
    setSelectedOption(optionIndex);
    setAiExplanation(null);
    setShieldSavedBanner(false);

    const isCorrect = optionIndex === currentQuestion.correctIndex;
    const elapsedAnswerSec = (Date.now() - questionStartMs) / 1000;
    const updatedAnswers = { ...answers, [currentQuestion.id]: optionIndex };
    setAnswers(updatedAnswers);

    const existingProgress = appState.questionProgress[currentQuestion.id];
    const nextProgress = updateSM2Progress(
      existingProgress,
      currentQuestion,
      isCorrect,
      false
    );
    let updatedState = await driveReadyRepo.saveQuestionProgress(nextProgress);

    if (isCorrect) {
      const nextCombo = combo + 1;
      const mult = getComboMultiplier(nextCombo);
      const speedBonus = elapsedAnswerSec <= 8 ? 10 : 0;
      const boosterMult = doubleXpActive ? 2 : 1;
      const earnedXp = Math.round((15 + speedBonus) * mult * boosterMult);
      const earnedCoins = Math.round(10 * mult);

      setCombo(nextCombo);
      setMaxComboRun((m) => Math.max(m, nextCombo));
      setSessionXp((x) => x + earnedXp);
      setSessionCoins((c) => c + earnedCoins);

      if (mode === "time-attack") {
        setTimeAttackScore((s) => s + 1);
        setSecondsLeft((prev) => (prev !== null ? prev + 3 : null));
        setLastXpToast(
          `+3s ⏱️ · +${earnedXp} XP · +${earnedCoins} 🪙${
            nextCombo >= 5 ? " · 🔥 FEVER!" : ""
          }`
        );
      } else {
        setLastXpToast(
          `+${earnedXp} XP · +${earnedCoins} 🪙${
            speedBonus > 0 ? " ⚡ Fast!" : ""
          }${mult > 1 ? ` · ${mult}x` : ""}`
        );
      }

      updatedState = driveReadyRepo.awardXpAndCoins(
        earnedXp,
        earnedCoins,
        nextCombo
      );

      if (!sfxMuted) {
        const pitch = Math.min(1150, 560 + nextCombo * 48);
        playArcadeTone(audioCtxRef, pitch, 110, "triangle", 0.04);
        setTimeout(
          () =>
            playArcadeTone(audioCtxRef, pitch * 1.25, 160, "triangle", 0.035),
          90
        );
      }
    } else {
      // Check if Safety Shield saves Sudden Death or Time Attack!
      if (
        (mode === "sudden-death" || mode === "time-attack") &&
        updatedState.inventory.shields > 0
      ) {
        const shieldRes = driveReadyRepo.consumePowerUp(
          "shields",
          "shield-save"
        );
        if (shieldRes.success) {
          updatedState = shieldRes.state;
          setShieldSavedBanner(true);
          setLastXpToast("🛡️ SAFETY SHIELD SAVED YOUR RUN & COMBO!");
          if (!sfxMuted) {
            playArcadeTone(audioCtxRef, 420, 120, "sine", 0.045);
            setTimeout(() => playArcadeTone(audioCtxRef, 640, 180, "sine", 0.045), 110);
          }
          setAppState(updatedState);
          return;
        }
      }

      setCombo(0);
      setLastXpToast(null);
      if (mode === "time-attack") {
        setSecondsLeft((prev) => (prev !== null ? Math.max(0, prev - 4) : null));
        setLastXpToast("-4s Penalty! Stay sharp!");
      }
      if (!sfxMuted) {
        playArcadeTone(audioCtxRef, 190, 240, "sawtooth", 0.045);
      }
    }

    setAppState(updatedState);

    if (mode === "sudden-death") {
      if (isCorrect) {
        const nextStreak = suddenDeathStreak + 1;
        setSuddenDeathStreak(nextStreak);
        const withHigh = driveReadyRepo.updateSuddenDeathHighScore(nextStreak);
        setAppState(withHigh);
      } else {
        setInstantFailQuestion(currentQuestion);
      }
    } else if (mode === "red-flag") {
      if (isCorrect) {
        const nextBoss = bossStreak + 1;
        setBossStreak(nextBoss);
        if (nextBoss >= deck.length) {
          const clearedState =
            await driveReadyRepo.clearRedFlagVaultWithBonus();
          setAppState(clearedState);
          setVaultClearedBonus(true);
        }
      } else {
        setBossStreak(0);
      }
    }
  };

  const handleNext = () => {
    if (!currentQuestion) return;
    setSelectedOption(null);
    setAiExplanation(null);
    setEliminatedIndices([]);
    setLastXpToast(null);
    setShieldSavedBanner(false);
    setQuestionStartMs(Date.now());

    if (mode === "sudden-death") {
      if (currentIdx + 1 >= deck.length) {
        setDeck(getSuddenDeathDeck(appState.selectedState, SEED_QUESTIONS));
        setCurrentIdx(0);
      } else {
        setCurrentIdx((i) => i + 1);
      }
      return;
    }

    if (mode === "time-attack") {
      if (currentIdx + 1 >= deck.length) {
        setDeck(getTimeAttackDeck(appState.selectedState, SEED_QUESTIONS));
        setCurrentIdx(0);
      } else {
        setCurrentIdx((i) => i + 1);
      }
      return;
    }

    if (mode === "red-flag") {
      if (vaultClearedBonus) {
        setIsFinished(true);
        return;
      }
      if (bossStreak === 0) {
        const refreshed = getRedFlagVaultQuestions(
          appState.selectedState,
          appState.questionProgress,
          SEED_QUESTIONS
        );
        setDeck(refreshed);
        setCurrentIdx(0);
        return;
      }
    }

    if (currentIdx + 1 >= deck.length) {
      handleFinishSession(answers);
    } else {
      const nextIdx = currentIdx + 1;
      const nextQ = deck[nextIdx];
      setCurrentIdx(nextIdx);
      if (isPracticeView && nextQ && answers[nextQ.id] !== undefined) {
        setSelectedOption(answers[nextQ.id]);
      }
    }
  };

  const handleAskAiTutor = async () => {
    if (!currentQuestion || selectedOption === null) return;
    setAiLoading(true);
    try {
      const res = await fetch("/api/ai/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stateCode: appState.selectedState,
          questionText: currentQuestion.questionText,
          selectedOption: currentQuestion.options[selectedOption],
          correctOption: currentQuestion.options[currentQuestion.correctIndex],
          baseExplanation: currentQuestion.explanation,
          handbookRef: currentQuestion.handbookRef,
        }),
      });
      const data = await res.json();
      setAiExplanation(data.explanation ?? currentQuestion.explanation);
    } catch {
      setAiExplanation(
        `${currentQuestion.explanation} (${currentQuestion.handbookRef})`
      );
    } finally {
      setAiLoading(false);
    }
  };

  const modeHeader = useMemo(() => {
    if (isPracticeView) {
      const scenarioTitle =
        practiceScenario === "all"
          ? `All ${stateCfg.code} Theory Pool`
          : practiceScenario === "critical"
          ? "Critical-Fail Scenarios"
          : practiceScenario === "unmastered"
          ? "Unmastered & Needs Review"
          : practiceScenario;
      return {
        title: `Practice Mode · ${scenarioTitle}`,
        subtitle: `Untimed study · ${deck.length} questions · Instant answers & explanations`,
        icon: Layers,
      };
    }
    switch (mode) {
      case "mock":
        return {
          title: `${stateCfg.code} Official Mock Exam`,
          subtitle: `${stateCfg.testName} · Pass ${stateCfg.passPercent}%`,
          icon: BookOpen,
        };
      case "time-attack":
        return {
          title: "60-Second Time Attack Blitz",
          subtitle: "+3s per correct · -4s wrong · Chain Fever Combos!",
          icon: Timer,
        };
      case "sudden-death":
        return {
          title: "Sudden Death Survival",
          subtitle: "Critical-fail rules · Shields auto-protect 1 mistake",
          icon: Skull,
        };
      case "red-flag":
        return {
          title: "Red Flag Boss Battle",
          subtitle: "Clear all vaulted mistakes in a row for +5% Readiness",
          icon: ShieldAlert,
        };
      case "daily":
        return {
          title: "2-Minute Daily Commute",
          subtitle: "5 rapid SM-2 questions · Grow your streak",
          icon: Zap,
        };
      case "category":
        return {
          title: selectedCategory ?? "Category Practice",
          subtitle: `Targeted ${stateCfg.code} road rules drill`,
          icon: BookOpen,
        };
    }
  }, [mode, isPracticeView, practiceScenario, deck.length, stateCfg, selectedCategory]);

  const HeaderIcon = modeHeader.icon;
  const currentMult = getComboMultiplier(combo);
  const feverMode = combo >= 5;

  if (theoryTrialExpired) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border-2 border-lplate/60 bg-road-card p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-lplate/15 text-lplate">
          <Lock className="h-7 w-7" />
        </div>
        <span className="mt-3 inline-block rounded-full bg-lplate/20 px-3 py-1 font-mono text-[10px] font-black uppercase text-lplate">
          5-Minute Free Trial Ended
        </span>
        <h1 className="mt-2 text-2xl font-black text-white">
          Subscribe for Unlimited Theory &amp; 2D Sim
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">
          Your 5-minute free trial has finished. Unlock a{" "}
          <strong className="text-lplate">
            {isTrainerUser ? "Trainer Pro" : "Student Pro"}
          </strong>{" "}
          subscription for unlimited access to all {SEED_QUESTIONS.length}+ AU
          theory questions, official mock exams, and the 2D Driving Simulator.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          <Link href={isTrainerUser ? "/pricing?tab=trainer" : "/pricing"}>
            <Button variant="primary">
              <Crown className="h-4 w-4" />
              View Subscription Plans →
            </Button>
          </Link>
          <Link href={isTrainerUser ? "/trainer" : "/"}>
            <Button variant="secondary">Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (mode === "category" && !selectedCategory) {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="rounded-xl border border-slate-700 bg-road-card p-2 text-slate-300 hover:text-white"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-xl font-black text-white">
              Choose a Road Rule Category
            </h1>
            <p className="text-xs text-slate-400">
              {SEED_QUESTIONS.length} total questions · Filtered for{" "}
              {stateCfg.name} ({stateCfg.code})
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {ALL_CATEGORIES.map((cat) => {
            const count = getCategoryDeck(
              appState.selectedState,
              cat,
              SEED_QUESTIONS
            ).length;
            return (
              <button
                key={cat}
                onClick={() => {
                  setSelectedCategory(cat);
                  initSession(appState, cat);
                }}
                className="flex items-center justify-between rounded-2xl border border-slate-800 bg-road-card p-4 text-left transition-all hover:border-lplate"
              >
                <div>
                  <p className="text-sm font-extrabold text-white">{cat}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {count} questions available
                  </p>
                </div>
                <span className="text-sm font-bold text-lplate">→</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (mode === "red-flag" && deck.length === 0 && !isFinished) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-green-500/40 bg-road-card p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-highway/20 text-green-400">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h1 className="mt-4 text-2xl font-black text-white">
          Red Flag Vault is Empty!
        </h1>
        <p className="mt-2 text-sm text-slate-300">
          You have zero unmastered mistakes right now. Try 60-Second Time Attack
          Blitz or a full State Mock Exam!
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/quiz/time-attack">
            <Button variant="primary">Play 60s Time Attack Blitz</Button>
          </Link>
          <Link href="/">
            <Button variant="secondary">Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (isFinished) {
    const evalMock = evaluateMockExam(appState.selectedState, deck, answers);
    const passed =
      mode === "time-attack"
        ? timeAttackScore >= 8
        : mode === "red-flag"
        ? vaultClearedBonus
        : mode === "mock" && !isPracticeView
        ? evalMock.passed
        : evalMock.percentage >= 80;

    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-2xl space-y-5"
      >
        <div
          className={`relative overflow-hidden rounded-2xl border-2 bg-road-card p-6 text-center ${
            passed
              ? "border-highway shadow-glowGreen"
              : "border-pplate shadow-glowRed"
          }`}
        >
          {passed && <ConfettiBurst />}

          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${
              passed
                ? "bg-highway/20 text-green-400"
                : "bg-pplate/20 text-rose-400"
            }`}
          >
            {passed ? (
              <Trophy className="h-9 w-9" />
            ) : (
              <AlertOctagon className="h-9 w-9" />
            )}
          </div>

          <h1 className="mt-4 text-2xl font-black text-white">
            {isPracticeView
              ? "PRACTICE SCENARIO COMPLETE!"
              : mode === "time-attack"
              ? `TIME UP! ${timeAttackScore} CORRECT IN 60s!`
              : mode === "red-flag" && vaultClearedBonus
              ? "BOSS VAULT CLEARED!"
              : passed
              ? "ASSESSMENT PASSED!"
              : "NOT YET COMPETENT"}
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            {isPracticeView
              ? `You answered ${evalMock.correctCount} of ${evalMock.total} scenario questions correctly (${evalMock.percentage}%). Switch scenarios or start an Official Mock Exam!`
              : mode === "time-attack"
              ? `Personal Best: ${appState.timeAttackHighScore} correct · Keep pushing for 12+ to unlock Blitz Legend!`
              : mode === "mock"
              ? evalMock.reason
              : mode === "red-flag" && vaultClearedBonus
              ? "Every Red Flag mistake conquered in one flawless streak! +5% Pass Readiness, +120 XP & +75 Coins unlocked."
              : mode === "daily"
              ? `Daily Commute Complete! Streak is now ${appState.dailyStreak} days.`
              : `You answered ${evalMock.correctCount} of ${evalMock.total} correctly (${evalMock.percentage}%).`}
          </p>

          {awardedFreeze && (
            <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-blue-400/40 bg-regulatory/20 px-4 py-2 text-xs font-bold text-blue-300">
              <Sparkles className="h-4 w-4" />
              7-Day Milestone Reached! +1 Streak Freeze Awarded!
            </div>
          )}

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-400">
                {mode === "time-attack" ? "Blitz Score" : "Score"}
              </p>
              <p className="mt-0.5 font-mono text-xl font-black text-white">
                {mode === "time-attack"
                  ? timeAttackScore
                  : `${evalMock.correctCount}/${evalMock.total}`}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-400">
                XP Earned
              </p>
              <p className="mt-0.5 font-mono text-xl font-black text-lplate">
                +{sessionXp}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-400">
                Road Coins
              </p>
              <p className="mt-0.5 font-mono text-xl font-black text-amber-300">
                +{sessionCoins} 🪙
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-400">
                Max Combo
              </p>
              <p className="mt-0.5 font-mono text-xl font-black text-orange-400">
                {maxComboRun}x
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button
              variant="primary"
              onClick={() => initSession(driveReadyRepo.getState())}
            >
              <RotateCcw className="h-4 w-4" />
              Play Again
            </Button>
            <Link href="/my-trainer">
              <Button variant="success">My Trainer &amp; Sessions →</Button>
            </Link>
            <Link href="/">
              <Button variant="secondary">Dashboard &amp; Shop</Button>
            </Link>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Live 5-Min Free Trial Bar (when not yet subscribed) */}
      {appState.authUser && !hasUnlimitedTheory && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-lplate/40 bg-lplate/10 px-4 py-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-lplate">
            <Clock className="h-3.5 w-3.5" />
            5-Min Free Trial:{" "}
            <strong className="font-mono">{formatTimer(trialSecLeft)}</strong>{" "}
            left across Full Theory &amp; 2D Sim
          </span>
          <Link href={isTrainerUser ? "/pricing?tab=trainer" : "/pricing"}>
            <Button variant="primary" size="sm">
              <Crown className="h-3.5 w-3.5" />
              Upgrade Plan
            </Button>
          </Link>
        </div>
      )}

      {/* Official Mock Exam vs All-Pool Practice Mode Switcher */}
      {(mode === "mock" || mode === "practice") && (
        <div className="space-y-2.5 rounded-2xl border border-slate-800 bg-road-card p-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleSwitchMockPracticeTab(false)}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-black transition-all sm:text-sm ${
                !isPracticeView
                  ? "bg-lplate text-slate-950 shadow-glowYellow"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <GraduationCap className="h-4 w-4" />
              Official Mock Exam ({stateCfg.questionCount} Qs)
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMockPracticeTab(true)}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-black transition-all sm:text-sm ${
                isPracticeView
                  ? "bg-highway text-white shadow-glowGreen"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Layers className="h-4 w-4" />
              Practice Mode (All {scenarioCounts.all} Pool)
            </button>
          </div>

          {/* Scenario Filter Strip for Practice Mode */}
          {isPracticeView && (
            <div className="space-y-2 border-t border-slate-800 pt-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-bold uppercase tracking-wider text-slate-400">
                  Choose Scenario Pool
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleTogglePracticeShuffle}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-bold transition-colors ${
                      practiceShuffle
                        ? "border-lplate/60 bg-lplate/15 text-lplate"
                        : "border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
                    }`}
                  >
                    <Shuffle className="h-3 w-3" />
                    {practiceShuffle ? "Shuffled" : "In Order"}
                  </button>
                  <button
                    type="button"
                    onClick={handleRevealPracticeAnswer}
                    disabled={!currentQuestion || selectedOption !== null}
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-500/40 bg-regulatory/20 px-2 py-1 font-bold text-blue-300 hover:bg-regulatory/30 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Eye className="h-3 w-3" />
                    Reveal Answer
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "all", label: "All Scenarios" },
                    { id: "critical", label: "Critical Fails" },
                    { id: "unmastered", label: "Needs Review" },
                    ...ALL_CATEGORIES.map((c) => ({ id: c, label: c })),
                  ] as { id: PracticeScenarioFilter; label: string }[]
                ).map((item) => {
                  const active = practiceScenario === item.id;
                  const count = scenarioCounts[item.id] ?? 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectPracticeScenario(item.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-all ${
                        active
                          ? "border-highway bg-highway/20 text-green-300"
                          : "border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600 hover:text-white"
                      }`}
                    >
                      <span>{item.label}</span>
                      <span className="rounded bg-slate-950/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Top Quiz Header + Live Combo / Coins / XP HUD */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 bg-road-card p-4 transition-all ${
          feverMode
            ? "border-lplate shadow-glowYellow"
            : "border-slate-800"
        }`}
      >
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <HeaderIcon className="h-4 w-4 text-lplate" />
              <h1 className="text-sm font-black text-white sm:text-base">
                {modeHeader.title}
              </h1>
              {feverMode && (
                <span className="rounded-full bg-gradient-to-r from-lplate to-orange-400 px-2 py-0.5 text-[10px] font-black text-slate-950 animate-pulse">
                  🔥 FEVER MODE
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400">{modeHeader.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-xs font-black ${
              combo >= 3
                ? "border-orange-400 bg-orange-500/20 text-orange-300"
                : "border-slate-700 bg-slate-900 text-slate-300"
            }`}
          >
            <Flame className="h-3.5 w-3.5 text-orange-400" />
            <span>{combo}x</span>
            {currentMult > 1 && (
              <span className="ml-0.5 rounded bg-lplate px-1 text-[10px] text-slate-950">
                {currentMult}x
              </span>
            )}
          </div>

          <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-2.5 py-1.5 font-mono text-xs font-black text-amber-300">
            🪙 {appState.roadCoins}
          </div>

          {mode === "time-attack" && (
            <div className="rounded-xl border border-highway/50 bg-highway/15 px-2.5 py-1.5 font-mono text-xs font-black text-green-300">
              Score: {timeAttackScore}
            </div>
          )}

          {secondsLeft !== null && (
            <div
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 font-mono text-xs font-black ${
                secondsLeft <= 15
                  ? "border-pplate bg-pplate/25 text-rose-300 animate-pulse"
                  : "border-slate-700 bg-slate-900 text-white"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {formatTimer(secondsLeft)}
            </div>
          )}

          {mode !== "sudden-death" && mode !== "time-attack" && deck.length > 0 && (
            <div className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs font-bold text-slate-300">
              {currentIdx + 1}/{deck.length}
            </div>
          )}

          <button
            onClick={() => setSfxMuted((m) => !m)}
            aria-label="Toggle sound effects"
            className="rounded-xl border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white"
          >
            {sfxMuted ? (
              <VolumeX className="h-4 w-4 text-slate-500" />
            ) : (
              <Volume2 className="h-4 w-4 text-lplate" />
            )}
          </button>
        </div>
      </div>

      {/* Power-Up Inventory Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={
              selectedOption !== null ||
              appState.inventory.hints5050 <= 0 ||
              eliminatedIndices.length > 0
            }
            onClick={handleUse5050}
            className="inline-flex items-center gap-1.5 rounded-lg border border-regulatory/50 bg-regulatory/20 px-2.5 py-1.5 font-extrabold text-blue-300 hover:bg-regulatory/30 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            50/50 Hint ({appState.inventory.hints5050})
          </button>

          <button
            type="button"
            disabled={doubleXpActive || appState.inventory.doubleXpTokens <= 0}
            onClick={handleActivateDoubleXp}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-extrabold transition-all disabled:cursor-not-allowed ${
              doubleXpActive
                ? "border-lplate bg-lplate text-slate-950"
                : "border-lplate/40 bg-lplate/10 text-lplate hover:bg-lplate/20 disabled:opacity-40"
            }`}
          >
            <Rocket className="h-3.5 w-3.5" />
            {doubleXpActive
              ? "2x XP ACTIVE!"
              : `2x XP (${appState.inventory.doubleXpTokens})`}
          </button>

          {(mode === "sudden-death" || mode === "time-attack") && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-highway/40 bg-highway/15 px-2.5 py-1.5 font-extrabold text-green-300">
              <Shield className="h-3.5 w-3.5" />
              Shields: {appState.inventory.shields} (Auto-Save)
            </span>
          )}
        </div>

        <span className="font-mono text-[11px] font-bold text-lplate">
          +{sessionXp} XP this run
        </span>
      </div>

      {/* Progress Bar */}
      {mode !== "sudden-death" && mode !== "time-attack" && deck.length > 0 && (
        <div className="h-2 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-lplate transition-all duration-300"
            style={{
              width: `${Math.round(((currentIdx + 1) / deck.length) * 100)}%`,
            }}
          />
        </div>
      )}

      {/* Empty Scenario Notice in Practice Mode (e.g., 0 Needs Review left!) */}
      {isPracticeView && deck.length === 0 && (
        <div className="rounded-2xl border border-green-500/40 bg-road-card p-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-green-400" />
          <h2 className="mt-3 text-lg font-black text-white">
            All Questions in This Scenario Mastered!
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Pick another scenario pill above or switch to All Scenarios to keep
            practising.
          </p>
          <div className="mt-4">
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleSelectPracticeScenario("all")}
            >
              Open All Scenarios ({scenarioCounts.all})
            </Button>
          </div>
        </div>
      )}

      {/* Active Question Card */}
      {currentQuestion && (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${currentQuestion.id}-${currentIdx}`}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.18 }}
            className={`relative rounded-2xl border-2 bg-road-card p-5 sm:p-6 ${
              feverMode
                ? "border-lplate/70 shadow-glowYellow"
                : "border-slate-800"
            }`}
          >
            <AnimatePresence>
              {lastXpToast && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10 }}
                  className={`mb-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-black ${
                    shieldSavedBanner
                      ? "border-highway bg-highway/20 text-green-300"
                      : "border-lplate/50 bg-lplate/15 text-lplate"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {lastXpToast}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-slate-300">
                {currentQuestion.category}
              </span>
              {!currentQuestion.states.includes("ALL") && (
                <span className="rounded-lg border border-lplate/40 bg-lplate/15 px-2.5 py-1 text-[11px] font-extrabold text-lplate">
                  {currentQuestion.states.join("/")} RULE
                </span>
              )}
              {currentQuestion.isCriticalFail && (
                <span className="rounded-lg border border-pplate/40 bg-pplate/15 px-2.5 py-1 text-[11px] font-extrabold text-rose-400">
                  CRITICAL FAIL RISK
                </span>
              )}
            </div>

            {currentQuestion.diagram &&
              currentQuestion.diagram.type !== "none" && (
                <IntersectionSVG
                  diagram={currentQuestion.diagram}
                  className="mb-4"
                />
              )}

            <h2 className="text-base font-bold leading-snug text-white sm:text-lg">
              {currentQuestion.questionText}
            </h2>

            <div className="mt-5 space-y-2.5">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === currentQuestion.correctIndex;
                const isEliminated = eliminatedIndices.includes(idx);
                const revealed = selectedOption !== null;

                let btnClass =
                  "border-slate-700 bg-slate-900/70 text-slate-200 hover:border-lplate/70 hover:bg-slate-800";

                if (isEliminated && !revealed) {
                  btnClass =
                    "border-slate-800/60 bg-slate-950/40 text-slate-600 line-through opacity-40 cursor-not-allowed";
                } else if (revealed) {
                  if (isCorrect) {
                    btnClass =
                      "border-highway bg-highway/20 text-green-300 shadow-glowGreen";
                  } else if (isSelected && !isCorrect) {
                    btnClass =
                      "border-pplate bg-pplate/20 text-rose-300 shadow-glowRed";
                  } else {
                    btnClass =
                      "border-slate-800 bg-slate-900/40 text-slate-500";
                  }
                }

                return (
                  <button
                    key={idx}
                    disabled={revealed || isEliminated}
                    onClick={() => handleSelectOption(idx)}
                    className={`flex w-full items-start gap-3 rounded-xl border-2 p-3.5 text-left text-sm font-semibold transition-all ${btnClass}`}
                  >
                    <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg border border-current font-mono text-xs font-black">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="flex-1 leading-relaxed">{opt}</span>
                    {revealed && isCorrect && (
                      <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-green-400" />
                    )}
                    {revealed && isSelected && !isCorrect && (
                      <XCircle className="h-5 w-5 flex-shrink-0 text-rose-400" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && !instantFailQuestion && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`mt-5 rounded-xl border p-4 ${
                  selectedOption === currentQuestion.correctIndex
                    ? "border-green-500/40 bg-highway/10"
                    : shieldSavedBanner
                    ? "border-blue-400/50 bg-regulatory/15"
                    : "border-rose-500/40 bg-pplate/10"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p
                    className={`text-sm font-black ${
                      selectedOption === currentQuestion.correctIndex
                        ? "text-green-400"
                        : shieldSavedBanner
                        ? "text-blue-300"
                        : "text-rose-400"
                    }`}
                  >
                    {selectedOption === currentQuestion.correctIndex
                      ? "Spot On!"
                      : shieldSavedBanner
                      ? "🛡️ Safety Shield Absorbed Mistake!"
                      : "Saved to Red Flag Vault"}
                  </p>
                  <button
                    onClick={handleAskAiTutor}
                    disabled={aiLoading}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-regulatory/20 px-2.5 py-1 text-xs font-bold text-blue-300 hover:bg-regulatory/30 disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {aiLoading ? "Explaining..." : "Explain Deeper"}
                  </button>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-200">
                  {currentQuestion.explanation}
                </p>
                <p className="mt-2 font-mono text-[11px] text-slate-400">
                  Ref: {currentQuestion.handbookRef}
                </p>

                {aiExplanation && (
                  <div className="mt-3 rounded-lg border border-blue-500/30 bg-slate-900/90 p-3 text-xs leading-relaxed text-blue-100">
                    <span className="mb-1 block font-bold uppercase tracking-wider text-blue-400">
                      Coach Breakdown ({stateCfg.code})
                    </span>
                    {aiExplanation}
                  </div>
                )}

                <div className="mt-4 flex justify-end">
                  <Button variant="primary" onClick={handleNext}>
                    {mode === "red-flag" && bossStreak === 0
                      ? "Restart Vault Streak"
                      : currentIdx + 1 >= deck.length &&
                        mode !== "sudden-death" &&
                        mode !== "time-attack"
                      ? "View Results"
                      : "Next Question →"}
                  </Button>
                </div>
              </motion.div>
            )}
            {/* Practice Mode Quick Prev / Skip / Next Controls */}
            {isPracticeView && deck.length > 0 && (
              <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-800 pt-4">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => handleJumpPracticeIndex(currentIdx - 1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-200 hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </button>
                <span className="font-mono text-xs font-bold text-slate-400">
                  Question {currentIdx + 1} of {deck.length} ·{" "}
                  {Object.keys(answers).length} answered
                </span>
                <button
                  type="button"
                  disabled={currentIdx + 1 >= deck.length}
                  onClick={() => handleJumpPracticeIndex(currentIdx + 1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-200 hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Skip / Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Sudden Death INSTANT FAIL Modal */}
      <Modal
        open={instantFailQuestion !== null}
        dismissible={false}
        borderAccent="danger"
      >
        {instantFailQuestion && (
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-pplate/20 text-pplate">
              <Skull className="h-9 w-9" />
            </div>
            <span className="mt-3 inline-block rounded-full bg-pplate px-3 py-1 text-xs font-black uppercase tracking-widest text-white">
              INSTANT FAIL
            </span>
            <h2 className="mt-3 text-xl font-black text-white">
              Critical Road Safety Error
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Equip a Safety Shield from the Garage Shop to absorb 1 mistake in
              Sudden Death!
            </p>

            <div className="mt-4 rounded-xl border border-slate-700 bg-slate-900 p-4 text-left">
              <p className="text-[11px] font-bold uppercase text-green-400">
                Correct Answer
              </p>
              <p className="mt-1 text-sm font-bold text-white">
                {instantFailQuestion.options[instantFailQuestion.correctIndex]}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                {instantFailQuestion.explanation}
              </p>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
                <p className="text-[10px] uppercase text-slate-400">Streak</p>
                <p className="font-mono text-xl font-black text-white">
                  {suddenDeathStreak}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
                <p className="text-[10px] uppercase text-slate-400">Best</p>
                <p className="font-mono text-xl font-black text-lplate">
                  {appState.suddenDeathHighScore}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
                <p className="text-[10px] uppercase text-slate-400">Coins</p>
                <p className="font-mono text-xl font-black text-amber-300">
                  +{sessionCoins} 🪙
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Button
                variant="danger"
                onClick={() => initSession(driveReadyRepo.getState())}
              >
                <RotateCcw className="h-4 w-4" />
                Retry Sudden Death
              </Button>
              <Link href="/">
                <Button variant="secondary">Dashboard &amp; Shop</Button>
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function QuizModePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl rounded-2xl border border-slate-800 bg-road-card p-8 text-center text-sm text-slate-400">
          Loading Australian Theory Engine...
        </div>
      }
    >
      <QuizModeContent />
    </Suspense>
  );
}
