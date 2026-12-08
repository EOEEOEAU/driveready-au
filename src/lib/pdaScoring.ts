import { PdaItemSummary, SimEventLog } from "./storage";

export const PDA_ITEMS: PdaItemSummary["item"][] = [
  "Flow",
  "Look Behind",
  "Movement",
  "Path",
  "Responsiveness",
  "Signal",
  "Vehicle Management",
];

export type HptScenarioId = "hpt-suburban" | "hpt-dusk";

export type RoadScenarioId =
  | "pda-full-mock"
  | "reverse-parking"
  | "parallel-parking"
  | "suburban-stop"
  | "roundabout"
  | "school-merge";

export type SimScenarioId = HptScenarioId | RoadScenarioId;

export interface SimScenarioMeta {
  id: RoadScenarioId;
  title: string;
  shortTitle: string;
  badge: string;
  difficulty: "Full Test" | "Core PDA" | "Intermediate" | "High Risk";
  speedLimitLabel: string;
  description: string;
  checklist: string[];
}

export interface HptScenarioMeta {
  id: HptScenarioId;
  title: string;
  subtitle: string;
  lighting: "day" | "dusk";
  speedKmh: number;
  hazardsCount: number;
  description: string;
  tips: string[];
}

export const HPT_SCENARIOS: HptScenarioMeta[] = [
  {
    id: "hpt-suburban",
    title: "Suburban Hazard Perception Test",
    subtitle: "Daytime residential corridor · 3 developing hazards",
    lighting: "day",
    speedKmh: 50,
    hazardsCount: 3,
    description:
      "React early with SPACE / Tap the moment a developing hazard threatens your path: a reversing driveway SUV, a pedestrian stepping past a stopped bus, and a car door swinging into a cyclist.",
    tips: [
      "Watch left-side driveways for white reverse lights switching on.",
      "Cover your brake whenever passing a stopped bus with flashing hazards.",
      "Scan parked car doors and cyclists riding along the kerbside lane.",
    ],
  },
  {
    id: "hpt-dusk",
    title: "Dusk Intersection & Merge HPT",
    subtitle: "Low-visibility evening traffic · 3 developing hazards",
    lighting: "dusk",
    speedKmh: 60,
    hazardsCount: 3,
    description:
      "Spot low-light developing hazards with headlights on: sudden brake lights ahead, an oncoming right-turner cutting across your lane, and an aggressive ute merging from a left slip lane.",
    tips: [
      "Watch brake lights of vehicles ahead for early sudden slowing.",
      "Spot blinking right indicators on oncoming traffic at intersections.",
      "Monitor left merging lanes early before traffic cuts across.",
    ],
  },
];

