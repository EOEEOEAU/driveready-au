import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { ALL_CATEGORIES, QuestionCategory, SpecificAUState } from "@/data/states";

export interface UserQuestionProgress {
  questionId: string;
  category: QuestionCategory;
  attempts: number;
  correctCount: number;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewAt: string;
  inRedFlagVault: boolean;
  lastAnsweredAt: string;
}

export interface MockExamResult {
  id: string;
  stateCode: SpecificAUState;
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
  giveWayPassed?: boolean;
  completedAt: string;
}

export interface PdaItemSummary {
  item:
    | "Flow"
    | "Look Behind"
    | "Movement"
    | "Path"
    | "Responsiveness"
    | "Signal"
    | "Vehicle Management";
  score: number;
  faults: number;
  criticalFaults: number;
  status: "PASS" | "WATCH" | "FAIL";
}

export interface SimEventLog {
  timestampSec: number;
  item: PdaItemSummary["item"];
  severity: "info" | "minor" | "critical";
  message: string;
}

export interface SimRunRecord {
  id: string;
  stateCode: SpecificAUState;
  scenarioId: string;
  scenarioTitle: string;
  passed: boolean;
  score: number;
  durationSeconds: number;
  instantFailReason?: string;
  pdaBreakdown: PdaItemSummary[];
  events: SimEventLog[];
  completedAt: string;
}

export interface SupervisorFaultCounts {
  missedHeadCheck: number;
  brakedBeforeSignalling: number;
  rollingStop: number;
  speedCreep: number;
  lateIndicator: number;
  verbalIntervention: number;
}

export interface SupervisorSessionRecord {
  id: string;
  stateCode: SpecificAUState;
  questId: string;
  questTitle: string;
  durationMinutes: number;
  simulatedPassed: boolean;
  faults: SupervisorFaultCounts;
  positives: number;
  aiDebriefBullets: string[];
  notes?: string;
  completedAt: string;
}

export interface DriverRank {
  level: number;
  title: string;
  minXp: number;
  nextXp: number | null;
  badgeColor: string;
}

export const DRIVER_RANKS: DriverRank[] = [
  { level: 1, title: "L-Plate Rookie", minXp: 0, nextXp: 250, badgeColor: "text-slate-300" },
  { level: 2, title: "Suburban Cruiser", minXp: 250, nextXp: 650, badgeColor: "text-blue-400" },
  { level: 3, title: "Roundabout Tactician", minXp: 650, nextXp: 1200, badgeColor: "text-lplate" },
  { level: 4, title: "Hazard Hunter", minXp: 1200, nextXp: 2000, badgeColor: "text-orange-400" },
  { level: 5, title: "Red-P Challenger", minXp: 2000, nextXp: 3200, badgeColor: "text-rose-400" },
  { level: 6, title: "Green-P Ace", minXp: 3200, nextXp: 4800, badgeColor: "text-emerald-400" },
  { level: 7, title: "AU Road Master", minXp: 4800, nextXp: null, badgeColor: "text-green-400" },
];

export function getDriverRank(xp: number): {
  current: DriverRank;
  progressPct: number;
  xpToNext: number;
} {
  let current = DRIVER_RANKS[0];
  for (const r of DRIVER_RANKS) {
    if (xp >= r.minXp) current = r;
  }
  if (current.nextXp === null) {
    return { current, progressPct: 100, xpToNext: 0 };
  }
  const span = current.nextXp - current.minXp;
  const into = xp - current.minXp;
  return {
    current,
    progressPct: Math.max(0, Math.min(100, Math.round((into / span) * 100))),
    xpToNext: Math.max(0, current.nextXp - xp),
  };
}

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export const BADGE_DEFINITIONS: BadgeDef[] = [
  { id: "combo-5", title: "Hot Streak x5", description: "Hit a 5-question answer combo", icon: "🔥" },
  { id: "combo-10", title: "Unstoppable x10", description: "Chain 10 correct answers in a row", icon: "⚡" },
  { id: "mock-pass", title: "Theory Victor", description: "Pass an official State Mock Exam", icon: "🎓" },
  { id: "vault-crusher", title: "Vault Crusher", description: "Clear the Red Flag Boss Battle", icon: "🛡️" },
  { id: "hpt-ace", title: "Hazard Ace", description: "Pass an Australian Hazard Perception Test", icon: "👁️" },
  { id: "road-mock-pass", title: "PDA Road Pass", description: "Pass the Full 4-Checkpoint Practical Mock", icon: "🏁" },
  { id: "sudden-10", title: "Ice Nerves", description: "Survive 10+ in Sudden Death mode", icon: "💀" },
  { id: "blitz-12", title: "Blitz Legend", description: "Score 12+ in 60s Time Attack Blitz", icon: "⏱️" },
  { id: "shield-save", title: "Second Chance", description: "Survive a mistake using a Shield power-up", icon: "🔰" },
  { id: "century-scholar", title: "Century Scholar", description: "Answer 100+ theory questions total", icon: "📚" },
  { id: "all-rounder", title: "All-Rounder", description: "Practice all 10 official road-rule domains", icon: "🌟" },
  { id: "coin-tycoon", title: "Coin Collector", description: "Earn 300+ Road Coins in your garage", icon: "🪙" },
];

export type PowerUpType = "hints5050" | "shields" | "doubleXpTokens" | "streakFreezes";

export interface PowerUpItemDef {
  id: PowerUpType;
  name: string;
  cost: number;
  icon: string;
  description: string;
}

export const POWERUP_SHOP: PowerUpItemDef[] = [
  {
    id: "hints5050",
    name: "50/50 Road Hint",
    cost: 40,
    icon: "🎯",
    description: "Eliminates 2 wrong options on a tricky question.",
  },
  {
    id: "doubleXpTokens",
    name: "2x XP Booster",
    cost: 60,
    icon: "🚀",
    description: "Doubles ALL XP earned for an entire quiz session!",
  },
  {
    id: "shields",
    name: "Safety Shield",
    cost: 80,
    icon: "🛡️",
    description: "Absorbs 1 wrong answer in Sudden Death or Time Attack!",
  },
  {
    id: "streakFreezes",
    name: "Streak Freeze",
    cost: 100,
    icon: "❄️",
    description: "Protects your Daily Commute streak if you miss a day.",
  },
];

export interface DailyMissionProgress {
  dateKey: string;
  questionsToday: number;
  maxComboToday: number;
  testsCompletedToday: number;
  claimedIds: string[];
}

export interface TrainerStudent {
  id: string;
  name: string;
  stateCode: SpecificAUState;
  transmission: "Automatic" | "Manual";
  licenceStage: "Learner (L)" | "Pre-PDA Ready" | "Red P1";
  targetTestDate: string;
  loggedMinutes: number;
  simAllocatedByTrainer?: boolean;
  notes: string;
  createdAt: string;
}

export interface BehaviourRatings {
  observation: number; // 1-5 Mirrors & Blind-Spot Head Checks
  speedControl: number; // 1-5 Speed Limits & School Zones
  gapSelection: number; // 1-5 Give Way & Roundabouts
  vehicleControl: number; // 1-5 Steering, Braking & Parking
  calmness: number; // 1-5 Composure & Hazard Confidence
}

export interface BehaviourRecord {
  id: string;
  studentId: string;
  lessonDate: string;
  durationMinutes: number;
  roadEnvironment:
    | "Suburban"
    | "CBD / Heavy Traffic"
    | "Freeway / Highway"
    | "Night / Wet Weather"
    | "PDA Mock Route";
  ratings: BehaviourRatings;
  tags: string[];
  criticalIncidents: number;
  trainerNotes: string;
  createdAt: string;
}

export type AllocatedTaskType =
  | "theory-mock"
  | "theory-category"
  | "time-attack"
  | "hpt-sim"
  | "road-mock-sim"
  | "real-road-drill";

export interface AllocatedTask {
  id: string;
  studentId: string;
  title: string;
  description: string;
  taskType: AllocatedTaskType;
  targetCategory?: QuestionCategory;
  dueDate: string;
  priority: "High" | "Normal";
  xpReward: number;
  coinReward: number;
  status: "assigned" | "in-progress" | "completed";
  createdAt: string;
  completedAt?: string;
}

export const BEHAVIOUR_TAG_PRESETS = {
  watch: [
    "Missed Head Checks",
    "Rolling Stop Tendency",
    "Speed Creep",
    "Late Indicators",
    "Braked Before Mirror",
    "Wide Roundabout Path",
    "Hesitant Gap Selection",
    "Kerbing Risk",
  ],
  positive: [
    "Strong Hazard Scanning",
    "Zero Verbal Interventions",
    "Clean Full Stops",
    "Smooth Lane Merges",
    "Great School Zone Drop",
    "Calm Under Pressure",
  ],
};

export interface LessonBooking {
  id: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  durationMinutes: number;
  pickupLocation: string;
  lessonFocus: string;
  lessonMode?: "in-person" | "ai-guided";
  requestedByStudent?: boolean;
  feeAud: number;
  paymentStatus: "Paid" | "Unpaid";
  status: "Requested" | "Scheduled" | "Completed" | "Cancelled" | "No-Show";
  notes: string;
  createdAt: string;
}

export const PDA_MANOEUVRES = [
  "Reverse Parallel Park",
  "Left Something Behind",
  "Forward Bay Park",
  "3-Point Turn",
  "Hill Start",
  "Multi-Lane Roundabouts",
  "Freeway Merge",
  "40 km/h School Zone",
  "Stop & Give Way",
  "Emergency Braking",
] as const;

export interface TrainingRecord {
  id: string;
  studentId: string;
  lessonDate: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  isNightDrive: boolean;
  odometerStartKm: number;
  odometerEndKm: number;
  weatherCondition: "Dry" | "Wet" | "Dusk / Night";
  trafficDensity: "Light" | "Moderate" | "Heavy";
  manoeuvresPractised: string[];
  competencyStatus: "Introduced" | "Developing" | "PDA Competent";
  instructorSigned: boolean;
  instructorLicenceNo: string;
  summaryNotes: string;
  createdAt: string;
}

export interface DailyMissionDef {
  id: "q10" | "combo5" | "test1";
  title: string;
  target: number;
  xpReward: number;
  coinReward: number;
  getCurrent: (m: DailyMissionProgress) => number;
}

