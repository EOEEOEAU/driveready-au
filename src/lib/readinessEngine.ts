import {
  ALL_CATEGORIES,
  getStateConfig,
  Question,
  QuestionCategory,
  SpecificAUState,
} from "@/data/states";
import { SEED_QUESTIONS } from "@/data/seedQuestions";
import { LocalDriveReadyState, UserQuestionProgress } from "./storage";

export interface CategoryMasteryStat {
  category: QuestionCategory;
  attempted: number;
  correct: number;
  accuracyPct: number;
}

export interface ReadinessBreakdown {
  overallPct: number;
  statusLabel: "Needs Practice" | "Getting Close" | "Test Ready";
  statusBand: "red" | "yellow" | "green";
  categoryMasteryPct: number;
  mockPassRatePct: number;
  simPassRatePct: number;
  redFlagBonusPct: number;
  redFlagVaultCount: number;
  categoryStats: CategoryMasteryStat[];
}

/**
 * Returns all applicable questions for the selected AU state:
 * includes 'ALL' + state-specific overrides while filtering out excludedStates.
 */
export function getQuestionsForState(
  stateCode: SpecificAUState,
  pool: Question[] = SEED_QUESTIONS
): Question[] {
  return pool.filter((q) => {
    const excluded = q.excludedStates?.includes(stateCode) ?? false;
    if (excluded) return false;
    return q.states.includes("ALL") || q.states.includes(stateCode);
  });
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Builds a realistic State Mock Exam matching the state's exact question count.
 * Prioritises state-specific overrides and due SM-2 questions, then fills up to target.
 */
export function buildMockExamDeck(
  stateCode: SpecificAUState,
  progressMap: Record<string, UserQuestionProgress>,
  pool: Question[] = SEED_QUESTIONS
): Question[] {
  const stateConfig = getStateConfig(stateCode);
  const eligible = getQuestionsForState(stateCode, pool);

  // Separate state-specific overrides and Give Way questions (for SA/QLD weighting)
  const stateOverrides = shuffleArray(
    eligible.filter((q) => !q.states.includes("ALL"))
  );
  const giveWayQuestions = shuffleArray(
    eligible.filter(
      (q) =>
        q.category === "Intersections & Give Way" &&
        !stateOverrides.some((s) => s.id === q.id)
    )
  );
  const otherQuestions = shuffleArray(
    eligible.filter(
      (q) =>
        !stateOverrides.some((s) => s.id === q.id) &&
        !giveWayQuestions.some((g) => g.id === q.id)
    )
  );

  // Sort remaining slightly preferring due/missed questions
  const now = Date.now();
  otherQuestions.sort((a, b) => {
    const pa = progressMap[a.id];
    const pb = progressMap[b.id];
    const aDue = pa ? new Date(pa.nextReviewAt).getTime() <= now : true;
    const bDue = pb ? new Date(pb.nextReviewAt).getTime() <= now : true;
    if (aDue && !bDue) return -1;
    if (!aDue && bDue) return 1;
    return 0;
  });

  const ordered = [...stateOverrides, ...giveWayQuestions, ...otherQuestions];
  const targetCount = Math.min(stateConfig.questionCount, ordered.length);
  return shuffleArray(ordered.slice(0, targetCount));
}

export function getSuddenDeathDeck(
  stateCode: SpecificAUState,
  pool: Question[] = SEED_QUESTIONS
): Question[] {
  const eligible = getQuestionsForState(stateCode, pool);
  const critical = eligible.filter((q) => q.isCriticalFail);
  return shuffleArray(critical.length > 0 ? critical : eligible);
}

export function getRedFlagVaultQuestions(
  stateCode: SpecificAUState,
  progressMap: Record<string, UserQuestionProgress>,
  pool: Question[] = SEED_QUESTIONS
): Question[] {
  const eligible = getQuestionsForState(stateCode, pool);
  const vaulted = eligible.filter((q) => progressMap[q.id]?.inRedFlagVault);
  return shuffleArray(vaulted);
}

export function getDailyCommuteDeck(
  stateCode: SpecificAUState,
  progressMap: Record<string, UserQuestionProgress>,
  pool: Question[] = SEED_QUESTIONS
): Question[] {
  const eligible = getQuestionsForState(stateCode, pool);
  const now = Date.now();
  const due = eligible.filter((q) => {
    const p = progressMap[q.id];
    return !p || p.inRedFlagVault || new Date(p.nextReviewAt).getTime() <= now;
  });
  const source = due.length >= 5 ? shuffleArray(due) : shuffleArray(eligible);
  return source.slice(0, 5);
}

export function getCategoryDeck(
  stateCode: SpecificAUState,
  category: QuestionCategory,
  pool: Question[] = SEED_QUESTIONS
): Question[] {
  return shuffleArray(
    getQuestionsForState(stateCode, pool).filter((q) => q.category === category)
  );
}

export function getTimeAttackDeck(
  stateCode: SpecificAUState,
  pool: Question[] = SEED_QUESTIONS
): Question[] {
  return shuffleArray(getQuestionsForState(stateCode, pool));
}

export type PracticeScenarioFilter =
  | "all"
  | "critical"
  | "unmastered"
  | QuestionCategory;

/**
 * Returns the full state-eligible theory question pool filtered by driving scenario.
 * Supports sequential study through every question or shuffled drill order.
 */
export function getPracticePoolDeck(
  stateCode: SpecificAUState,
  filter: PracticeScenarioFilter,
  progressMap: Record<string, UserQuestionProgress>,
  pool: Question[] = SEED_QUESTIONS,
  shuffle = false
): Question[] {
  const eligible = getQuestionsForState(stateCode, pool);
  let filtered: Question[];

  if (filter === "all") {
    filtered = eligible;
  } else if (filter === "critical") {
    filtered = eligible.filter((q) => q.isCriticalFail);
  } else if (filter === "unmastered") {
    filtered = eligible.filter((q) => {
      const p = progressMap[q.id];
      return !p || p.inRedFlagVault || p.correctCount === 0;
    });
  } else {
    filtered = eligible.filter((q) => q.category === filter);
  }

  return shuffle ? shuffleArray(filtered) : [...filtered];
}

export function getPracticeScenarioCounts(
  stateCode: SpecificAUState,
  progressMap: Record<string, UserQuestionProgress>,
  pool: Question[] = SEED_QUESTIONS
): Record<PracticeScenarioFilter, number> {
  const eligible = getQuestionsForState(stateCode, pool);
  const counts = {
    all: eligible.length,
    critical: eligible.filter((q) => q.isCriticalFail).length,
    unmastered: eligible.filter((q) => {
      const p = progressMap[q.id];
      return !p || p.inRedFlagVault || p.correctCount === 0;
    }).length,
  } as Record<PracticeScenarioFilter, number>;

  for (const cat of ALL_CATEGORIES) {
    counts[cat] = eligible.filter((q) => q.category === cat).length;
  }
  return counts;
}

/**
 * SM-2 Spaced Repetition Update
 * quality: 5 = confident correct, 2 = incorrect (resets interval & adds to Red Flag Vault)
 */
export function updateSM2Progress(
  existing: UserQuestionProgress | undefined,
  question: Question,
  isCorrect: boolean,
  clearVaultOnCorrect = false
): UserQuestionProgress {
  const now = new Date();
  const prev: UserQuestionProgress = existing ?? {
    questionId: question.id,
    category: question.category,
    attempts: 0,
    correctCount: 0,
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    nextReviewAt: now.toISOString(),
    inRedFlagVault: false,
    lastAnsweredAt: now.toISOString(),
  };

  const quality = isCorrect ? 5 : 1;
  let easeFactor =
    prev.easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (easeFactor < 1.3) easeFactor = 1.3;

  let repetitions = prev.repetitions;
  let intervalDays = prev.intervalDays;

  if (isCorrect) {
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 6;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor);
    }
    repetitions += 1;
  } else {
    repetitions = 0;
    intervalDays = 1;
  }

  const nextReview = new Date(now.getTime() + intervalDays * 86_400_000);

  return {
    questionId: question.id,
    category: question.category,
    attempts: prev.attempts + 1,
    correctCount: prev.correctCount + (isCorrect ? 1 : 0),
    easeFactor: Number(easeFactor.toFixed(2)),
    intervalDays,
    repetitions,
    nextReviewAt: nextReview.toISOString(),
    inRedFlagVault: isCorrect
      ? clearVaultOnCorrect
        ? false
        : prev.inRedFlagVault
      : true,
    lastAnsweredAt: now.toISOString(),
  };
}