export const SIM_SCENARIOS: SimScenarioMeta[] = [
  {
    id: "pda-full-mock",
    title: "Full 4-Checkpoint Practical Road Mock",
    shortTitle: "Full Road Mock",
    badge: "FULL PDA ROUTE",
    difficulty: "Full Test",
    speedLimitLabel: "50 → 40 km/h",
    description:
      "Complete a continuous 4-checkpoint Australian LHD practical road test: 1.5s STOP line hold, 40 km/h School Zone speed drop, blind-spot Head Check hazard merge, and active Zebra Crossing stop into the finish bay!",
    checklist: [
      "CP1: Mirror (M) & hold 0 km/h for >= 1.5s behind STOP line",
      "CP2: Slow to <= 40 km/h BEFORE crossing the School Zone sign",
      "CP3: Mirror (M) -> Right Indicator (E) -> Head Check (Space) -> Merge around van",
      "CP4: Stop for Zebra Crossing pedestrian, then Signal Left (Q) into Finish Bay",
    ],
  },
  {
    id: "reverse-parking",
    title: "3D Reverse Bay Parking (倒車入庫)",
    shortTitle: "Reverse Parking",
    badge: "PARKING LAB 1",
    difficulty: "Core PDA",
    speedLimitLabel: "15 km/h",
    description:
      "Pull past the glowing green 3D parking bay, switch to Reverse Gear (R), and steer smoothly back into the bay between the safety cones without hitting any cone!",
    checklist: [
      "Drive past the target bay on your left, then come to a smooth stop",
      "Switch Gear to Reverse (R) and steer cleanly into the green 3D bay",
      "Keep clear of all orange safety cones & barriers",
      "Hold 0 km/h inside the bay for 1.2s to pass!",
    ],
  },
  {
    id: "parallel-parking",
    title: "3D Parallel Kerbside Parking (側方位停車)",
    shortTitle: "Parallel Parking",
    badge: "PARKING LAB 2",
    difficulty: "Intermediate",
    speedLimitLabel: "15 km/h",
    description:
      "Pull alongside the front parked car, switch to Reverse Gear (R), and swing cleanly into the kerbside parallel bay between the two parked vehicles.",
    checklist: [
      "Pull forward alongside the front parked car in your left lane",
      "Switch Gear to Reverse (R) and angle smoothly toward the kerb",
      "Straighten the wheel inside the bay without touching either parked car",
      "Hold 0 km/h inside the bay for 1.2s to pass!",
    ],
  },
  {
    id: "suburban-stop",
    title: "Suburban Stop & Give Way Drill",
    shortTitle: "Stop & Give Way",
    badge: "DRILL 1",
    difficulty: "Core PDA",
    speedLimitLabel: "50 km/h",
    description:
      "Drive up an Australian LHD street, Mirror Glance before braking, execute a full >=1.5s wheel stop behind the Stop line, yield to cross traffic, and turn right cleanly.",
    checklist: [
      "Check Mirror (M) before braking for Stop line",
      "Hold 0 km/h behind Stop line for >= 1.5s",
      "Signal Right (E) & yield to cross traffic",
      "Turn right into the far-left eastbound lane",
    ],
  },
  {
    id: "roundabout",
    title: "Multi-Lane Clockwise Roundabout",
    shortTitle: "Roundabout",
    badge: "DRILL 2",
    difficulty: "Intermediate",
    speedLimitLabel: "50 km/h",
    description:
      "Approach a clockwise Australian roundabout, yield to vehicles already circulating from your right, hold your lane around the island, and signal Left (Q) to exit North.",
    checklist: [
      "Yield to circulating traffic approaching from your right",
      "Circulate clockwise around the central island",
      "Activate Left Indicator (Q) before the North exit",
      "Exit smoothly into the left northbound lane",
    ],
  },
  {
    id: "school-merge",
    title: "40 km/h School Zone & Lane Merge",
    shortTitle: "School Merge",
    badge: "DRILL 3",
    difficulty: "High Risk",
    speedLimitLabel: "60 → 40 km/h",
    description:
      "Drop from 60 km/h to <=40 km/h BEFORE the School Zone sign, then execute Mirror -> Signal Right -> Head Check (Space/H) to reveal a hidden blind-spot cyclist before merging around a parked van.",
    checklist: [
      "Slow to <= 40 km/h BEFORE crossing the School Zone line",
      "Check Mirror (M) and activate Right Indicator (E)",
      "Perform Head Check (Space/H) to inspect right blind spot",
      "Merge cleanly around hazard without crossing solid line",
    ],
  },
];

export interface PdaSnapshot {
  items: PdaItemSummary[];
  overallScore: number;
  passed: boolean;
  instantFailReason: string | null;
  events: SimEventLog[];
}

export class PdaAssessorMachine {
  private itemState: Record<PdaItemSummary["item"], PdaItemSummary>;
  private events: SimEventLog[] = [];
  private instantFailReason: string | null = null;
  private cooldowns: Record<string, number> = {};

  constructor() {
    this.itemState = {} as Record<PdaItemSummary["item"], PdaItemSummary>;
    this.reset();
  }

  reset(): void {
    this.events = [];
    this.instantFailReason = null;
    this.cooldowns = {};
    for (const item of PDA_ITEMS) {
      this.itemState[item] = {
        item,
        score: 100,
        faults: 0,
        criticalFaults: 0,
        status: "PASS",
      };
    }
  }

  private isOnCooldown(
    key: string,
    elapsedSec: number,
    cooldownSec: number
  ): boolean {
    const last = this.cooldowns[key];
    if (last !== undefined && elapsedSec - last < cooldownSec) {
      return true;
    }
    this.cooldowns[key] = elapsedSec;
    return false;
  }