export const DAILY_MISSIONS: DailyMissionDef[] = [
  {
    id: "q10",
    title: "Answer 10 Theory Questions",
    target: 10,
    xpReward: 100,
    coinReward: 50,
    getCurrent: (m) => m.questionsToday,
  },
  {
    id: "combo5",
    title: "Reach a 5x Answer Combo",
    target: 5,
    xpReward: 120,
    coinReward: 60,
    getCurrent: (m) => m.maxComboToday,
  },
  {
    id: "test1",
    title: "Finish 1 Mock, Blitz, HPT or Road Mock",
    target: 1,
    xpReward: 150,
    coinReward: 80,
    getCurrent: (m) => m.testsCompletedToday,
  },
];

export type UserRole = "student" | "trainer";

export type KnowledgeLevel = "zero" | "some-theory" | "ready-for-test";

export interface AuthUser {
  role: UserRole;
  name: string;
  email: string;
  provider?: "email" | "google" | "apple" | "demo";
  appleUserId?: string;
  studentId?: string;
  instructorLicenceNo?: string;
  knowledgeLevel?: KnowledgeLevel;
  loggedInAt: string;
}

export interface StudyPlanStep {
  id: string;
  week: number;
  weekTitle: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  actionLabel: string;
  actionHref: string;
  completed: boolean;
}

export interface AiStudyPlan {
  id: string;
  stateCode: SpecificAUState;
  knowledgeLevel: KnowledgeLevel;
  goal: string;
  targetWeeks: number;
  dailyMinutes: number;
  summary: string;
  providerUsed: string;
  starterBasics: Array<{ title: string; tip: string }>;
  steps: StudyPlanStep[];
  createdAt: string;
}

export interface RegisteredAccount {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  password: string;
  stateCode?: SpecificAUState;
  knowledgeLevel?: KnowledgeLevel;
  studentId?: string;
  instructorLicenceNo?: string;
  createdAt: string;
}

export interface TrainerLinkConnection {
  trainerName: string;
  trainerEmail: string;
  instructorLicenceNo: string;
  inviteCode: string;
  status: "pending" | "accepted";
  invitedAt: string;
  acceptedAt?: string;
}

export const SIM_FREE_TRIAL_SECONDS = 300; // 5-minute trial session
export const TRIAL_COOLDOWN_MS = 60 * 60 * 1000; // 60-minute wait between trial sessions

export interface GlobalTrialStatus {
  isCooldown: boolean;
  remainingSec: number;
  cooldownRemainingSec: number;
  cooldownUntil: string | null;
}

export interface SubscriptionCartItem {
  planId: string;
  role: UserRole;
  name: string;
  priceAud: number;
  billingCycle: string;
}

export interface SubscriptionOrder {
  id: string;
  items: SubscriptionCartItem[];
  totalAud: number;
  customerName: string;
  customerEmail: string;
  paymentMethod: "Apple Pay" | "Apple App Store Subscription";
  notes: string;
  status: "pending_confirmation" | "confirmed";
  transactionId?: string;
  createdAt: string;
}

export interface ActiveSubscription {
  transactionId: string;
  sessionId: string;
  planId: string;
  appleProductId: string;
  role: UserRole;
  planName: string;
  priceAud: number;
  billingCycle: "monthly" | "quarterly" | "yearly";
  billingLabel: string;
  channel: "apple_pay_web" | "apple_app_store_iap";
  settlementMode: "live" | "sandbox";
  status: "active" | "canceling" | "expired";
  autoRenew: boolean;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  customerEmail: string;
  entitlementToken: string;
}

export function isSubscriptionEntitled(sub: ActiveSubscription | null | undefined): boolean {
  if (!sub) return false;
  if (sub.status === "expired") return false;
  const endMs = new Date(sub.currentPeriodEnd).getTime();
  return Number.isFinite(endMs) && endMs > Date.now();
}

export interface RedeemedAccessInfo {
  code: string;
  tier: UserRole;
  label: string;
  redeemedAt: string;
}

const VALID_REDEEM_CODES: Record<string, { tier: UserRole; label: string }> = {
  // 5 Student Full-Access Redeem Codes
  "DRAU-STU-7K4M-9P2X": { tier: "student", label: "Student Full Pro Access" },
  "DRAU-STU-3N8Q-5W6V": { tier: "student", label: "Student Full Pro Access" },
  "DRAU-STU-9R2T-4Y7B": { tier: "student", label: "Student Full Pro Access" },
  "DRAU-STU-6H5C-8J3D": { tier: "student", label: "Student Full Pro Access" },
  "DRAU-STU-2F9L-7G4Z": { tier: "student", label: "Student Full Pro Access" },
  // 5 Trainer Full-Access Redeem Codes
  "DRAU-TRN-8M4K-2Q9P": { tier: "trainer", label: "Trainer Full Pro Access" },
  "DRAU-TRN-5X7V-6N3W": { tier: "trainer", label: "Trainer Full Pro Access" },
  "DRAU-TRN-4B9Y-7R2T": { tier: "trainer", label: "Trainer Full Pro Access" },
  "DRAU-TRN-3D8J-5C6H": { tier: "trainer", label: "Trainer Full Pro Access" },
  "DRAU-TRN-7Z4G-9L2F": { tier: "trainer", label: "Trainer Full Pro Access" },
};

export const TRAINER_EMAIL_ALLOWLIST: string[] = [
  "trainer@driveready.au",
  "eoeeoeau@gmail.com",
];

export function resolveRoleForEmail(
  email: string,
  registeredAccounts: RegisteredAccount[],
  identityRoles?: string[]
): UserRole {
  const clean = email.trim().toLowerCase();
  if (identityRoles?.some((r) => r.toLowerCase() === "trainer" || r.toLowerCase() === "admin")) {
    return "trainer";
  }
  if (TRAINER_EMAIL_ALLOWLIST.includes(clean)) {
    return "trainer";
  }
  const existing = registeredAccounts.find(
    (a) => a.email.toLowerCase() === clean
  );
  if (existing) return existing.role;
  return "student";
}

export interface LocalDriveReadyState {
  authUser: AuthUser | null;
  registeredAccounts: RegisteredAccount[];
  simTrialRemainingSec: number;
  simSubscriptionActive: boolean;
  simSubscriptionPlan?: string;
  trainerTrialRemainingSec: number;
  trainerSubscriptionActive: boolean;
  trainerSubscriptionPlan?: string;
  globalTrialRemainingSec: number;
  globalTrialCooldownUntil: string | null;
  subscriptionCart: SubscriptionCartItem[];
  subscriptionOrders: SubscriptionOrder[];
  activeSubscription: ActiveSubscription | null;
  redeemedAccess: RedeemedAccessInfo | null;
  redeemedCodesUsed: string[];
  studyPlan: AiStudyPlan | null;
  trainerLink: TrainerLinkConnection | null;
  selectedState: SpecificAUState;
  questionProgress: Record<string, UserQuestionProgress>;
  mockExams: MockExamResult[];
  simRuns: SimRunRecord[];
  supervisorSessions: SupervisorSessionRecord[];
  suddenDeathHighScore: number;
  timeAttackHighScore: number;
  dailyStreak: number;
  streakFreezes: number;
  lastDailyCompletedDate: string | null;
  redFlagVaultBonusPct: number;
  totalLoggedMinutes: number;
  xp: number;
  roadCoins: number;
  bestCombo: number;
  unlockedBadges: string[];
  hptBestScore: number;
  inventory: {
    hints5050: number;
    shields: number;
    doubleXpTokens: number;
  };
  dailyMissions: DailyMissionProgress;
  activeStudentId: string;
  students: TrainerStudent[];
  behaviourRecords: BehaviourRecord[];
  allocatedTasks: AllocatedTask[];
  lessonBookings: LessonBooking[];
  trainingRecords: TrainingRecord[];
}

const STORAGE_KEY = "driveready_au_state_v1";
const SAMPLE_BACKUP_KEY = "driveready_au_sample_backup_v1";

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getYesterdayDateKey(): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - 1);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function freshDailyMissions(): DailyMissionProgress {
  return {
    dateKey: getTodayDateKey(),
    questionsToday: 0,
    maxComboToday: 0,
    testsCompletedToday: 0,
    claimedIds: [],
  };
}

const SEED_STUDENTS: TrainerStudent[] = [
  {
    id: "stu-liam",
    name: "Liam Chen",
    stateCode: "WA",
    transmission: "Automatic",
    licenceStage: "Pre-PDA Ready",
    targetTestDate: "2027-01-15",
    loggedMinutes: 2070, // 34.5 hrs
    notes: "Confident on suburban streets; sharpening blind-spot checks and 40 km/h school zones before Joondalup PDA.",
    createdAt: "2026-11-10T08:00:00.000Z",
  },
  {
    id: "stu-maya",
    name: "Maya Patel",
    stateCode: "NSW",
    transmission: "Automatic",
    licenceStage: "Learner (L)",
    targetTestDate: "2027-03-01",
    loggedMinutes: 4680, // 78 hrs
    notes: "Strong speed discipline (90 km/h L-max). Needs extra practice with multi-lane roundabout exits.",
    createdAt: "2026-10-22T08:00:00.000Z",
  },
  {
    id: "stu-noah",
    name: "Noah Williams",
    stateCode: "VIC",
    transmission: "Manual",
    licenceStage: "Learner (L)",
    targetTestDate: "2027-04-20",
    loggedMinutes: 1140, // 19 hrs
    notes: "Smooth clutch control on hills. Next focus: Melbourne Hook Turns and night scanning.",
    createdAt: "2026-11-28T08:00:00.000Z",
  },
];

const SEED_BEHAVIOUR_RECORDS: BehaviourRecord[] = [
  {
    id: "beh-1",
    studentId: "stu-liam",
    lessonDate: "2026-12-03",
    durationMinutes: 60,
    roadEnvironment: "PDA Mock Route",
    ratings: {
      observation: 3,
      speedControl: 4,
      gapSelection: 4,
      vehicleControl: 5,
      calmness: 4,
    },
    tags: ["Missed Head Checks", "Clean Full Stops", "Calm Under Pressure"],
    criticalIncidents: 1,
    trainerNotes:
      "Smooth steering and crisp 2-second stops. Missed one right shoulder head check merging past a parked van — assigned 2D Hazard & Road Mock practice.",
    createdAt: "2026-12-03T06:00:00.000Z",
  },
  {
    id: "beh-2",
    studentId: "stu-maya",
    lessonDate: "2026-12-04",
    durationMinutes: 60,
    roadEnvironment: "Suburban",
    ratings: {
      observation: 4,
      speedControl: 5,
      gapSelection: 3,
      vehicleControl: 4,
      calmness: 4,
    },
    tags: ["Late Indicators", "Great School Zone Drop"],
    criticalIncidents: 0,
    trainerNotes:
      "Spot-on 40 km/h school zone timing. Keep activating left exit indicator earlier at multi-lane roundabouts.",
    createdAt: "2026-12-04T07:30:00.000Z",
  },
];