/**
 * Evaluates a Mock Exam using the exact state pass rules
 * (including QLD 90% Give Way / 80% General and SA 100% on Give Way).
 */
export function evaluateMockExam(
  stateCode: SpecificAUState,
  questions: Question[],
  answers: Record<string, number>
): {
  correctCount: number;
  total: number;
  percentage: number;
  giveWayCorrect: number;
  giveWayTotal: number;
  giveWayPct: number;
  passed: boolean;
  reason: string;
} {
  const cfg = getStateConfig(stateCode);
  let correctCount = 0;
  let giveWayCorrect = 0;
  let giveWayTotal = 0;

  for (const q of questions) {
    const isCorrect = answers[q.id] === q.correctIndex;
    if (isCorrect) correctCount += 1;
    if (q.category === "Intersections & Give Way") {
      giveWayTotal += 1;
      if (isCorrect) giveWayCorrect += 1;
    }
  }

  const total = Math.max(questions.length, 1);
  const percentage = Math.round((correctCount / total) * 100);
  const giveWayPct =
    giveWayTotal > 0 ? Math.round((giveWayCorrect / giveWayTotal) * 100) : 100;

  const meetsOverall = percentage >= cfg.passPercent;
  const meetsGiveWay = cfg.giveWayPassPercent
    ? giveWayPct >= cfg.giveWayPassPercent
    : true;

  const passed = meetsOverall && meetsGiveWay;

  let reason = `Passed ${cfg.code} standard (${percentage}% vs ${cfg.passPercent}% required).`;
  if (!meetsGiveWay && cfg.giveWayPassPercent) {
    reason = `Failed ${cfg.code} Give Way requirement: scored ${giveWayPct}% on Give Way (${cfg.giveWayPassPercent}% required).`;
  } else if (!meetsOverall) {
    reason = `Scored ${percentage}%, below ${cfg.code} pass mark of ${cfg.passPercent}%.`;
  }

  return {
    correctCount,
    total,
    percentage,
    giveWayCorrect,
    giveWayTotal,
    giveWayPct,
    passed,
    reason,
  };
}