  recordMinorFault(
    item: PdaItemSummary["item"],
    deduction: number,
    message: string,
    elapsedSec: number,
    cooldownKey?: string,
    cooldownSec = 3
  ): void {
    if (this.instantFailReason) return;
    if (cooldownKey && this.isOnCooldown(cooldownKey, elapsedSec, cooldownSec)) {
      return;
    }
    const target = this.itemState[item];
    target.faults += 1;
    target.score = Math.max(0, target.score - deduction);
    target.status =
      target.score < 60 ? "FAIL" : target.score < 85 ? "WATCH" : "PASS";

    this.events.push({
      timestampSec: Number(elapsedSec.toFixed(1)),
      item,
      severity: "minor",
      message,
    });
  }

  triggerInstantFail(
    item: PdaItemSummary["item"],
    reason: string,
    elapsedSec: number
  ): void {
    if (this.instantFailReason) return;
    this.instantFailReason = reason;
    const target = this.itemState[item];
    target.criticalFaults += 1;
    target.score = 0;
    target.status = "FAIL";

    this.events.push({
      timestampSec: Number(elapsedSec.toFixed(1)),
      item,
      severity: "critical",
      message: `INSTANT FAIL: ${reason}`,
    });
  }

  recordGoodObservation(
    item: PdaItemSummary["item"],
    message: string,
    elapsedSec: number,
    cooldownKey?: string,
    cooldownSec = 4
  ): void {
    if (this.instantFailReason) return;
    if (cooldownKey && this.isOnCooldown(cooldownKey, elapsedSec, cooldownSec)) {
      return;
    }
    this.events.push({
      timestampSec: Number(elapsedSec.toFixed(1)),
      item,
      severity: "info",
      message,
    });
  }

  checkSpeed(speedKmh: number, limitKmh: number, elapsedSec: number): void {
    const over = speedKmh - limitKmh;
    if (over >= 5) {
      this.triggerInstantFail(
        "Vehicle Management",
        `Exceeded ${limitKmh} km/h limit by ${Math.round(over)} km/h (${Math.round(speedKmh)} km/h).`,
        elapsedSec
      );
    } else if (over >= 2.5) {
      this.recordMinorFault(
        "Vehicle Management",
        10,
        `Speed creep: ${Math.round(speedKmh)} km/h in a ${limitKmh} km/h zone.`,
        elapsedSec,
        "speed_creep",
        3.5
      );
    }
  }

  recordRollingStop(elapsedSec: number): void {
    this.triggerInstantFail(
      "Responsiveness",
      "Rolling Stop: Failed to hold 0 km/h for >= 1.5s behind the Stop line.",
      elapsedSec
    );
  }

  recordCollision(targetName: string, elapsedSec: number): void {
    this.triggerInstantFail(
      "Path",
      `Collision with ${targetName}.`,
      elapsedSec
    );
  }

  recordSolidLineCross(elapsedSec: number): void {
    this.triggerInstantFail(
      "Path",
      "Crossed a solid continuous dividing line.",
      elapsedSec
    );
  }

  recordLaneChangeWithoutHeadCheck(elapsedSec: number): void {
    this.triggerInstantFail(
      "Look Behind",
      "Changed lanes without performing a blind-spot Head Check (Space/H) within 3 seconds.",
      elapsedSec
    );
  }

  recordBrakedWithoutMirror(elapsedSec: number): void {
    this.recordMinorFault(
      "Look Behind",
      12,
      "Braked firmly without a recent Mirror Glance (M).",
      elapsedSec,
      "brake_no_mirror",
      4
    );
  }

  recordMissingSignal(context: string, elapsedSec: number): void {
    this.recordMinorFault(
      "Signal",
      18,
      context,
      elapsedSec,
      `missing_signal_${context}`,
      4
    );
  }

  getSnapshot(): PdaSnapshot {
    const items = PDA_ITEMS.map((k) => ({ ...this.itemState[k] }));
    const avg = Math.round(
      items.reduce((sum, i) => sum + i.score, 0) / items.length
    );
    const hasFailedItem = items.some((i) => i.status === "FAIL");
    const passed = !this.instantFailReason && !hasFailedItem && avg >= 75;

    return {
      items,
      overallScore: this.instantFailReason ? Math.min(avg, 45) : avg,
      passed,
      instantFailReason: this.instantFailReason,
      events: [...this.events],
    };
  }
}
