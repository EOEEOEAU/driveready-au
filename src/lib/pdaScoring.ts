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

export type HptScenarioId =
  | "hpt-suburban"
  | "hpt-dusk"
  | "hpt-school"
  | "hpt-wet"
  | "hpt-05"
  | "hpt-06"
  | "hpt-07"
  | "hpt-08"
  | "hpt-09"
  | "hpt-10"
  | "hpt-11"
  | "hpt-12"
  | "hpt-13"
  | "hpt-14"
  | "hpt-15"
  | "hpt-16"
  | "hpt-17"
  | "hpt-18"
  | "hpt-19"
  | "hpt-20";

export type RoadScenarioId =
  | "pda-full-mock"
  | "reverse-parking"
  | "parallel-parking"
  | "suburban-stop"
  | "roundabout"
  | "school-merge"
  | "cbd-tram-box"
  | "highway-merge"
  | "coastal-hills"
  | "rainy-night-pda"
  | "hospital-zone"
  | "express-mock";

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
  {
    id: "hpt-school",
    title: "School Zone & Roundabout HPT",
    subtitle: "40 km/h school zone & roundabout · 3 developing hazards",
    lighting: "day",
    speedKmh: 40,
    hazardsCount: 3,
    description:
      "Official PDA HPT drill: spot a child stepping out near a 40 km/h school bus, an oncoming car failing to give way at a clockwise roundabout, and a reversing delivery van.",
    tips: [
      "Watch between parked SUVs near school crossings for movement.",
      "Check right-side roundabout approaches for cars not slowing.",
      "React at the first white reverse light or brake light cue.",
    ],
  },
  {
    id: "hpt-wet",
    title: "Wet Arterial & Night Merge HPT",
    subtitle: "Rainy low-grip 70 km/h corridor · 3 developing hazards",
    lighting: "dusk",
    speedKmh: 70,
    hazardsCount: 3,
    description:
      "High-speed wet-road HPT: spot sudden brake lights in spray, an aggressive ute cutting across from a left slip lane, and an unlit cyclist near the kerb.",
    tips: [
      "Allow extra stopping distance on wet roads — react earlier!",
      "Watch indicator flashes on merging vehicles in your left mirror.",
      "Do not spam-click; wait for a genuine developing hazard.",
    ],
  },
  {
    id: "hpt-05",
    title: "05 · CBD Peak Hour & Tramway",
    subtitle: "Busy city lights & kerbside pedestrians · 3 hazards",
    lighting: "day",
    speedKmh: 50,
    hazardsCount: 3,
    description:
      "Navigate CBD intersections: brake for a sudden taxi, wait for green + oncoming gap at lights, and react to a pedestrian stepping off the median.",
    tips: ["Scan traffic lights early.", "Watch taxi brake lights.", "Check both kerb sides."],
  },
  {
    id: "hpt-06",
    title: "06 · Freeway On-Ramp & Merge",
    subtitle: "High-speed 80 km/h arterial merge · 3 hazards",
    lighting: "day",
    speedKmh: 80,
    hazardsCount: 3,
    description:
      "High-speed hazard timing: spot an aggressive ute cutting in from the slip lane, estimate an overtaking gap, and brake for sudden highway congestion.",
    tips: ["Monitor left merge ramps early.", "Allow longer braking time at 80 km/h.", "Judge overtaking gaps cleanly."],
  },
  {
    id: "hpt-07",
    title: "07 · Night Suburban Driveways",
    subtitle: "Low-light residential street · 3 hazards",
    lighting: "dusk",
    speedKmh: 50,
    hazardsCount: 3,
    description:
      "Spot white reverse lights in dark driveways, judge headlight distance before turning right, and brake for a dark-clothed pedestrian.",
    tips: ["Look for white reverse lights in driveways.", "Wait for oncoming headlights to clear.", "Scan streetlamp shadows."],
  },
  {
    id: "hpt-08",
    title: "08 · Shopping Precinct & Carpark",
    subtitle: "40 km/h high-activity retail zone · 3 hazards",
    lighting: "day",
    speedKmh: 40,
    hazardsCount: 3,
    description:
      "Handle busy carpark exits: react to reversing SUVs, parked cars pulling out from the kerb, and shoppers crossing between cars.",
    tips: ["Watch parked car reverse lights.", "Check right indicators on kerbside cars.", "Expect pedestrians between vehicles."],
  },
  {
    id: "hpt-09",
    title: "09 · Coastal Drive & Cyclists",
    subtitle: "60 km/h coastal road & parked doors · 3 hazards",
    lighting: "day",
    speedKmh: 60,
    hazardsCount: 3,
    description:
      "Share the coastal road safely: spot opening car doors near cyclists, estimate safe gap to pass a breakdown, and brake for turning traffic.",
    tips: ["Give cyclists 1m+ buffer.", "Watch parked driver doors.", "Wait for clear oncoming lane to overtake."],
  },
  {
    id: "hpt-10",
    title: "10 · Multi-Lane Roundabout Drill",
    subtitle: "Clockwise roundabout & give-way · 3 hazards",
    lighting: "day",
    speedKmh: 50,
    hazardsCount: 3,
    description:
      "Master Australian roundabouts: wait for circulating traffic from your right, spot kerb pull-outs on exit, and brake for lead traffic.",
    tips: ["Always give way to traffic from your right.", "Watch exit lane congestion.", "Don't rush tight roundabout gaps."],
  },
  {
    id: "hpt-11",
    title: "11 · Heavy Rain Slip-Lane Merge",
    subtitle: "Stormy 70 km/h wet-weather driving · 3 hazards",
    lighting: "dusk",
    speedKmh: 70,
    hazardsCount: 3,
    description:
      "Heavy storm conditions: brake early for spray-obscured tail lights, wait for safe overtake gaps, and yield to slip-lane mergers.",
    tips: ["Double your following gap in heavy rain.", "Watch slip-lane headlights.", "React at first brake-light flare."],
  },
  {
    id: "hpt-12",
    title: "12 · Sunset Glare & Right-Turn Gap",
    subtitle: "Low sun & cross-traffic turns · 3 hazards",
    lighting: "dusk",
    speedKmh: 60,
    hazardsCount: 3,
    description:
      "Low sun visibility: spot oncoming right-turners cutting across your path, wait for green + gap at traffic lights, and react to slowing cars.",
    tips: ["Watch oncoming right indicators.", "Confirm green arrow/light before turning.", "Avoid guessing gap speeds."],
  },
  {
    id: "hpt-13",
    title: "13 · Hospital Precinct & Give Way",
    subtitle: "40 km/h pedestrian & bus zone · 3 hazards",
    lighting: "day",
    speedKmh: 40,
    hazardsCount: 3,
    description:
      "Busy hospital zone: brake for pedestrians near stopped buses, yield at roundabout approaches, and spot kerbside pull-outs.",
    tips: ["Cover brake past stopped buses.", "Watch pedestrian crossings.", "Check kerbside indicators."],
  },
  {
    id: "hpt-14",
    title: "14 · Country Highway & Dusk Crossing",
    subtitle: "80 km/h rural dusk highway · 3 hazards",
    lighting: "dusk",
    speedKmh: 80,
    hazardsCount: 3,
    description:
      "High-speed dusk highway: react to unlit roadside crossings, estimate long headlight gaps at crossroads, and brake for turning utes.",
    tips: ["Scan road verges in dusk light.", "Judge high-speed headlight gaps conservatively.", "Watch unlit intersections."],
  },
  {
    id: "hpt-15",
    title: "15 · Inner-City Dooring & Vans",
    subtitle: "Tight 50 km/h café strip · 3 hazards",
    lighting: "day",
    speedKmh: 50,
    hazardsCount: 3,
    description:
      "Tight inner-city strip: spot swinging driver doors near cyclists, delivery vans reversing, and kerbside cars pulling out.",
    tips: ["Look inside parked mirrors for occupants.", "Anticipate cyclist swerves.", "Watch reversing delivery vans."],
  },
  {
    id: "hpt-16",
    title: "16 · School Pick-Up Double-Parked",
    subtitle: "40 km/h peak school dismissal · 3 hazards",
    lighting: "day",
    speedKmh: 40,
    hazardsCount: 3,
    description:
      "Peak school pick-up: children crossing near school buses, cars pulling out from the kerb, and roundabout give-way timing.",
    tips: ["40 km/h max in active school zones.", "Expect kids behind buses.", "Watch for sudden U-turns/pull-outs."],
  },
  {
    id: "hpt-17",
    title: "17 · Night Traffic Lights & Gap Check",
    subtitle: "Night arterial intersections · 3 hazards",
    lighting: "dusk",
    speedKmh: 60,
    hazardsCount: 3,
    description:
      "Night intersection drill: wait patiently at red lights, judge oncoming headlight speed accurately, and brake for sudden stops.",
    tips: ["Never creep into intersection on red.", "Estimate headlight speed before turning.", "Watch brake lights ahead."],
  },
  {
    id: "hpt-18",
    title: "18 · Wet Roundabout & Breakdown",
    subtitle: "Rainy 50 km/h suburban loop · 3 hazards",
    lighting: "dusk",
    speedKmh: 50,
    hazardsCount: 3,
    description:
      "Wet suburban loop: yield at slick roundabouts, wait for oncoming traffic before passing a breakdown, and brake for kerb pull-outs.",
    tips: ["Brake smoothly before wet roundabouts.", "Wait for clear lane around breakdowns.", "Scan puddles and kerbside traffic."],
  },
  {
    id: "hpt-19",
    title: "19 · Arterial Bus Lane & Merge Pinch",
    subtitle: "60 km/h commuter corridor · 3 hazards",
    lighting: "day",
    speedKmh: 60,
    hazardsCount: 3,
    description:
      "Commuter arterial: watch pedestrians around stopped buses, utes merging from left slip lanes, and sudden braking queues.",
    tips: ["Watch bus hazard lights.", "Check left slip lanes early.", "Keep safe buffer behind lead cars."],
  },
  {
    id: "hpt-20",
    title: "20 · Full Mixed Australian HPT Mock",
    subtitle: "Official mixed difficulty assessment · 3 hazards",
    lighting: "day",
    speedKmh: 60,
    hazardsCount: 3,
    description:
      "Final mixed HPT readiness check combining a turning-across-path hazard, traffic-light gap estimation, and cyclist dooring.",
    tips: ["Combine early scanning with calm gap judgement.", "Avoid false-alarm clicks.", "Aim for 5/5 optimal response windows."],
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
  {
    id: "cbd-tram-box",
    title: "CBD Traffic Lights & Zebra Crossing",
    shortTitle: "CBD Lights",
    badge: "ROUTE 7",
    difficulty: "Intermediate",
    speedLimitLabel: "50 km/h",
    description:
      "Navigate a busy Australian CBD corridor: obey the Stop line, wait cleanly at the traffic lights, and yield to pedestrians on the Zebra Crossing.",
    checklist: [
      "Hold 0 km/h behind STOP line for >= 1.5s",
      "Wait for Green at Victoria Ave traffic lights",
      "Check Mirror (M) & Head Check (Space/H) around van",
      "Stop cleanly for Zebra Crossing pedestrian",
    ],
  },
  {
    id: "highway-merge",
    title: "Freeway Entry & High-Speed Merge",
    shortTitle: "Highway Merge",
    badge: "ROUTE 8",
    difficulty: "High Risk",
    speedLimitLabel: "80 km/h",
    description:
      "Build speed smoothly on the arterial approach, drop cleanly to 40 km/h in the school zone, and execute a confident Mirror-Signal-Head-Check merge.",
    checklist: [
      "Maintain smooth lane discipline at higher speed",
      "Slow to <= 40 km/h before the School Zone",
      "Mirror (M) -> Right Signal (E) -> Head Check (Space)",
      "Finish cleanly inside the North Exam Ave gate",
    ],
  },
  {
    id: "coastal-hills",
    title: "Coastal Loop & Roundabout Exit",
    shortTitle: "Coastal Loop",
    badge: "ROUTE 9",
    difficulty: "Intermediate",
    speedLimitLabel: "60 km/h",
    description:
      "Follow the coastal arterial into the clockwise roundabout, yield to right-side traffic, and exit smoothly toward the northern bay.",
    checklist: [
      "Check Mirror (M) before slowing for intersections",
      "Yield to circulating roundabout traffic on your right",
      "Signal Left (Q) when exiting the roundabout",
      "Cross the North Finish Arch cleanly",
    ],
  },
  {
    id: "rainy-night-pda",
    title: "Wet-Weather Night PDA Circuit",
    shortTitle: "Night Wet PDA",
    badge: "ROUTE 10",
    difficulty: "High Risk",
    speedLimitLabel: "50 → 40 km/h",
    description:
      "Complete the full 4-checkpoint PDA circuit with extra caution on wet night roads: earlier braking, full Stop holds, and vigilant pedestrian checks.",
    checklist: [
      "Brake early before the STOP line in wet conditions",
      "Drop to <= 40 km/h before the School Zone",
      "Head Check (Space/H) before merging around van",
      "Yield completely at Zebra Crossing before Finish",
    ],
  },
  {
    id: "hospital-zone",
    title: "40 km/h Hospital Precinct & Give Way",
    shortTitle: "Hospital Zone",
    badge: "ROUTE 11",
    difficulty: "Core PDA",
    speedLimitLabel: "40 km/h",
    description:
      "Low-speed precision PDA route through a 40 km/h hospital precinct: strict speed compliance, Mirror-Signal checks, and Zebra Crossing safety.",
    checklist: [
      "Keep speed <= 40 km/h through the precinct",
      "Signal Left (Q) & Right (E) at every turn",
      "Head Check (Space/H) before passing parked van",
      "Stop for pedestrian at Zebra Crossing",
    ],
  },
  {
    id: "express-mock",
    title: "Express Urban PDA Assessment",
    shortTitle: "Express Mock",
    badge: "ROUTE 12",
    difficulty: "Full Test",
    speedLimitLabel: "60 → 40 km/h",
    description:
      "Fast-paced urban PDA assessment starting from Victoria Ave: School Zone speed drop, clockwise roundabout, van merge, and Zebra Crossing finish.",
    checklist: [
      "Slow to <= 40 km/h before the School Zone",
      "Navigate clockwise roundabout smoothly",
      "Mirror -> Signal -> Head Check around van",
      "Yield at Zebra Crossing into Finish Bay",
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