const SEED_ALLOCATED_TASKS: AllocatedTask[] = [
  {
    id: "task-1",
    studentId: "stu-liam",
    title: "Pass Full 4-Checkpoint 2D Road Mock",
    description:
      "Focus on Mirror (M) -> Right Indicator (E) -> Blind-Spot Head Check (Space) before merging around the parked hazard van.",
    taskType: "road-mock-sim",
    dueDate: "2026-12-10",
    priority: "High",
    xpReward: 150,
    coinReward: 80,
    status: "assigned",
    createdAt: "2026-12-03T06:15:00.000Z",
  },
  {
    id: "task-2",
    studentId: "stu-liam",
    title: "Drill Roundabouts & Lanes Theory (90%+)",
    description:
      "Complete the Roundabouts & Lanes category drill before next Thursday's lesson.",
    taskType: "theory-category",
    targetCategory: "Roundabouts & Lanes",
    dueDate: "2026-12-11",
    priority: "Normal",
    xpReward: 100,
    coinReward: 50,
    status: "assigned",
    createdAt: "2026-12-03T06:20:00.000Z",
  },
  {
    id: "task-3",
    studentId: "stu-maya",
    title: "Complete Dusk Hazard Perception Test (HPT)",
    description:
      "Achieve 12/15 or higher spotting low-light right-turners and merging utes.",
    taskType: "hpt-sim",
    dueDate: "2026-12-12",
    priority: "High",
    xpReward: 140,
    coinReward: 70,
    status: "assigned",
    createdAt: "2026-12-04T08:00:00.000Z",
  },
];

const SEED_BOOKINGS: LessonBooking[] = [
  {
    id: "bk-1",
    studentId: "stu-liam",
    date: "2026-12-08",
    startTime: "15:30",
    durationMinutes: 60,
    pickupLocation: "Joondalup DoT Licensing Centre",
    lessonFocus: "Full Pre-PDA Mock Route & School Zones",
    feeAud: 80,
    paymentStatus: "Paid",
    status: "Scheduled",
    notes: "Practise Joondalup roundabout circuit + reverse parallel park.",
    createdAt: "2026-12-04T09:00:00.000Z",
  },
  {
    id: "bk-2",
    studentId: "stu-maya",
    date: "2026-12-09",
    startTime: "17:00",
    durationMinutes: 90,
    pickupLocation: "Parramatta Station Kiss & Ride",
    lessonFocus: "Dusk Driving & Multi-Lane Roundabout Exits",
    feeAud: 115,
    paymentStatus: "Unpaid",
    status: "Scheduled",
    notes: "Counts toward NSW 20-hour night logbook requirement.",
    createdAt: "2026-12-05T08:30:00.000Z",
  },
  {
    id: "bk-3",
    studentId: "stu-noah",
    date: "2026-12-10",
    startTime: "10:00",
    durationMinutes: 60,
    pickupLocation: "Carlton Gardens South Gate",
    lessonFocus: "Melbourne CBD Hook Turns & Manual Hill Starts",
    feeAud: 85,
    paymentStatus: "Paid",
    status: "Scheduled",
    notes: "Bring manual dual-control hatchback.",
    createdAt: "2026-12-05T10:00:00.000Z",
  },
];

const SEED_TRAINING_RECORDS: TrainingRecord[] = [
  {
    id: "tr-1",
    studentId: "stu-liam",
    lessonDate: "2026-12-03",
    startTime: "15:00",
    endTime: "16:00",
    durationMinutes: 60,
    isNightDrive: false,
    odometerStartKm: 42180,
    odometerEndKm: 42214,
    weatherCondition: "Dry",
    trafficDensity: "Moderate",
    manoeuvresPractised: [
      "Reverse Parallel Park",
      "40 km/h School Zone",
      "Stop & Give Way",
    ],
    competencyStatus: "Developing",
    instructorSigned: true,
    instructorLicenceNo: "WA-DI-48291",
    summaryNotes:
      "Clean full stops and accurate reverse parallel park. One missed head check during lane merge — keep drilling blind-spot routine.",
    createdAt: "2026-12-03T08:05:00.000Z",
  },
  {
    id: "tr-2",
    studentId: "stu-liam",
    lessonDate: "2026-11-29",
    startTime: "19:30",
    endTime: "20:30",
    durationMinutes: 60,
    isNightDrive: true,
    odometerStartKm: 42110,
    odometerEndKm: 42146,
    weatherCondition: "Dusk / Night",
    trafficDensity: "Light",
    manoeuvresPractised: ["Freeway Merge", "Multi-Lane Roundabouts"],
    competencyStatus: "PDA Competent",
    instructorSigned: true,
    instructorLicenceNo: "WA-DI-48291",
    summaryNotes:
      "Confident headlight dipping and steady 100 km/h Mitchell Fwy merging (respecting WA L-max).",
    createdAt: "2026-11-29T12:30:00.000Z",
  },
  {
    id: "tr-3",
    studentId: "stu-maya",
    lessonDate: "2026-12-04",
    startTime: "16:00",
    endTime: "17:00",
    durationMinutes: 60,
    isNightDrive: false,
    odometerStartKm: 31450,
    odometerEndKm: 31478,
    weatherCondition: "Wet",
    trafficDensity: "Heavy",
    manoeuvresPractised: ["Multi-Lane Roundabouts", "40 km/h School Zone"],
    competencyStatus: "Developing",
    instructorSigned: true,
    instructorLicenceNo: "NSW-DI-90314",
    summaryNotes:
      "Extended wet-weather following gaps nicely; work on earlier left exit signalling.",
    createdAt: "2026-12-04T09:10:00.000Z",
  },
];

const SEED_ACCOUNTS: RegisteredAccount[] = [
  {
    id: "acc-student-demo",
    role: "student",
    name: "Liam Chen",
    email: "student@driveready.au",
    password: "pass1234",
    stateCode: "WA",
    knowledgeLevel: "zero",
    studentId: "stu-liam",
    createdAt: "2026-11-10T08:00:00.000Z",
  },
  {
    id: "acc-trainer-demo",
    role: "trainer",
    name: "Alex Morgan",
    email: "trainer@driveready.au",
    password: "pass1234",
    instructorLicenceNo: "WA-DI-48291",
    createdAt: "2026-10-01T08:00:00.000Z",
  },
  {
    id: "acc-test-qa",
    role: "student",
    name: "QA Test Driver",
    email: "test@driveready.au",
    password: "Test1234!",
    stateCode: "WA",
    knowledgeLevel: "ready-for-test",
    studentId: "stu-qa-test",
    createdAt: "2026-12-08T08:00:00.000Z",
  },
];

export const DEFAULT_LOCAL_STATE: LocalDriveReadyState = {
  authUser: null,
  registeredAccounts: SEED_ACCOUNTS,
  simTrialRemainingSec: SIM_FREE_TRIAL_SECONDS,
  simSubscriptionActive: false,
  trainerTrialRemainingSec: SIM_FREE_TRIAL_SECONDS,
  trainerSubscriptionActive: false,
  globalTrialRemainingSec: SIM_FREE_TRIAL_SECONDS,
  globalTrialCooldownUntil: null,
  subscriptionCart: [],
  subscriptionOrders: [],
  activeSubscription: null,
  redeemedAccess: null,
  redeemedCodesUsed: [],
  studyPlan: null,
  trainerLink: {
    trainerName: "Alex Morgan",
    trainerEmail: "alex@driveready.au",
    instructorLicenceNo: "WA-DI-48291",
    inviteCode: "TRN-WA-48291",
    status: "pending",
    invitedAt: "2026-12-05T09:00:00.000Z",
  },
  selectedState: "WA",
  questionProgress: {},
  mockExams: [],
  simRuns: [],
  supervisorSessions: [],
  suddenDeathHighScore: 0,
  timeAttackHighScore: 0,
  dailyStreak: 0,
  streakFreezes: 1,
  lastDailyCompletedDate: null,
  redFlagVaultBonusPct: 0,
  totalLoggedMinutes: 0,
  xp: 0,
  roadCoins: 100, // Starter welcome coins for the Power-Up Garage!
  bestCombo: 0,
  unlockedBadges: [],
  hptBestScore: 0,
  inventory: {
    hints5050: 2,
    shields: 1,
    doubleXpTokens: 1,
  },
  dailyMissions: {
    dateKey: "2026-01-01",
    questionsToday: 0,
    maxComboToday: 0,
    testsCompletedToday: 0,
    claimedIds: [],
  },
  activeStudentId: "stu-liam",
  students: SEED_STUDENTS,
  behaviourRecords: SEED_BEHAVIOUR_RECORDS,
  allocatedTasks: SEED_ALLOCATED_TASKS,
  lessonBookings: SEED_BOOKINGS,
  trainingRecords: SEED_TRAINING_RECORDS,
};

let supabaseInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (supabaseInstance) return supabaseInstance;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  supabaseInstance = createClient(url, anonKey);
  return supabaseInstance;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

function ensureTodayMissions(
  m: DailyMissionProgress | undefined
): DailyMissionProgress {
  const today = getTodayDateKey();
  if (!m || m.dateKey !== today) {
    return {
      dateKey: today,
      questionsToday: 0,
      maxComboToday: 0,
      testsCompletedToday: 0,
      claimedIds: [],
    };
  }
  return { ...m, claimedIds: m.claimedIds ?? [] };
}