/**
 * Pass Readiness Formula:
 * 60% Category Mastery (avg accuracy across all 10 categories)
 * + 25% Recent Mock Exam Pass Rate (last 5 exams)
 * + 15% 2D Simulator Pass Rate (last 5 runs)
 * + Red Flag Vault Boss Clear bonus (+5% when vault is empty and earned)
 */
export function calculateReadiness(
  state: LocalDriveReadyState
): ReadinessBreakdown {
  const progressList = Object.values(state.questionProgress);

  const categoryStats: CategoryMasteryStat[] = ALL_CATEGORIES.map((category) => {
    const items = progressList.filter((p) => p.category === category);
    const attempted = items.reduce((sum, p) => sum + p.attempts, 0);
    const correct = items.reduce((sum, p) => sum + p.correctCount, 0);
    const accuracyPct =
      attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    return { category, attempted, correct, accuracyPct };
  });

  // Average accuracy across all 10 categories (unattempted categories count as 0% so learners cover everything)
  const categoryMasteryPct = Math.round(
    categoryStats.reduce((sum, c) => sum + c.accuracyPct, 0) /
      ALL_CATEGORIES.length
  );

  // Recent Mock Exam Pass Rate (last 5 exams)
  const recentMocks = state.mockExams.slice(0, 5);
  const mockPassRatePct =
    recentMocks.length > 0
      ? Math.round(
          (recentMocks.filter((m) => m.passed).length / recentMocks.length) *
            100
        )
      : 0;

  // Recent 2D Simulator Pass Rate (last 5 runs)
  const recentSims = state.simRuns.slice(0, 5);
  const simPassRatePct =
    recentSims.length > 0
      ? Math.round(
          (recentSims.filter((r) => r.passed).length / recentSims.length) * 100
        )
      : 0;

  const redFlagVaultCount = progressList.filter((p) => p.inRedFlagVault).length;
  const redFlagBonusPct =
    redFlagVaultCount === 0 ? state.redFlagVaultBonusPct : 0;

  const rawScore =
    categoryMasteryPct * 0.6 +
    mockPassRatePct * 0.25 +
    simPassRatePct * 0.15 +
    redFlagBonusPct;

  const overallPct = Math.max(0, Math.min(100, Math.round(rawScore)));

  let statusBand: "red" | "yellow" | "green" = "red";
  let statusLabel: "Needs Practice" | "Getting Close" | "Test Ready" =
    "Needs Practice";

  if (overallPct >= 85) {
    statusBand = "green";
    statusLabel = "Test Ready";
  } else if (overallPct >= 60) {
    statusBand = "yellow";
    statusLabel = "Getting Close";
  }

  return {
    overallPct,
    statusLabel,
    statusBand,
    categoryMasteryPct,
    mockPassRatePct,
    simPassRatePct,
    redFlagBonusPct,
    redFlagVaultCount,
    categoryStats,
  };
}
