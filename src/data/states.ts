export type AUState =
  | "ALL"
  | "WA"
  | "NSW"
  | "VIC"
  | "QLD"
  | "SA"
  | "TAS"
  | "ACT"
  | "NT";

export type SpecificAUState = Exclude<AUState, "ALL">;

export type QuestionCategory =
  | "Intersections & Give Way"
  | "Roundabouts & Lanes"
  | "Speed Limits & School Zones"
  | "Traffic Signs & Markings"
  | "Traffic Lights & Crossings"
  | "Alcohol, Drugs & Fatigue"
  | "Licensing & Penalties"
  | "Pedestrians & Cyclists"
  | "Defensive Driving"
  | "Parking & Safety";

export const ALL_CATEGORIES: QuestionCategory[] = [
  "Intersections & Give Way",
  "Roundabouts & Lanes",
  "Speed Limits & School Zones",
  "Traffic Signs & Markings",
  "Traffic Lights & Crossings",
  "Alcohol, Drugs & Fatigue",
  "Licensing & Penalties",
  "Pedestrians & Cyclists",
  "Defensive Driving",
  "Parking & Safety",
];

export interface DiagramConfig {
  type: "t-intersection" | "four-way" | "roundabout" | "multi-lane" | "none";
  cars: Array<{
    id: string;
    label: "A" | "B" | "C";
    color: string;
    position: "north" | "south" | "east" | "west";
    action: "straight" | "left" | "right" | "u-turn";
  }>;
  sign?:
    | "STOP"
    | "GIVE_WAY"
    | "TRAFFIC_LIGHT_GREEN"
    | "NO_UTURN"
    | "SCHOOL_ZONE";
}

export interface Question {
  id: string;
  states: AUState[]; // ['ALL'] or specific states e.g. ['WA', 'SA']
  excludedStates?: AUState[]; // e.g. ['VIC'] for U-turn rule
  category: QuestionCategory;
  difficulty: 1 | 2 | 3;
  isCriticalFail: boolean; // Triggers instant loss in Sudden Death mode
  questionText: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  handbookRef: string;
  diagram?: DiagramConfig;
}

export interface StateConfig {
  code: SpecificAUState;
  name: string;
  authority: string;
  testName: string;
  questionCount: number;
  timeLimitMinutes: number;
  passPercent: number;
  passCount: number;
  giveWayPassPercent?: number;
  giveWayQuestionCount?: number;
  learnerMaxSpeedKmh: number | "Posted";
  defaultBuiltUpSpeedKmh: number;
  schoolZoneSpeedKmh: number;
  schoolZoneDetail: string;
  uTurnAtLightsLegal: boolean;
  uTurnRuleSummary: string;
  hookTurnsEnabled: boolean;
  logbookHoursGoal: number;
  logbookNightHours?: number;
  specialNotes: string[];
}