function readLocalState(): LocalDriveReadyState {
  if (typeof window === "undefined") return { ...DEFAULT_LOCAL_STATE };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_LOCAL_STATE,
        dailyMissions: freshDailyMissions(),
      };
    }
    const parsed = JSON.parse(raw) as Partial<LocalDriveReadyState>;
    return {
      ...DEFAULT_LOCAL_STATE,
      ...parsed,
      questionProgress: parsed.questionProgress ?? {},
      mockExams: parsed.mockExams ?? [],
      simRuns: parsed.simRuns ?? [],
      supervisorSessions: parsed.supervisorSessions ?? [],
      unlockedBadges: parsed.unlockedBadges ?? [],
      inventory: {
        ...DEFAULT_LOCAL_STATE.inventory,
        ...(parsed.inventory ?? {}),
      },
      dailyMissions: ensureTodayMissions(parsed.dailyMissions),
      activeStudentId: parsed.activeStudentId ?? DEFAULT_LOCAL_STATE.activeStudentId,
      students:
        Array.isArray(parsed.students) && parsed.students.length > 0
          ? parsed.students
          : SEED_STUDENTS,
      behaviourRecords:
        Array.isArray(parsed.behaviourRecords)
          ? parsed.behaviourRecords
          : SEED_BEHAVIOUR_RECORDS,
      allocatedTasks:
        Array.isArray(parsed.allocatedTasks)
          ? parsed.allocatedTasks
          : SEED_ALLOCATED_TASKS,
      lessonBookings:
        Array.isArray(parsed.lessonBookings)
          ? parsed.lessonBookings
          : SEED_BOOKINGS,
      trainingRecords:
        Array.isArray(parsed.trainingRecords)
          ? parsed.trainingRecords
          : SEED_TRAINING_RECORDS,
      authUser: parsed.authUser ?? null,
      registeredAccounts:
        Array.isArray(parsed.registeredAccounts) &&
        parsed.registeredAccounts.length > 0
          ? parsed.registeredAccounts
          : SEED_ACCOUNTS,
      simTrialRemainingSec:
        typeof parsed.simTrialRemainingSec === "number"
          ? Math.max(0, parsed.simTrialRemainingSec)
          : SIM_FREE_TRIAL_SECONDS,
      simSubscriptionActive: false, // Subscriptions blocked during Trial-Only launch
      simSubscriptionPlan: undefined,
      trainerTrialRemainingSec:
        typeof parsed.trainerTrialRemainingSec === "number"
          ? Math.max(0, parsed.trainerTrialRemainingSec)
          : SIM_FREE_TRIAL_SECONDS,
      trainerSubscriptionActive: false, // Subscriptions blocked during Trial-Only launch
      trainerSubscriptionPlan: undefined,
      globalTrialRemainingSec:
        typeof parsed.globalTrialRemainingSec === "number"
          ? Math.max(0, Math.min(SIM_FREE_TRIAL_SECONDS, parsed.globalTrialRemainingSec))
          : SIM_FREE_TRIAL_SECONDS,
      globalTrialCooldownUntil:
        typeof parsed.globalTrialCooldownUntil === "string"
          ? parsed.globalTrialCooldownUntil
          : null,
      subscriptionCart: Array.isArray(parsed.subscriptionCart)
        ? parsed.subscriptionCart
        : [],
      subscriptionOrders: Array.isArray(parsed.subscriptionOrders)
        ? parsed.subscriptionOrders
        : [],
      activeSubscription: parsed.activeSubscription ?? null,
      redeemedAccess: parsed.redeemedAccess ?? null,
      redeemedCodesUsed: Array.isArray(parsed.redeemedCodesUsed)
        ? parsed.redeemedCodesUsed
        : [],
      studyPlan: parsed.studyPlan ?? null,
      trainerLink:
        parsed.trainerLink !== undefined
          ? parsed.trainerLink
          : DEFAULT_LOCAL_STATE.trainerLink,
    };
  } catch {
    return {
      ...DEFAULT_LOCAL_STATE,
      dailyMissions: freshDailyMissions(),
    };
  }
}

function writeLocalState(state: LocalDriveReadyState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event("driveready-state-change"));
  } catch {
    // Ignore quota errors
  }
}

function computeDerivedBadges(
  state: LocalDriveReadyState,
  extra: string[] = []
): string[] {
  const set = new Set([...state.unlockedBadges, ...extra]);
  const progressList = Object.values(state.questionProgress);
  const totalAttempts = progressList.reduce((sum, p) => sum + p.attempts, 0);
  const attemptedCats = new Set(progressList.map((p) => p.category));

  if (state.bestCombo >= 5) set.add("combo-5");
  if (state.bestCombo >= 10) set.add("combo-10");
  if (totalAttempts >= 100) set.add("century-scholar");
  if (attemptedCats.size >= ALL_CATEGORIES.length) set.add("all-rounder");
  if (state.roadCoins >= 300) set.add("coin-tycoon");
  if (state.timeAttackHighScore >= 12) set.add("blitz-12");
  if (state.suddenDeathHighScore >= 10) set.add("sudden-10");

  return Array.from(set);
}

