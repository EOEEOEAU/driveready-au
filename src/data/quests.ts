export interface SupervisorQuest {
  id: string;
  title: string;
  subtitle: string;
  targetMinutes: number;
  difficulty: "Beginner" | "Intermediate" | "PDA Ready";
  objective: string;
  checklist: string[];
  xpReward: number;
}

export const SUPERVISOR_QUESTS: SupervisorQuest[] = [
  {
    id: "roundabout-mastery",
    title: "5 Clean Roundabout Exits",
    subtitle: "Signalling, gap selection & clockwise lane discipline",
    targetMinutes: 20,
    difficulty: "Intermediate",
    objective:
      "Navigate 5 suburban or multi-lane roundabouts with zero late indicators and clean left exit signals.",
    checklist: [
      "Approach at controlled speed and scan right early",
      "Signal right if turning right; no approach signal if going straight",
      "Activate left indicator before exiting every roundabout",
    ],
    xpReward: 150,
  },
  {
    id: "zero-interventions",
    title: "Zero Verbal Interventions",
    subtitle: "Independent PDA simulation drive",
    targetMinutes: 30,
    difficulty: "PDA Ready",
    objective:
      "Complete a full 30-minute mixed-traffic route where the supervising passenger gives route directions only — zero safety corrections.",
    checklist: [
      "Maintain speed within 3 km/h of posted limits",
      "Perform Mirror -> Signal -> Head Check on every lane move",
      "Full 2-second stops behind all Stop lines",
    ],
    xpReward: 250,
  },
  {
    id: "wet-dusk-drive",
    title: "30-Min Wet or Dusk Drive",
    subtitle: "Low-visibility scanning & extended following distances",
    targetMinutes: 30,
    difficulty: "Intermediate",
    objective:
      "Build logbook night/weather confidence by keeping a 4-second crash avoidance gap and using headlights properly.",
    checklist: [
      "Switch headlights on before sunset or when wipers are on",
      "Extend following gap from 2 seconds to 4+ seconds",
      "Brake earlier and smoother before intersections",
    ],
    xpReward: 200,
  },
  {
    id: "school-zone-precision",
    title: "School Zone Precision Run",
    subtitle: "Early speed drops & pedestrian hazard scanning",
    targetMinutes: 15,
    difficulty: "Beginner",
    objective:
      "Spot school zone signs early, drop to the state school limit BEFORE the sign, and scan kerbs for children and crossings.",
    checklist: [
      "Check rear-view mirror before braking for speed drop",
      "Reach school zone speed (40 km/h or 25 km/h in SA) before sign",
      "Cover brake near parked cars and pedestrian crossings",
    ],
    xpReward: 120,
  },
  {
    id: "freeway-merge-quest",
    title: "Highway Merge & Lane Discipline",
    subtitle: "Matching traffic speed & blind-spot head checks",
    targetMinutes: 25,
    difficulty: "PDA Ready",
    objective:
      "Execute 3 smooth multi-lane merges or highway on-ramps using clear head checks and steady flow.",
    checklist: [
      "Accelerate smoothly to match traffic flow (respecting state L-max)",
      "Give at least 3 seconds of indication before merging",
      "Clear shoulder head check immediately before crossing lane lines",
    ],
    xpReward: 200,
  },
  {
    id: "stop-giveway-fundamentals",
    title: "Stop & Give Way Fundamentals",
    subtitle: "Eliminating rolling stops in suburban streets",
    targetMinutes: 20,
    difficulty: "Beginner",
    objective:
      "Practice 6 residential Stop and Give Way intersections with crisp wheel-stop halts and left-right-left scanning.",
    checklist: [
      "Come to a complete wheel stop behind every Stop line",
      "Hold stationary while checking right, left, and right again",
      "Check mirrors before braking on approach",
    ],
    xpReward: 130,
  },
];