export const AU_STATES: Record<SpecificAUState, StateConfig> = {
  WA: {
    code: "WA",
    name: "Western Australia",
    authority: "Department of Transport (WA)",
    testName: "Road Rules Theory Test (CTT)",
    questionCount: 30,
    timeLimitMinutes: 35,
    passPercent: 80,
    passCount: 24,
    learnerMaxSpeedKmh: 100,
    defaultBuiltUpSpeedKmh: 50,
    schoolZoneSpeedKmh: 40,
    schoolZoneDetail: "40 km/h (7:30–9:00 AM, 2:30–4:00 PM on school days)",
    uTurnAtLightsLegal: false,
    uTurnRuleSummary: "Illegal at traffic lights unless a 'U-Turn Permitted' sign is displayed.",
    hookTurnsEnabled: false,
    logbookHoursGoal: 50,
    logbookNightHours: 5,
    specialNotes: [
      "Learners are capped at 100 km/h even on 110 km/h highways.",
      "Practical Driving Assessment (PDA) grades 7 core items across 5 sections.",
      "Minimum 50 supervised hours (including 5 night hours) before PDA.",
    ],
  },
  NSW: {
    code: "NSW",
    name: "New South Wales",
    authority: "Transport for NSW",
    testName: "Driver Knowledge Test (DKT)",
    questionCount: 45,
    timeLimitMinutes: 45,
    passPercent: 85,
    passCount: 39,
    learnerMaxSpeedKmh: 90,
    defaultBuiltUpSpeedKmh: 50,
    schoolZoneSpeedKmh: 40,
    schoolZoneDetail: "40 km/h (8:00–9:30 AM, 2:30–4:00 PM on school days)",
    uTurnAtLightsLegal: false,
    uTurnRuleSummary: "Illegal at traffic lights unless a 'U-Turn Permitted' sign is displayed.",
    hookTurnsEnabled: false,
    logbookHoursGoal: 120,
    logbookNightHours: 20,
    specialNotes: [
      "Strict 90 km/h maximum speed limit for all L-plate drivers.",
      "120 hours of supervised driving required (including 20 night hours) if under 25.",
      "Zero mobile phone use permitted — including hands-free and Bluetooth.",
    ],
  },
  VIC: {
    code: "VIC",
    name: "Victoria",
    authority: "VicRoads",
    testName: "Learner Permit Knowledge Test",
    questionCount: 32,
    timeLimitMinutes: 40,
    passPercent: 78,
    passCount: 25,
    learnerMaxSpeedKmh: "Posted",
    defaultBuiltUpSpeedKmh: 50,
    schoolZoneSpeedKmh: 40,
    schoolZoneDetail: "40 km/h (or 60 km/h on roads normally 80 km/h+)",
    uTurnAtLightsLegal: true,
    uTurnRuleSummary: "Permitted at traffic lights UNLESS a 'No U-Turn' sign is posted.",
    hookTurnsEnabled: true,
    logbookHoursGoal: 120,
    logbookNightHours: 20,
    specialNotes: [
      "U-turns at traffic lights are legal unless signed 'No U-Turn'.",
      "Hook turns are mandatory at signed Melbourne CBD tram intersections.",
      "Learners may drive up to the posted speed limit.",
    ],
  },
  QLD: {
    code: "QLD",
    name: "Queensland",
    authority: "Transport and Main Roads (TMR)",
    testName: "Road Rules Test (PrepL)",
    questionCount: 30,
    timeLimitMinutes: 35,
    passPercent: 80,
    passCount: 24,
    giveWayPassPercent: 90,
    giveWayQuestionCount: 10,
    learnerMaxSpeedKmh: "Posted",
    defaultBuiltUpSpeedKmh: 50,
    schoolZoneSpeedKmh: 40,
    schoolZoneDetail: "40 km/h (7:00–9:00 AM, 2:00–4:00 PM on school days)",
    uTurnAtLightsLegal: false,
    uTurnRuleSummary: "Illegal at traffic lights unless a 'U-Turn Permitted' sign is displayed.",
    hookTurnsEnabled: false,
    logbookHoursGoal: 100,
    logbookNightHours: 10,
    specialNotes: [
      "Requires 90% on Give Way questions AND 80% on General Knowledge.",
      "100 hours supervised driving (including 10 night hours) if under 25.",
      "School zones start earlier (7:00 AM / 2:00 PM) than most other states.",
    ],
  },
  SA: {
    code: "SA",
    name: "South Australia",
    authority: "Service SA (MyLicence)",
    testName: "Learner's Theory Test (LTT)",
    questionCount: 50,
    timeLimitMinutes: 50,
    passPercent: 80,
    passCount: 40,
    giveWayPassPercent: 100,
    giveWayQuestionCount: 8,
    learnerMaxSpeedKmh: 100,
    defaultBuiltUpSpeedKmh: 50,
    schoolZoneSpeedKmh: 25,
    schoolZoneDetail: "25 km/h whenever children are present in the school zone",
    uTurnAtLightsLegal: false,
    uTurnRuleSummary: "Illegal at traffic lights unless a 'U-Turn Permitted' sign is displayed.",
    hookTurnsEnabled: false,
    logbookHoursGoal: 75,
    logbookNightHours: 15,
    specialNotes: [
      "50 questions total: ALL 8 Give Way questions must be answered 100% correctly.",
      "School zones require slowing to 25 km/h whenever children are present.",
      "Learner max speed is 100 km/h; 75 supervised hours required (15 night).",
    ],
  },
  TAS: {
    code: "TAS",
    name: "Tasmania",
    authority: "Transport Services Tasmania",
    testName: "Driver Knowledge Test (Plates Plus)",
    questionCount: 35,
    timeLimitMinutes: 40,
    passPercent: 80,
    passCount: 28,
    learnerMaxSpeedKmh: 90,
    defaultBuiltUpSpeedKmh: 50,
    schoolZoneSpeedKmh: 40,
    schoolZoneDetail: "40 km/h during signed school zone times",
    uTurnAtLightsLegal: false,
    uTurnRuleSummary: "Illegal at traffic lights unless a 'U-Turn Permitted' sign is displayed.",
    hookTurnsEnabled: false,
    logbookHoursGoal: 80,
    logbookNightHours: 15,
    specialNotes: [
      "35-question theory test; L1 learners capped at 90 km/h.",
      "80 hours of supervised driving required across L1 and L2 stages.",
      "Default built-up area speed limit is 50 km/h.",
    ],
  },
  ACT: {
    code: "ACT",
    name: "Australian Capital Territory",
    authority: "Access Canberra",
    testName: "Road Rules Knowledge Test",
    questionCount: 35,
    timeLimitMinutes: 40,
    passPercent: 80,
    passCount: 28,
    learnerMaxSpeedKmh: "Posted",
    defaultBuiltUpSpeedKmh: 50,
    schoolZoneSpeedKmh: 40,
    schoolZoneDetail: "40 km/h (8:00 AM–4:00 PM on school days)",
    uTurnAtLightsLegal: false,
    uTurnRuleSummary: "Illegal at traffic lights unless a 'U-Turn Permitted' sign is displayed.",
    hookTurnsEnabled: false,
    logbookHoursGoal: 100,
    logbookNightHours: 10,
    specialNotes: [
      "ACT school zones run continuously from 8:00 AM to 4:00 PM on school days.",
      "Learners can drive up to the posted speed limit.",
      "100 supervised driving hours required if under 25 (10 night hours).",
    ],
  },
  NT: {
    code: "NT",
    name: "Northern Territory",
    authority: "MVR Northern Territory",
    testName: "NT Driver Knowledge Test",
    questionCount: 35,
    timeLimitMinutes: 40,
    passPercent: 80,
    passCount: 28,
    learnerMaxSpeedKmh: 80,
    defaultBuiltUpSpeedKmh: 60,
    schoolZoneSpeedKmh: 40,
    schoolZoneDetail: "40 km/h (7:00 AM–5:00 PM on school days)",
    uTurnAtLightsLegal: false,
    uTurnRuleSummary: "Illegal at traffic lights unless a 'U-Turn Permitted' sign is displayed.",
    hookTurnsEnabled: false,
    logbookHoursGoal: 50,
    specialNotes: [
      "NT default built-up area speed limit is 60 km/h (all other states are 50 km/h).",
      "Learner drivers are strictly limited to a maximum of 80 km/h.",
      "Must hold learner licence for at least 6 months before practical test.",
    ],
  },
};

export const AU_STATE_LIST: StateConfig[] = Object.values(AU_STATES);

export function getStateConfig(code: SpecificAUState): StateConfig {
  return AU_STATES[code] ?? AU_STATES.WA;
}