export const driveReadyRepo = {
  getState(): LocalDriveReadyState {
    return readLocalState();
  },

  setSelectedState(stateCode: SpecificAUState): LocalDriveReadyState {
    const current = readLocalState();
    const updated: LocalDriveReadyState = { ...current, selectedState: stateCode };
    writeLocalState(updated);
    return updated;
  },

  awardXpAndCoins(
    xpAmount: number,
    coinsAmount: number,
    comboReached = 0,
    extraBadges: string[] = []
  ): LocalDriveReadyState {
    const current = readLocalState();
    const missions = ensureTodayMissions(current.dailyMissions);
    missions.maxComboToday = Math.max(missions.maxComboToday, comboReached);

    const updated: LocalDriveReadyState = {
      ...current,
      xp: current.xp + Math.max(0, Math.round(xpAmount)),
      roadCoins: current.roadCoins + Math.max(0, Math.round(coinsAmount)),
      bestCombo: Math.max(current.bestCombo, comboReached),
      dailyMissions: missions,
    };
    updated.unlockedBadges = computeDerivedBadges(updated, extraBadges);
    writeLocalState(updated);
    return updated;
  },

  buyPowerUp(itemId: PowerUpType): {
    success: boolean;
    state: LocalDriveReadyState;
  } {
    const current = readLocalState();
    const def = POWERUP_SHOP.find((p) => p.id === itemId);
    if (!def || current.roadCoins < def.cost) {
      return { success: false, state: current };
    }
    const updated: LocalDriveReadyState = {
      ...current,
      roadCoins: current.roadCoins - def.cost,
      streakFreezes:
        itemId === "streakFreezes"
          ? current.streakFreezes + 1
          : current.streakFreezes,
      inventory: {
        ...current.inventory,
        hints5050:
          itemId === "hints5050"
            ? current.inventory.hints5050 + 1
            : current.inventory.hints5050,
        shields:
          itemId === "shields"
            ? current.inventory.shields + 1
            : current.inventory.shields,
        doubleXpTokens:
          itemId === "doubleXpTokens"
            ? current.inventory.doubleXpTokens + 1
            : current.inventory.doubleXpTokens,
      },
    };
    writeLocalState(updated);
    return { success: true, state: updated };
  },

  consumePowerUp(
    itemId: "hints5050" | "shields" | "doubleXpTokens",
    extraBadge?: string
  ): { success: boolean; state: LocalDriveReadyState } {
    const current = readLocalState();
    if (current.inventory[itemId] <= 0) {
      return { success: false, state: current };
    }
    const updated: LocalDriveReadyState = {
      ...current,
      inventory: {
        ...current.inventory,
        [itemId]: current.inventory[itemId] - 1,
      },
    };
    updated.unlockedBadges = computeDerivedBadges(
      updated,
      extraBadge ? [extraBadge] : []
    );
    writeLocalState(updated);
    return { success: true, state: updated };
  },

  claimDailyMission(missionId: DailyMissionDef["id"]): LocalDriveReadyState {
    const current = readLocalState();
    const missions = ensureTodayMissions(current.dailyMissions);
    const def = DAILY_MISSIONS.find((m) => m.id === missionId);
    if (!def) return current;
    if (missions.claimedIds.includes(missionId)) return current;
    if (def.getCurrent(missions) < def.target) return current;

    missions.claimedIds = [...missions.claimedIds, missionId];
    const updated: LocalDriveReadyState = {
      ...current,
      xp: current.xp + def.xpReward,
      roadCoins: current.roadCoins + def.coinReward,
      dailyMissions: missions,
    };
    updated.unlockedBadges = computeDerivedBadges(updated);
    writeLocalState(updated);
    return updated;
  },

  async saveQuestionProgress(
    progress: UserQuestionProgress
  ): Promise<LocalDriveReadyState> {
    const current = readLocalState();
    const missions = ensureTodayMissions(current.dailyMissions);
    missions.questionsToday += 1;

    const updated: LocalDriveReadyState = {
      ...current,
      questionProgress: {
        ...current.questionProgress,
        [progress.questionId]: progress,
      },
      dailyMissions: missions,
    };
    updated.unlockedBadges = computeDerivedBadges(updated);
    writeLocalState(updated);

    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          await supabase.from("user_question_progress").upsert(
            {
              user_id: user.id,
              question_id: progress.questionId,
              category: progress.category,
              attempts: progress.attempts,
              correct_count: progress.correctCount,
              ease_factor: progress.easeFactor,
              interval_days: progress.intervalDays,
              repetitions: progress.repetitions,
              next_review_at: progress.nextReviewAt,
              in_red_flag_vault: progress.inRedFlagVault,
              last_answered_at: progress.lastAnsweredAt,
            },
            { onConflict: "user_id,question_id" }
          );
        }
      } catch {
        // Fallback already persisted locally
      }
    }

    return updated;
  },

  async clearRedFlagVaultWithBonus(): Promise<LocalDriveReadyState> {
    const current = readLocalState();
    const nextProgress: Record<string, UserQuestionProgress> = {};
    for (const [id, item] of Object.entries(current.questionProgress)) {
      nextProgress[id] = { ...item, inRedFlagVault: false };
    }
    const updated: LocalDriveReadyState = {
      ...current,
      questionProgress: nextProgress,
      redFlagVaultBonusPct: 5,
      xp: current.xp + 120,
      roadCoins: current.roadCoins + 75,
    };
    updated.unlockedBadges = computeDerivedBadges(updated, ["vault-crusher"]);
    writeLocalState(updated);
    return updated;
  },

  saveMockExamResult(result: MockExamResult): LocalDriveReadyState {
    const current = readLocalState();
    const missions = ensureTodayMissions(current.dailyMissions);
    missions.testsCompletedToday += 1;

    const updated: LocalDriveReadyState = {
      ...current,
      mockExams: [result, ...current.mockExams].slice(0, 25),
      xp: current.xp + (result.passed ? 150 : 40),
      roadCoins: current.roadCoins + (result.passed ? 80 : 20),
      dailyMissions: missions,
    };
    updated.unlockedBadges = computeDerivedBadges(
      updated,
      result.passed ? ["mock-pass"] : []
    );
    writeLocalState(updated);
    return updated;
  },

  updateSuddenDeathHighScore(streak: number): LocalDriveReadyState {
    const current = readLocalState();
    const updated: LocalDriveReadyState = {
      ...current,
      suddenDeathHighScore: Math.max(current.suddenDeathHighScore, streak),
    };
    updated.unlockedBadges = computeDerivedBadges(updated);
    writeLocalState(updated);
    return updated;
  },

  saveTimeAttackScore(correctCount: number): LocalDriveReadyState {
    const current = readLocalState();
    const missions = ensureTodayMissions(current.dailyMissions);
    missions.testsCompletedToday += 1;

    const updated: LocalDriveReadyState = {
      ...current,
      timeAttackHighScore: Math.max(current.timeAttackHighScore, correctCount),
      roadCoins: current.roadCoins + correctCount * 4,
      dailyMissions: missions,
    };
    updated.unlockedBadges = computeDerivedBadges(updated);
    writeLocalState(updated);
    return updated;
  },

  recordDailyCommuteCompletion(): {
    state: LocalDriveReadyState;
    awardedFreeze: boolean;
  } {
    const current = readLocalState();
    const today = getTodayDateKey();
    const yesterday = getYesterdayDateKey();

    let nextStreak = current.dailyStreak;
    let nextFreezes = current.streakFreezes;
    let awardedFreeze = false;

    if (current.lastDailyCompletedDate === today) {
      return { state: current, awardedFreeze: false };
    } else if (current.lastDailyCompletedDate === yesterday) {
      nextStreak = current.dailyStreak + 1;
    } else if (
      current.lastDailyCompletedDate !== null &&
      current.streakFreezes > 0
    ) {
      nextFreezes = current.streakFreezes - 1;
      nextStreak = current.dailyStreak + 1;
    } else {
      nextStreak = 1;
    }

    if (nextStreak > 0 && nextStreak % 7 === 0) {
      nextFreezes += 1;
      awardedFreeze = true;
    }

    const updated: LocalDriveReadyState = {
      ...current,
      dailyStreak: nextStreak,
      streakFreezes: nextFreezes,
      lastDailyCompletedDate: today,
      xp: current.xp + 75,
      roadCoins: current.roadCoins + 40,
    };
    updated.unlockedBadges = computeDerivedBadges(updated);
    writeLocalState(updated);
    return { state: updated, awardedFreeze };
  },

  async saveSimRun(run: SimRunRecord): Promise<LocalDriveReadyState> {
    const current = readLocalState();
    const missions = ensureTodayMissions(current.dailyMissions);
    missions.testsCompletedToday += 1;

    const earnedBadges: string[] = [];
    if (run.passed && run.scenarioId.startsWith("hpt-")) {
      earnedBadges.push("hpt-ace");
    }
    if (run.passed && run.scenarioId === "pda-full-mock") {
      earnedBadges.push("road-mock-pass");
    }

    const updated: LocalDriveReadyState = {
      ...current,
      simRuns: [run, ...current.simRuns].slice(0, 40),
      xp: current.xp + (run.passed ? 140 : 35),
      roadCoins: current.roadCoins + (run.passed ? 70 : 15),
      hptBestScore: run.scenarioId.startsWith("hpt-")
        ? Math.max(current.hptBestScore, run.score)
        : current.hptBestScore,
      dailyMissions: missions,
    };
    updated.unlockedBadges = computeDerivedBadges(updated, earnedBadges);
    writeLocalState(updated);

    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          await supabase.from("sim_runs").insert({
            user_id: user.id,
            state_code: run.stateCode,
            scenario_id: run.scenarioId,
            scenario_title: run.scenarioTitle,
            passed: run.passed,
            score: run.score,
            duration_seconds: run.durationSeconds,
            instant_fail_reason: run.instantFailReason ?? null,
            pda_breakdown: run.pdaBreakdown,
            events: run.events,
          });
        }
      } catch {
        // Fallback already persisted locally
      }
    }

    return updated;
  },

  async saveSupervisorSession(
    session: SupervisorSessionRecord
  ): Promise<LocalDriveReadyState> {
    const current = readLocalState();
    const updated: LocalDriveReadyState = {
      ...current,
      supervisorSessions: [session, ...current.supervisorSessions].slice(0, 50),
      totalLoggedMinutes: current.totalLoggedMinutes + session.durationMinutes,
      xp: current.xp + 100,
      roadCoins: current.roadCoins + 50,
    };
    updated.unlockedBadges = computeDerivedBadges(updated);
    writeLocalState(updated);

    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          await supabase.from("supervisor_sessions").insert({
            user_id: user.id,
            state_code: session.stateCode,
            quest_id: session.questId,
            quest_title: session.questTitle,
            duration_minutes: session.durationMinutes,
            simulated_passed: session.simulatedPassed,
            faults: session.faults,
            positives: session.positives,
            ai_debrief: session.aiDebriefBullets,
            notes: session.notes ?? null,
          });
        }
      } catch {
        // Fallback already persisted locally
      }
    }

    return updated;
  },

  resetAllProgress(): LocalDriveReadyState {
    const current = readLocalState();
    const fresh: LocalDriveReadyState = {
      ...DEFAULT_LOCAL_STATE,
      selectedState: current.selectedState,
      dailyMissions: freshDailyMissions(),
    };
    writeLocalState(fresh);
    return fresh;
  },

  // =========================================================================
  // DRIVING TRAINER: STUDENT MANAGEMENT, BEHAVIOUR LOGS & TASK ALLOCATION
  // =========================================================================
  setActiveStudent(studentId: string): LocalDriveReadyState {
    const current = readLocalState();
    const target = current.students.find((s) => s.id === studentId);
    const updated: LocalDriveReadyState = {
      ...current,
      activeStudentId: studentId,
      selectedState: target ? target.stateCode : current.selectedState,
    };
    writeLocalState(updated);
    return updated;
  },

  addStudent(
    input: Omit<TrainerStudent, "id" | "createdAt">
  ): LocalDriveReadyState {
    const current = readLocalState();
    const newStudent: TrainerStudent = {
      ...input,
      id: `stu-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const updated: LocalDriveReadyState = {
      ...current,
      students: [newStudent, ...current.students],
      activeStudentId: newStudent.id,
      selectedState: newStudent.stateCode,
    };
    writeLocalState(updated);
    return updated;
  },

  removeStudent(studentId: string): LocalDriveReadyState {
    const current = readLocalState();
    const remaining = current.students.filter((s) => s.id !== studentId);
    const nextActive =
      current.activeStudentId === studentId
        ? remaining[0]?.id ?? ""
        : current.activeStudentId;
    const updated: LocalDriveReadyState = {
      ...current,
      students: remaining,
      activeStudentId: nextActive,
      behaviourRecords: current.behaviourRecords.filter(
        (b) => b.studentId !== studentId
      ),
      allocatedTasks: current.allocatedTasks.filter(
        (t) => t.studentId !== studentId
      ),
      lessonBookings: current.lessonBookings.filter(
        (b) => b.studentId !== studentId
      ),
      trainingRecords: current.trainingRecords.filter(
        (r) => r.studentId !== studentId
      ),
    };
    writeLocalState(updated);
    return updated;
  },

  addBehaviourRecord(
    input: Omit<BehaviourRecord, "id" | "createdAt">
  ): LocalDriveReadyState {
    const current = readLocalState();
    const record: BehaviourRecord = {
      ...input,
      id: `beh-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const nextStudents = current.students.map((s) =>
      s.id === input.studentId
        ? { ...s, loggedMinutes: s.loggedMinutes + input.durationMinutes }
        : s
    );
    const updated: LocalDriveReadyState = {
      ...current,
      students: nextStudents,
      behaviourRecords: [record, ...current.behaviourRecords],
      totalLoggedMinutes:
        input.studentId === current.activeStudentId
          ? current.totalLoggedMinutes + input.durationMinutes
          : current.totalLoggedMinutes,
    };
    writeLocalState(updated);
    return updated;
  },

  allocateTask(
    input: Omit<AllocatedTask, "id" | "status" | "createdAt">
  ): LocalDriveReadyState {
    const current = readLocalState();
    const task: AllocatedTask = {
      ...input,
      id: `task-${Date.now()}`,
      status: "assigned",
      createdAt: new Date().toISOString(),
    };
    const isSimTask =
      input.taskType === "road-mock-sim" || input.taskType === "hpt-sim";
    const nextStudents = isSimTask
      ? current.students.map((s) =>
          s.id === input.studentId ? { ...s, simAllocatedByTrainer: true } : s
        )
      : current.students;
    const updated: LocalDriveReadyState = {
      ...current,
      students: nextStudents,
      allocatedTasks: [task, ...current.allocatedTasks],
    };
    writeLocalState(updated);
    return updated;
  },

  toggleStudentSimAllocation(studentId: string): LocalDriveReadyState {
    const current = readLocalState();
    const updated: LocalDriveReadyState = {
      ...current,
      students: current.students.map((s) =>
        s.id === studentId
          ? { ...s, simAllocatedByTrainer: !s.simAllocatedByTrainer }
          : s
      ),
    };
    writeLocalState(updated);
    return updated;
  },

  updateTaskStatus(
    taskId: string,
    status: AllocatedTask["status"]
  ): LocalDriveReadyState {
    const current = readLocalState();
    let xpGain = 0;
    let coinGain = 0;

    const nextTasks = current.allocatedTasks.map((t) => {
      if (t.id !== taskId) return t;
      if (t.status !== "completed" && status === "completed") {
        xpGain = t.xpReward;
        coinGain = t.coinReward;
      }
      return {
        ...t,
        status,
        completedAt:
          status === "completed" ? new Date().toISOString() : undefined,
      };
    });

    const updated: LocalDriveReadyState = {
      ...current,
      allocatedTasks: nextTasks,
      xp: current.xp + xpGain,
      roadCoins: current.roadCoins + coinGain,
    };
    updated.unlockedBadges = computeDerivedBadges(updated);
    writeLocalState(updated);
    return updated;
  },

  deleteAllocatedTask(taskId: string): LocalDriveReadyState {
    const current = readLocalState();
    const updated: LocalDriveReadyState = {
      ...current,
      allocatedTasks: current.allocatedTasks.filter((t) => t.id !== taskId),
    };
    writeLocalState(updated);
    return updated;
  },

  // =========================================================================
  // LESSON BOOKINGS & OFFICIAL TRAINING RECORDS (LOGBOOK SIGN-OFF)
  // =========================================================================
  addBooking(
    input: Omit<LessonBooking, "id" | "status" | "createdAt">
  ): LocalDriveReadyState {
    const current = readLocalState();
    const booking: LessonBooking = {
      ...input,
      lessonMode: input.lessonMode ?? "in-person",
      id: `bk-${Date.now()}`,
      status: "Scheduled",
      createdAt: new Date().toISOString(),
    };
    const updated: LocalDriveReadyState = {
      ...current,
      lessonBookings: [booking, ...current.lessonBookings].sort((a, b) =>
        `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)
      ),
    };
    writeLocalState(updated);
    return updated;
  },

  requestLessonBooking(input: {
    studentId: string;
    lessonMode: "in-person" | "ai-guided";
    date: string;
    startTime: string;
    durationMinutes: number;
    pickupLocation: string;
    lessonFocus: string;
    notes: string;
  }): LocalDriveReadyState {
    const current = readLocalState();
    const feeAud =
      input.lessonMode === "ai-guided"
        ? 0
        : input.durationMinutes >= 90
        ? 115
        : 80;
    const booking: LessonBooking = {
      id: `req-${Date.now()}`,
      studentId: input.studentId,
      date: input.date,
      startTime: input.startTime,
      durationMinutes: input.durationMinutes,
      pickupLocation:
        input.lessonMode === "ai-guided"
          ? "Online · AI Guided Coaching"
          : input.pickupLocation.trim() || "Local Pickup / Licensing Centre",
      lessonFocus: input.lessonFocus.trim() || "General Driving Lesson",
      lessonMode: input.lessonMode,
      requestedByStudent: true,
      feeAud,
      paymentStatus: input.lessonMode === "ai-guided" ? "Paid" : "Unpaid",
      status: "Requested",
      notes: input.notes.trim(),
      createdAt: new Date().toISOString(),
    };
    const updated: LocalDriveReadyState = {
      ...current,
      lessonBookings: [booking, ...current.lessonBookings],
    };
    writeLocalState(updated);
    return updated;
  },

  updateBookingStatus(
    bookingId: string,
    status: LessonBooking["status"]
  ): LocalDriveReadyState {
    const current = readLocalState();
    const updated: LocalDriveReadyState = {
      ...current,
      lessonBookings: current.lessonBookings.map((b) =>
        b.id === bookingId ? { ...b, status } : b
      ),
    };
    writeLocalState(updated);
    return updated;
  },

  toggleBookingPayment(bookingId: string): LocalDriveReadyState {
    const current = readLocalState();
    const updated: LocalDriveReadyState = {
      ...current,
      lessonBookings: current.lessonBookings.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              paymentStatus: b.paymentStatus === "Paid" ? "Unpaid" : "Paid",
            }
          : b
      ),
    };
    writeLocalState(updated);
    return updated;
  },

  deleteBooking(bookingId: string): LocalDriveReadyState {
    const current = readLocalState();
    const updated: LocalDriveReadyState = {
      ...current,
      lessonBookings: current.lessonBookings.filter((b) => b.id !== bookingId),
    };
    writeLocalState(updated);
    return updated;
  },

  addTrainingRecord(
    input: Omit<TrainingRecord, "id" | "createdAt">
  ): LocalDriveReadyState {
    const current = readLocalState();
    const record: TrainingRecord = {
      ...input,
      id: `tr-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const nextStudents = current.students.map((s) =>
      s.id === input.studentId
        ? { ...s, loggedMinutes: s.loggedMinutes + input.durationMinutes }
        : s
    );
    const updated: LocalDriveReadyState = {
      ...current,
      students: nextStudents,
      trainingRecords: [record, ...current.trainingRecords],
      totalLoggedMinutes:
        input.studentId === current.activeStudentId
          ? current.totalLoggedMinutes + input.durationMinutes
          : current.totalLoggedMinutes,
    };
    writeLocalState(updated);
    return updated;
  },

  toggleTrainingRecordSignOff(recordId: string): LocalDriveReadyState {
    const current = readLocalState();
    const updated: LocalDriveReadyState = {
      ...current,
      trainingRecords: current.trainingRecords.map((r) =>
        r.id === recordId
          ? { ...r, instructorSigned: !r.instructorSigned }
          : r
      ),
    };
    writeLocalState(updated);
    return updated;
  },

  deleteTrainingRecord(recordId: string): LocalDriveReadyState {
    const current = readLocalState();
    const target = current.trainingRecords.find((r) => r.id === recordId);
    const nextStudents = target
      ? current.students.map((s) =>
          s.id === target.studentId
            ? {
                ...s,
                loggedMinutes: Math.max(
                  0,
                  s.loggedMinutes - target.durationMinutes
                ),
              }
            : s
        )
      : current.students;
    const updated: LocalDriveReadyState = {
      ...current,
      students: nextStudents,
      trainingRecords: current.trainingRecords.filter((r) => r.id !== recordId),
    };
    writeLocalState(updated);
    return updated;
  },

  // =========================================================================
  // ROLE-BASED AUTHENTICATION (STUDENT vs TRAINER) & AI STUDY PLAN
  // =========================================================================
  loginAsStudent(input: {
    name: string;
    email: string;
    stateCode: SpecificAUState;
    knowledgeLevel: KnowledgeLevel;
    existingStudentId?: string;
  }): LocalDriveReadyState {
    const current = readLocalState();
    let students = [...current.students];
    let linkedStudentId = input.existingStudentId;

    if (!linkedStudentId) {
      const existingByName = students.find(
        (s) => s.name.toLowerCase() === input.name.trim().toLowerCase()
      );
      if (existingByName) {
        linkedStudentId = existingByName.id;
      } else {
        const newStudent: TrainerStudent = {
          id: `stu-${Date.now()}`,
          name: input.name.trim() || "New Learner",
          stateCode: input.stateCode,
          transmission: "Automatic",
          licenceStage:
            input.knowledgeLevel === "ready-for-test"
              ? "Pre-PDA Ready"
              : "Learner (L)",
          targetTestDate: "",
          loggedMinutes: 0,
          notes:
            input.knowledgeLevel === "zero"
              ? "Started from Zero Knowledge — following AI Study Plan."
              : "Active student learner profile.",
          createdAt: new Date().toISOString(),
        };
        students = [newStudent, ...students];
        linkedStudentId = newStudent.id;
      }
    }

    const authUser: AuthUser = {
      role: "student",
      name: input.name.trim() || "Student Learner",
      email: input.email.trim() || "student@driveready.au",
      studentId: linkedStudentId,
      knowledgeLevel: input.knowledgeLevel,
      loggedInAt: new Date().toISOString(),
    };

    const updated: LocalDriveReadyState = {
      ...current,
      authUser,
      selectedState: input.stateCode,
      activeStudentId: linkedStudentId,
      students,
    };
    writeLocalState(updated);
    return updated;
  },

  loginAsTrainer(input: {
    name: string;
    email: string;
    instructorLicenceNo: string;
  }): LocalDriveReadyState {
    const current = readLocalState();
    const authUser: AuthUser = {
      role: "trainer",
      name: input.name.trim() || "Driving Instructor",
      email: input.email.trim() || "trainer@driveready.au",
      instructorLicenceNo: input.instructorLicenceNo.trim() || "AU-DI-10001",
      loggedInAt: new Date().toISOString(),
    };
    const updated: LocalDriveReadyState = {
      ...current,
      authUser,
    };
    writeLocalState(updated);
    return updated;
  },

  logout(): LocalDriveReadyState {
    const current = readLocalState();
    if (current.authUser?.provider === "demo" && typeof window !== "undefined") {
      const saved = window.localStorage.getItem(SAMPLE_BACKUP_KEY);
      window.localStorage.removeItem(SAMPLE_BACKUP_KEY);
      if (saved) {
        const restored = JSON.parse(saved) as LocalDriveReadyState;
        restored.authUser = null;
        writeLocalState(restored);
        return restored;
      }
    }
    const updated: LocalDriveReadyState = {
      ...current,
      authUser: null,
    };
    writeLocalState(updated);
    return updated;
  },

  clearAccountData(): void {
    if (typeof window === "undefined") return;
    if (readLocalState().authUser?.provider === "demo") {
      const saved = window.localStorage.getItem(SAMPLE_BACKUP_KEY);
      window.localStorage.removeItem(SAMPLE_BACKUP_KEY);
      if (saved) {
        const restored = JSON.parse(saved) as LocalDriveReadyState;
        restored.authUser = null;
        writeLocalState(restored);
        return;
      }
    }
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(SAMPLE_BACKUP_KEY);
    window.sessionStorage.clear();
    window.dispatchEvent(new Event("driveready-state-change"));
  },

  openSampleAccount(role: UserRole): void {
    if (typeof window === "undefined") return;
    const existing = readLocalState();
    if (existing.authUser?.provider !== "demo") {
      window.localStorage.setItem(SAMPLE_BACKUP_KEY, JSON.stringify({ ...existing, authUser: null }));
    }
    // A separate, clearly labelled sample workspace contains no cloud identity.
    const sample = JSON.parse(JSON.stringify(DEFAULT_LOCAL_STATE)) as LocalDriveReadyState;
    const account = SEED_ACCOUNTS.find((item) => item.role === role)!;
    sample.authUser = {
      role, name: `${role === "trainer" ? "Trainer" : "Learner"} sample`,
      email: account.email, provider: "demo", studentId: account.studentId,
      loggedInAt: new Date().toISOString(),
    };
    writeLocalState(sample);
  },

  saveStudyPlan(plan: AiStudyPlan): LocalDriveReadyState {
    const current = readLocalState();
    const updated: LocalDriveReadyState = {
      ...current,
      studyPlan: plan,
    };
    writeLocalState(updated);
    return updated;
  },

  toggleStudyPlanStep(stepId: string): LocalDriveReadyState {
    const current = readLocalState();
    if (!current.studyPlan) return current;
    let xpGain = 0;
    let coinGain = 0;

    const nextSteps = current.studyPlan.steps.map((step) => {
      if (step.id !== stepId) return step;
      const nowDone = !step.completed;
      if (nowDone) {
        xpGain = 35;
        coinGain = 20;
      }
      return { ...step, completed: nowDone };
    });

    const updated: LocalDriveReadyState = {
      ...current,
      studyPlan: {
        ...current.studyPlan,
        steps: nextSteps,
      },
      xp: current.xp + xpGain,
      roadCoins: current.roadCoins + coinGain,
    };
    updated.unlockedBadges = computeDerivedBadges(updated);
    writeLocalState(updated);
    return updated;
  },

  clearStudyPlan(): LocalDriveReadyState {
    const current = readLocalState();
    const updated: LocalDriveReadyState = {
      ...current,
      studyPlan: null,
    };
    writeLocalState(updated);
    return updated;
  },

  acceptTrainerLink(input?: {
    trainerName?: string;
    trainerEmail?: string;
    instructorLicenceNo?: string;
    inviteCode?: string;
  }): LocalDriveReadyState {
    const current = readLocalState();
    const base = current.trainerLink ?? DEFAULT_LOCAL_STATE.trainerLink!;
    const cleanCode =
      input?.inviteCode?.trim().toUpperCase() || base.inviteCode;
    const updated: LocalDriveReadyState = {
      ...current,
      trainerLink: {
        trainerName: input?.trainerName?.trim() || base.trainerName,
        trainerEmail: input?.trainerEmail?.trim() || base.trainerEmail,
        instructorLicenceNo:
          input?.instructorLicenceNo?.trim() || base.instructorLicenceNo,
        inviteCode: cleanCode,
        status: "accepted",
        invitedAt: base.invitedAt,
        acceptedAt: new Date().toISOString(),
      },
    };
    writeLocalState(updated);
    return updated;
  },

  disconnectTrainerLink(): LocalDriveReadyState {
    const current = readLocalState();
    const updated: LocalDriveReadyState = {
      ...current,
      trainerLink: null,
    };
    writeLocalState(updated);
    return updated;
  },

  signUpAccount(input: {
    role: UserRole;
    name: string;
    email: string;
    password: string;
    stateCode?: SpecificAUState;
    knowledgeLevel?: KnowledgeLevel;
    instructorLicenceNo?: string;
  }): { ok: boolean; error?: string; state: LocalDriveReadyState } {
    const current = readLocalState();
    const cleanEmail = input.email.trim().toLowerCase();
    const cleanName = input.name.trim();
    if (!cleanName || !cleanEmail || input.password.trim().length < 4) {
      return {
        ok: false,
        error: "Please enter your name, email, and a 4+ character password.",
        state: current,
      };
    }

    const exists = current.registeredAccounts.some(
      (a) => a.email.toLowerCase() === cleanEmail && a.role === input.role
    );
    if (exists) {
      return {
        ok: false,
        error: `A ${input.role} account with this email already exists. Switch to Log In.`,
        state: current,
      };
    }

    let students = [...current.students];
    let linkedStudentId: string | undefined;

    if (input.role === "student") {
      const stateCode = input.stateCode ?? current.selectedState;
      const newStudent: TrainerStudent = {
        id: `stu-${Date.now()}`,
        name: cleanName,
        stateCode,
        transmission: "Automatic",
        licenceStage:
          input.knowledgeLevel === "ready-for-test"
            ? "Pre-PDA Ready"
            : "Learner (L)",
        targetTestDate: "",
        loggedMinutes: 0,
        simAllocatedByTrainer: false,
        notes:
          input.knowledgeLevel === "zero"
            ? "Signed up at Zero Knowledge — starting AI Study Plan."
            : "Signed up via Student Portal.",
        createdAt: new Date().toISOString(),
      };
      students = [newStudent, ...students];
      linkedStudentId = newStudent.id;
    }

    const newAccount: RegisteredAccount = {
      id: `acc-${Date.now()}`,
      role: input.role,
      name: cleanName,
      email: cleanEmail,
      password: input.password.trim(),
      stateCode: input.stateCode ?? current.selectedState,
      knowledgeLevel: input.knowledgeLevel ?? "zero",
      studentId: linkedStudentId,
      instructorLicenceNo:
        input.role === "trainer"
          ? input.instructorLicenceNo?.trim() || "AU-DI-10001"
          : undefined,
      createdAt: new Date().toISOString(),
    };

    const authUser: AuthUser = {
      role: input.role,
      name: cleanName,
      email: cleanEmail,
      studentId: linkedStudentId,
      instructorLicenceNo: newAccount.instructorLicenceNo,
      knowledgeLevel: newAccount.knowledgeLevel,
      loggedInAt: new Date().toISOString(),
    };

    const updated: LocalDriveReadyState = {
      ...current,
      authUser,
      registeredAccounts: [newAccount, ...current.registeredAccounts],
      students,
      activeStudentId: linkedStudentId ?? current.activeStudentId,
      selectedState:
        input.role === "student" && input.stateCode
          ? input.stateCode
          : current.selectedState,
      simTrialRemainingSec:
        input.role === "student"
          ? SIM_FREE_TRIAL_SECONDS
          : current.simTrialRemainingSec,
    };
    writeLocalState(updated);
    return { ok: true, state: updated };
  },

  loginWithCredentials(
    role: UserRole,
    email: string,
    password: string
  ): { ok: boolean; error?: string; state: LocalDriveReadyState } {
    const current = readLocalState();
    const cleanEmail = email.trim().toLowerCase();
    const found = current.registeredAccounts.find(
      (a) =>
        a.role === role &&
        a.email.toLowerCase() === cleanEmail &&
        a.password === password.trim()
    );

    if (!found) {
      return {
        ok: false,
        error: `Invalid ${role} email or password. Please check your credentials or sign up.`,
        state: current,
      };
    }

    const authUser: AuthUser = {
      role: found.role,
      name: found.name,
      email: found.email,
      studentId: found.studentId,
      instructorLicenceNo: found.instructorLicenceNo,
      knowledgeLevel: found.knowledgeLevel,
      loggedInAt: new Date().toISOString(),
    };

    const isTestUnrestricted = found.email.toLowerCase() === "test@driveready.au";
    const updated: LocalDriveReadyState = {
      ...current,
      authUser,
      activeStudentId: found.studentId ?? current.activeStudentId,
      selectedState: found.stateCode ?? current.selectedState,
      ...(isTestUnrestricted
        ? {
            simSubscriptionActive: true,
            simSubscriptionPlan: "QA Unrestricted Testing Account",
            trainerSubscriptionActive: true,
            trainerSubscriptionPlan: "QA Unrestricted Testing Account",
            simTrialRemainingSec: 999999,
            trainerTrialRemainingSec: 999999,
            globalTrialRemainingSec: 999999,
            globalTrialCooldownUntil: null,
          }
        : {}),
    };
    writeLocalState(updated);
    return { ok: true, state: updated };
  },

  consumeSimTrialSeconds(seconds = 1): LocalDriveReadyState {
    const current = readLocalState();
    if (current.authUser?.email?.toLowerCase() === "test@driveready.au") {
      return current;
    }
    const nextSec = Math.max(0, current.simTrialRemainingSec - seconds);
    if (nextSec === current.simTrialRemainingSec) return current;
    const updated: LocalDriveReadyState = {
      ...current,
      simTrialRemainingSec: nextSec,
    };
    writeLocalState(updated);
    return updated;
  },

  activateSimSubscription(_planName: string): LocalDriveReadyState {
    // Subscriptions are blocked in Trial-Only mode
    return readLocalState();
  },

  consumeTrainerTrialSeconds(seconds = 1): LocalDriveReadyState {
    const current = readLocalState();
    if (current.authUser?.email?.toLowerCase() === "test@driveready.au") {
      return current;
    }
    const nextSec = Math.max(0, current.trainerTrialRemainingSec - seconds);
    if (nextSec === current.trainerTrialRemainingSec) return current;
    const updated: LocalDriveReadyState = {
      ...current,
      trainerTrialRemainingSec: nextSec,
    };
    writeLocalState(updated);
    return updated;
  },

  activateTrainerSubscription(_planName: string): LocalDriveReadyState {
    // Subscriptions are blocked in Trial-Only mode
    return readLocalState();
  },

  getGlobalTrialStatus(): GlobalTrialStatus {
    const current = readLocalState();
    if (current.authUser?.email?.toLowerCase() === "test@driveready.au") {
      return {
        isCooldown: false,
        remainingSec: 999999,
        cooldownRemainingSec: 0,
        cooldownUntil: null,
      };
    }
    const now = Date.now();
    if (current.globalTrialCooldownUntil) {
      const unlockAt = new Date(current.globalTrialCooldownUntil).getTime();
      if (unlockAt > now) {
        return {
          isCooldown: true,
          remainingSec: 0,
          cooldownRemainingSec: Math.ceil((unlockAt - now) / 1000),
          cooldownUntil: current.globalTrialCooldownUntil,
        };
      }
      // 60-minute cooldown finished -> automatically grant fresh 5-min trial!
      const refreshed: LocalDriveReadyState = {
        ...current,
        globalTrialRemainingSec: SIM_FREE_TRIAL_SECONDS,
        globalTrialCooldownUntil: null,
        simTrialRemainingSec: SIM_FREE_TRIAL_SECONDS,
        trainerTrialRemainingSec: SIM_FREE_TRIAL_SECONDS,
      };
      writeLocalState(refreshed);
      return {
        isCooldown: false,
        remainingSec: SIM_FREE_TRIAL_SECONDS,
        cooldownRemainingSec: 0,
        cooldownUntil: null,
      };
    }

    if (current.globalTrialRemainingSec <= 0) {
      const untilIso = new Date(now + TRIAL_COOLDOWN_MS).toISOString();
      const locked: LocalDriveReadyState = {
        ...current,
        globalTrialRemainingSec: 0,
        globalTrialCooldownUntil: untilIso,
      };
      writeLocalState(locked);
      return {
        isCooldown: true,
        remainingSec: 0,
        cooldownRemainingSec: Math.ceil(TRIAL_COOLDOWN_MS / 1000),
        cooldownUntil: untilIso,
      };
    }

    return {
      isCooldown: false,
      remainingSec: current.globalTrialRemainingSec,
      cooldownRemainingSec: 0,
      cooldownUntil: null,
    };
  },

  tickGlobalTrial(): GlobalTrialStatus {
    const current = readLocalState();
    if (current.authUser?.email?.toLowerCase() === "test@driveready.au") {
      return {
        isCooldown: false,
        remainingSec: 999999,
        cooldownRemainingSec: 0,
        cooldownUntil: null,
      };
    }
    const now = Date.now();

    if (current.globalTrialCooldownUntil) {
      const unlockAt = new Date(current.globalTrialCooldownUntil).getTime();
      if (unlockAt > now) {
        return {
          isCooldown: true,
          remainingSec: 0,
          cooldownRemainingSec: Math.ceil((unlockAt - now) / 1000),
          cooldownUntil: current.globalTrialCooldownUntil,
        };
      }
      const refreshed: LocalDriveReadyState = {
        ...current,
        globalTrialRemainingSec: SIM_FREE_TRIAL_SECONDS,
        globalTrialCooldownUntil: null,
        simTrialRemainingSec: SIM_FREE_TRIAL_SECONDS,
        trainerTrialRemainingSec: SIM_FREE_TRIAL_SECONDS,
      };
      writeLocalState(refreshed);
      return {
        isCooldown: false,
        remainingSec: SIM_FREE_TRIAL_SECONDS,
        cooldownRemainingSec: 0,
        cooldownUntil: null,
      };
    }

    const nextSec = Math.max(0, current.globalTrialRemainingSec - 1);
    if (nextSec <= 0) {
      const untilIso = new Date(now + TRIAL_COOLDOWN_MS).toISOString();
      const locked: LocalDriveReadyState = {
        ...current,
        globalTrialRemainingSec: 0,
        globalTrialCooldownUntil: untilIso,
        simTrialRemainingSec: 0,
        trainerTrialRemainingSec: 0,
      };
      writeLocalState(locked);
      return {
        isCooldown: true,
        remainingSec: 0,
        cooldownRemainingSec: Math.ceil(TRIAL_COOLDOWN_MS / 1000),
        cooldownUntil: untilIso,
      };
    }

    const updated: LocalDriveReadyState = {
      ...current,
      globalTrialRemainingSec: nextSec,
      simTrialRemainingSec: nextSec,
      trainerTrialRemainingSec: nextSec,
    };
    writeLocalState(updated);
    return {
      isCooldown: false,
      remainingSec: nextSec,
      cooldownRemainingSec: 0,
      cooldownUntil: null,
    };
  },

  addToSubscriptionCart(item: SubscriptionCartItem): LocalDriveReadyState {
    const current = readLocalState();
    const exists = current.subscriptionCart.some((c) => c.planId === item.planId);
    const nextCart = exists
      ? current.subscriptionCart
      : [...current.subscriptionCart, item];
    const updated: LocalDriveReadyState = {
      ...current,
      subscriptionCart: nextCart,
    };
    writeLocalState(updated);
    return updated;
  },

  removeFromSubscriptionCart(planId: string): LocalDriveReadyState {
    const current = readLocalState();
    const updated: LocalDriveReadyState = {
      ...current,
      subscriptionCart: current.subscriptionCart.filter(
        (c) => c.planId !== planId
      ),
    };
    writeLocalState(updated);
    return updated;
  },

  submitSubscriptionOrder(input: {
    customerName: string;
    customerEmail: string;
    paymentMethod: SubscriptionOrder["paymentMethod"];
    notes?: string;
  }): { ok: boolean; order?: SubscriptionOrder; error?: string; state: LocalDriveReadyState } {
    const current = readLocalState();
    if (current.subscriptionCart.length === 0) {
      return { ok: false, error: "Your cart is empty.", state: current };
    }
    const totalAud = current.subscriptionCart.reduce(
      (sum, item) => sum + item.priceAud,
      0
    );
    const order: SubscriptionOrder = {
      id: `ORD-AU-${Math.floor(100000 + Math.random() * 900000)}`,
      items: [...current.subscriptionCart],
      totalAud: Number(totalAud.toFixed(2)),
      customerName: input.customerName.trim() || "DriveReady Customer",
      customerEmail: input.customerEmail.trim(),
      paymentMethod: input.paymentMethod,
      notes: input.notes?.trim() ?? "",
      status: "pending_confirmation",
      createdAt: new Date().toISOString(),
    };
    // NOTE: Does NOT unlock full features until admin order confirmation (or valid redeem code)!
    const updated: LocalDriveReadyState = {
      ...current,
      subscriptionCart: [],
      subscriptionOrders: [order, ...current.subscriptionOrders],
    };
    writeLocalState(updated);
    return { ok: true, order, state: updated };
  },

  activateConfirmedApplePaySubscription(input: {
    subscription: ActiveSubscription;
    customerName?: string;
    notes?: string;
  }): LocalDriveReadyState {
    const current = readLocalState();
    const cartItems =
      current.subscriptionCart.length > 0
        ? [...current.subscriptionCart]
        : [
            {
              planId: input.subscription.planId,
              role: input.subscription.role,
              name: input.subscription.planName,
              priceAud: input.subscription.priceAud,
              billingCycle: input.subscription.billingLabel,
            },
          ];

    const confirmedOrder: SubscriptionOrder = {
      id: input.subscription.sessionId,
      items: cartItems,
      totalAud: input.subscription.priceAud,
      customerName:
        input.customerName?.trim() ||
        current.authUser?.name ||
        "DriveReady Customer",
      customerEmail:
        input.subscription.customerEmail || current.authUser?.email || "",
      paymentMethod:
        input.subscription.channel === "apple_app_store_iap"
          ? "Apple App Store Subscription"
          : "Apple Pay",
      notes: input.notes?.trim() ?? "",
      status: "confirmed",
      transactionId: input.subscription.transactionId,
      createdAt: input.subscription.currentPeriodStart,
    };

    const nextAuthUser =
      current.authUser && input.subscription.role === "trainer"
        ? {
            ...current.authUser,
            role: "trainer" as UserRole,
            instructorLicenceNo:
              current.authUser.instructorLicenceNo || "AU-DI-PRO",
          }
        : current.authUser;

    const updated: LocalDriveReadyState = {
      ...current,
      authUser: nextAuthUser,
      activeSubscription: input.subscription,
      simSubscriptionActive: true,
      simSubscriptionPlan: input.subscription.planName,
      trainerSubscriptionActive: input.subscription.role === "trainer",
      trainerSubscriptionPlan:
        input.subscription.role === "trainer"
          ? input.subscription.planName
          : current.trainerSubscriptionPlan,
      subscriptionCart: [],
      subscriptionOrders: [confirmedOrder, ...current.subscriptionOrders],
      globalTrialCooldownUntil: null,
      globalTrialRemainingSec: SIM_FREE_TRIAL_SECONDS,
    };
    writeLocalState(updated);
    return updated;
  },

  updateActiveSubscription(subscription: ActiveSubscription): LocalDriveReadyState {
    const current = readLocalState();
    const nextAuthUser =
      current.authUser && subscription.role === "trainer"
        ? {
            ...current.authUser,
            role: "trainer" as UserRole,
            instructorLicenceNo:
              current.authUser.instructorLicenceNo || "AU-DI-PRO",
          }
        : current.authUser;

    const updated: LocalDriveReadyState = {
      ...current,
      authUser: nextAuthUser,
      activeSubscription: subscription,
      simSubscriptionActive: isSubscriptionEntitled(subscription),
      simSubscriptionPlan: subscription.planName,
      trainerSubscriptionActive:
        isSubscriptionEntitled(subscription) && subscription.role === "trainer",
    };
    writeLocalState(updated);
    return updated;
  },

  redeemAccessCode(rawCode: string): {
    ok: boolean;
    error?: string;
    redeemed?: RedeemedAccessInfo;
    state: LocalDriveReadyState;
  } {
    const current = readLocalState();
    const code = rawCode.trim().toUpperCase();
    const entry = VALID_REDEEM_CODES[code];
    if (!entry) {
      return {
        ok: false,
        error: "Invalid redeem code. Please check the code and try again.",
        state: current,
      };
    }
    if (current.redeemedCodesUsed.includes(code)) {
      return {
        ok: false,
        error: "This redeem code has already been used.",
        state: current,
      };
    }

    const redeemed: RedeemedAccessInfo = {
      code,
      tier: entry.tier,
      label: entry.label,
      redeemedAt: new Date().toISOString(),
    };
    // If a signed-in user redeems a Trainer code, promote their account role to trainer
    const nextAuthUser =
      current.authUser && entry.tier === "trainer"
        ? {
            ...current.authUser,
            role: "trainer" as UserRole,
            instructorLicenceNo:
              current.authUser.instructorLicenceNo || "AU-DI-PRO",
          }
        : current.authUser;

    const updated: LocalDriveReadyState = {
      ...current,
      authUser: nextAuthUser,
      redeemedAccess: redeemed,
      redeemedCodesUsed: [...current.redeemedCodesUsed, code],
      globalTrialCooldownUntil: null,
      globalTrialRemainingSec: SIM_FREE_TRIAL_SECONDS,
    };
    writeLocalState(updated);
    return { ok: true, redeemed, state: updated };
  },

  loginOrSignUpWithGoogle(input: {
    provider?: "google" | "apple";
    appleUserId?: string;
    role?: UserRole;
    name: string;
    email: string;
    identityRoles?: string[];
    stateCode?: SpecificAUState;
    knowledgeLevel?: KnowledgeLevel;
    instructorLicenceNo?: string;
  }): LocalDriveReadyState {
    const current = readLocalState();
    const cleanEmail = input.email.trim().toLowerCase();
    const resolvedRole: UserRole =
      input.role ??
      resolveRoleForEmail(
        cleanEmail,
        current.registeredAccounts,
        input.identityRoles
      );
    const cleanName =
      input.name.trim() || cleanEmail.split("@")[0] || "Google User";
    const existingAcc = current.registeredAccounts.find(
      (a) => a.email.toLowerCase() === cleanEmail
    );

    let students = [...current.students];
    let registeredAccounts = [...current.registeredAccounts];
    let linkedStudentId = existingAcc?.studentId;

    if (resolvedRole === "student" && !linkedStudentId) {
      const newStudent: TrainerStudent = {
        id: `stu-${Date.now()}`,
        name: cleanName,
        stateCode: input.stateCode ?? current.selectedState,
        transmission: "Automatic",
        licenceStage:
          input.knowledgeLevel === "ready-for-test"
            ? "Pre-PDA Ready"
            : "Learner (L)",
        targetTestDate: "",
        loggedMinutes: 0,
        simAllocatedByTrainer: false,
        notes: "Signed up with Google Account.",
        createdAt: new Date().toISOString(),
      };
      students = [newStudent, ...students];
      linkedStudentId = newStudent.id;
    }

    if (!existingAcc) {
      registeredAccounts = [
        {
          id: `acc-g-${Date.now()}`,
          role: resolvedRole,
          name: cleanName,
          email: cleanEmail,
          password: `google-oauth-${Date.now()}`,
          stateCode: input.stateCode ?? current.selectedState,
          knowledgeLevel: input.knowledgeLevel ?? "zero",
          studentId: linkedStudentId,
          instructorLicenceNo:
            resolvedRole === "trainer"
              ? input.instructorLicenceNo?.trim() || "WA-DI-48291"
              : undefined,
          createdAt: new Date().toISOString(),
        },
        ...registeredAccounts,
      ];
    }

    const authUser: AuthUser = {
      role: resolvedRole,
      name: existingAcc?.name ?? cleanName,
      email: cleanEmail,
      provider: input.provider ?? "google",
      appleUserId: input.appleUserId,
      studentId: linkedStudentId,
      instructorLicenceNo:
        existingAcc?.instructorLicenceNo ??
        (resolvedRole === "trainer"
          ? input.instructorLicenceNo?.trim() || "WA-DI-48291"
          : undefined),
      knowledgeLevel: existingAcc?.knowledgeLevel ?? input.knowledgeLevel ?? "zero",
      loggedInAt: new Date().toISOString(),
    };

    const updated: LocalDriveReadyState = {
      ...current,
      authUser,
      registeredAccounts,
      students,
      activeStudentId: linkedStudentId ?? current.activeStudentId,
      selectedState:
        resolvedRole === "student"
          ? input.stateCode ?? existingAcc?.stateCode ?? current.selectedState
          : current.selectedState,
    };
    writeLocalState(updated);
    return updated;
  },
};
