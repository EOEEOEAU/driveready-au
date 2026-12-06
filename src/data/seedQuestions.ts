import { Question } from "./states";
import { EXTRA_QUESTIONS } from "./extraQuestions";
import { QUESTION_BANK_PART_1 } from "./questionBankPart1";
import { QUESTION_BANK_PART_2 } from "./questionBankPart2";

const CORE_SEED_QUESTIONS: Question[] = [
  // =========================================================================
  // 1. INTERSECTIONS & GIVE WAY (6 questions — 4 with diagrams)
  // =========================================================================
  {
    id: "gw-001",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "At this unsigned T-intersection, Car A is on the terminating road turning right, and Car B is travelling straight along the continuing road. Who must give way?",
    options: [
      "Car A must give way to Car B",
      "Car B must give way to Car A because Car A is on the left",
      "Whichever vehicle arrived at the intersection second",
      "Car B must slow down and allow Car A to merge first",
    ],
    correctIndex: 0,
    explanation:
      "At a T-intersection, vehicles on the terminating road (the road that ends) must give way to all vehicles travelling along the continuing road, regardless of which direction they are turning.",
    handbookRef: "Australian Road Rules — Rule 73 (T-Intersections)",
    diagram: {
      type: "t-intersection",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "right" },
        { id: "b", label: "B", color: "#38BDF8", position: "west", action: "straight" },
      ],
    },
  },
  {
    id: "gw-002",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "At an uncontrolled four-way intersection with no signs or lights, Car A is going straight and Car B approaches from Car A's right going straight. Who goes first?",
    options: [
      "Car A goes first because it is travelling north",
      "Car B goes first — Car A must give way to the vehicle on its right",
      "Both cars must stop and wave each other through",
      "Car A goes first if it is travelling faster than Car B",
    ],
    correctIndex: 1,
    explanation:
      "At an uncontrolled four-way intersection without signs or traffic lights, you must give way to any vehicle approaching from your right.",
    handbookRef: "Australian Road Rules — Rule 72 (Give Way at an Intersection)",
    diagram: {
      type: "four-way",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "straight" },
        { id: "b", label: "B", color: "#FB7185", position: "east", action: "straight" },
      ],
    },
  },
  {
    id: "gw-003",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "At this four-way intersection with a green traffic light, Car A wants to turn right while oncoming Car B is travelling straight ahead. What must Car A do?",
    options: [
      "Turn quickly before Car B enters the intersection",
      "Give way to oncoming Car B before completing the right turn",
      "Sound the horn and proceed because Car A has a green light",
      "Wait behind the stop line until the light turns yellow",
    ],
    correctIndex: 1,
    explanation:
      "When turning right on a green circle (without a green right arrow), you must give way to all oncoming vehicles going straight or turning left, as well as pedestrians crossing the road you are entering.",
    handbookRef: "Australian Road Rules — Rule 62 (Giving Way When Turning at Traffic Lights)",
    diagram: {
      type: "four-way",
      sign: "TRAFFIC_LIGHT_GREEN",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "right" },
        { id: "b", label: "B", color: "#38BDF8", position: "north", action: "straight" },
      ],
    },
  },
  {
    id: "gw-004",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "Car A faces a STOP sign at this intersection while Car B is on the main road going straight. What is legally required of Car A?",
    options: [
      "Slow to 5 km/h and roll through if the road looks clear",
      "Come to a complete stop before the Stop line and give way to Car B",
      "Stop only if Car B is within 20 metres of the intersection",
      "Flash headlights to warn Car B before turning left",
    ],
    correctIndex: 1,
    explanation:
      "At a STOP sign, your wheels must come to a complete standstill before the solid white stop line, and you must give way to all traffic on the intersecting road. A rolling stop is an instant fail on Australian practical tests.",
    handbookRef: "Australian Road Rules — Rule 67 (Stopping & Giving Way at a Stop Sign)",
    diagram: {
      type: "t-intersection",
      sign: "STOP",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "left" },
        { id: "b", label: "B", color: "#A78BFA", position: "east", action: "straight" },
      ],
    },
  },
  {
    id: "gw-005",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are turning left at an intersection and an oncoming car is turning right into the same street. Both of you face a Give Way sign. Who must give way?",
    options: [
      "You must give way because they are turning right",
      "The oncoming right-turning car must give way to you",
      "Whoever has the larger vehicle has priority",
      "Neither vehicle has priority; you must merge side-by-side",
    ],
    correctIndex: 1,
    explanation:
      "When two opposing vehicles both face Give Way (or Stop) signs, the vehicle turning right must give way to the oncoming vehicle going straight or turning left (unless the left turn is via a slip lane).",
    handbookRef: "Australian Road Rules — Rule 69 & Rule 72",
    diagram: {
      type: "four-way",
      sign: "GIVE_WAY",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "left" },
        { id: "b", label: "B", color: "#34D399", position: "north", action: "right" },
      ],
    },
  },
  {
    id: "gw-006",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "You are exiting a shopping centre driveway onto a suburban street. A pedestrian is walking on the footpath and a car is approaching on the road. Who must you give way to?",
    options: [
      "Only vehicles on the road; pedestrians must wait for exiting cars",
      "Only pedestrians on the footpath",
      "Both the pedestrian on the footpath AND all vehicles on the road",
      "Only vehicles approaching from your right",
    ],
    correctIndex: 2,
    explanation:
      "When entering a road from a driveway, car park, or private property, you must give way to ALL pedestrians on the footpath/nature strip and ALL vehicles and cyclists travelling on the road in either direction.",
    handbookRef: "Australian Road Rules — Rule 74 (Giving Way When Entering a Road from a Road-Related Area)",
  },

  // =========================================================================
  // 2. ROUNDABOUTS & LANES (5 questions — 3 with diagrams)
  // =========================================================================
  {
    id: "rb-001",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "Car A is approaching a roundabout intending to go straight ahead. Car B is already inside the roundabout approaching from Car A's right. What must Car A do?",
    options: [
      "Enter immediately because Car A is going straight",
      "Give way to Car B before entering the roundabout",
      "Indicate left on approach and cut in front of Car B",
      "Drive anti-clockwise around the central island",
    ],
    correctIndex: 1,
    explanation:
      "In Australia, traffic circulates CLOCKWISE in a roundabout. You must always give way to any vehicle already inside the roundabout (approaching from your right).",
    handbookRef: "Australian Road Rules — Rule 114 (Giving Way When Entering a Roundabout)",
    diagram: {
      type: "roundabout",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "straight" },
        { id: "b", label: "B", color: "#FB7185", position: "east", action: "right" },
      ],
    },
  },
  {
    id: "rb-002",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "When travelling straight through a single-lane roundabout, how should you use your indicators?",
    options: [
      "Indicate right on approach, then left on exit",
      "Do not indicate on approach; indicate LEFT just before exiting if practicable",
      "Indicate left on approach and keep it on until exiting",
      "Indicators are never required at roundabouts",
    ],
    correctIndex: 1,
    explanation:
      "When going straight ahead at a roundabout, do not signal on approach, but you MUST signal LEFT as you pass the exit immediately before your intended exit (if practicable).",
    handbookRef: "Australian Road Rules — Rule 118 (Giving a Left Change of Direction Signal When Leaving a Roundabout)",
    diagram: {
      type: "roundabout",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "straight" },
      ],
    },
  },
  {
    id: "rb-003",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "On this multi-lane road, the marked left lane ends with a dashed line and Car A wants to move into Car B's lane. Who must give way?",
    options: [
      "Car B must give way because Car A is slightly ahead",
      "Car A must give way because it is crossing a marked lane line",
      "Both cars must stop and zip merge 50/50",
      "Car B must swerve right to let Car A enter",
    ],
    correctIndex: 1,
    explanation:
      "Whenever you cross a marked lane line (such as when a marked lane ends), you must give way to any vehicle already travelling in the lane you are entering. Zip-merge priority only applies when two lanes merge with NO marked lane line.",
    handbookRef: "Australian Road Rules — Rule 148 (Giving Way When Moving From One Marked Lane to Another)",
    diagram: {
      type: "multi-lane",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "right" },
        { id: "b", label: "B", color: "#38BDF8", position: "west", action: "straight" },
      ],
    },
  },
  {
    id: "rb-004",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "Two unmarked lines of traffic merge into one single lane (a zip merge with no broken lane line separating them). Car A's front bumper is ahead of Car B. Who has right of way?",
    options: [
      "Car B because it is in the right-hand lane",
      "Car A because its front is ahead of Car B",
      "Whichever driver activates their indicator first",
      "Car B because the right lane always has priority in Australia",
    ],
    correctIndex: 1,
    explanation:
      "In a zip merge (where two lines of traffic merge without crossing a marked lane line), you must give way to any vehicle that is ahead of your vehicle.",
    handbookRef: "Australian Road Rules — Rule 149 (Giving Way When Lines of Traffic Merge)",
  },
  {
    id: "rb-005",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "On a multi-lane road with a speed limit over 80 km/h (or where a 'Keep Left Unless Overtaking' sign is displayed), when may you drive in the right-hand lane?",
    options: [
      "Whenever you are travelling at the exact speed limit",
      "Only when overtaking, turning right, making a U-turn, avoiding an obstruction, or in congested traffic",
      "Whenever the left lane has rougher bitumen",
      "At all times on freeways",
    ],
    correctIndex: 1,
    explanation:
      "On multi-lane roads with speed limits over 80 km/h (or signed 'Keep Left Unless Overtaking'), you must stay out of the right lane unless overtaking, turning right, avoiding an obstacle, or driving in congested traffic.",
    handbookRef: "Australian Road Rules — Rule 130 (Keeping to the Left on a Multi-Lane Road)",
  },

  // =========================================================================
  // 3. SPEED LIMITS & SCHOOL ZONES (7 questions — State Overrides + 1 diagram)
  // =========================================================================
  {
    id: "sp-001",
    states: ["ALL"],
    excludedStates: ["NT"],
    category: "Speed Limits & School Zones",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "What is the default speed limit in a built-up area (street lights or buildings nearby) when no speed limit sign is posted?",
    options: ["40 km/h", "50 km/h", "60 km/h", "70 km/h"],
    correctIndex: 1,
    explanation:
      "Across WA, NSW, VIC, QLD, SA, TAS, and ACT, the default speed limit in a built-up area without posted signs is 50 km/h.",
    handbookRef: "Australian Road Rules — Rule 25 (Speed Limit Elsewhere)",
  },
  {
    id: "sp-002-nt",
    states: ["NT"],
    category: "Speed Limits & School Zones",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "In the Northern Territory, what is the default speed limit in a built-up area if no speed sign is posted?",
    options: ["50 km/h", "60 km/h", "70 km/h", "80 km/h"],
    correctIndex: 1,
    explanation:
      "Unique to Australia, the Northern Territory default speed limit in a built-up area is 60 km/h (all other Australian states and the ACT use 50 km/h).",
    handbookRef: "NT Road Users' Handbook — Default Speed Limits",
  },
  {
    id: "sp-003-wa",
    states: ["WA"],
    category: "Speed Limits & School Zones",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "In Western Australia, what speed limit and operating times apply to standard signed School Zones on school days?",
    options: [
      "40 km/h from 7:30–9:00 AM and 2:30–4:00 PM",
      "40 km/h from 8:00–9:30 AM and 2:30–4:00 PM",
      "25 km/h whenever children are present",
      "50 km/h from 7:00–9:00 AM and 2:00–4:00 PM",
    ],
    correctIndex: 0,
    explanation:
      "WA school zones enforce a 40 km/h speed limit on school days between 7:30–9:00 AM and 2:30–4:00 PM. You must be at or below 40 km/h BEFORE crossing the sign.",
    handbookRef: "WA Drive Safe Handbook — School Zones",
    diagram: {
      type: "multi-lane",
      sign: "SCHOOL_ZONE",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "straight" },
      ],
    },
  },
  {
    id: "sp-004-sa",
    states: ["SA"],
    category: "Speed Limits & School Zones",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "In South Australia, what speed limit applies in a signed School Zone when children are present?",
    options: ["40 km/h", "30 km/h", "25 km/h", "20 km/h"],
    correctIndex: 2,
    explanation:
      "South Australia enforces a strict 25 km/h speed limit in school zones whenever children are present (including walking on the footpath, crossing, or waiting for pickup).",
    handbookRef: "SA Driver's Handbook — School Zones (25 km/h)",
  },
  {
    id: "sp-005-nsw",
    states: ["NSW"],
    category: "Speed Limits & School Zones",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "In New South Wales, what are the standard operating hours for a 40 km/h School Zone on school days?",
    options: [
      "7:30–9:00 AM and 2:30–4:00 PM",
      "8:00–9:30 AM and 2:30–4:00 PM",
      "7:00–9:00 AM and 2:00–4:00 PM",
      "8:00 AM–4:00 PM continuously",
    ],
    correctIndex: 1,
    explanation:
      "Most NSW school zones operate at 40 km/h between 8:00–9:30 AM and 2:30–4:00 PM on gazetted school days (including pupil-free staff development days).",
    handbookRef: "NSW Road User Handbook — School Zones",
  },
  {
    id: "sp-006-qld",
    states: ["QLD"],
    category: "Speed Limits & School Zones",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "In Queensland, what are the standard operating times for most 40 km/h School Zones?",
    options: [
      "7:00–9:00 AM and 2:00–4:00 PM",
      "7:30–9:00 AM and 2:30–4:00 PM",
      "8:00–9:30 AM and 3:00–4:30 PM",
      "25 km/h whenever children are visible",
    ],
    correctIndex: 0,
    explanation:
      "Standard Queensland school zones operate at 40 km/h from 7:00–9:00 AM and 2:00–4:00 PM on school days (check signs for local variations).",
    handbookRef: "QLD Your Keys to Driving in Queensland — School Zones",
  },
  {
    id: "sp-007-vic",
    states: ["VIC"],
    category: "Speed Limits & School Zones",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "In Victoria, what speed limit applies during school zone hours on a high-speed road that normally has an 80 km/h or higher limit?",
    options: ["40 km/h", "50 km/h", "60 km/h", "70 km/h"],
    correctIndex: 2,
    explanation:
      "In Victoria, school zones drop to 40 km/h on most roads, but on roads with a normal speed limit of 80 km/h or higher, the school zone limit is 60 km/h.",
    handbookRef: "VicRoads Road to Solo Driving — School Speed Zones",
  },

  // =========================================================================
  // 4. TRAFFIC SIGNS & MARKINGS (4 questions — 1 with diagram)
  // =========================================================================
  {
    id: "ts-001",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "You are driving along a two-way road divided by double continuous (unbroken) white lines in the centre. When may you cross these lines?",
    options: [
      "To overtake a slow-moving truck if the road ahead is clear",
      "To enter or leave a driveway/property (or pass a cyclist safely where permitted by state law), never to overtake motor vehicles",
      "Whenever you are travelling under 60 km/h",
      "To perform a U-turn on a quiet suburban street",
    ],
    correctIndex: 1,
    explanation:
      "You must never cross double continuous lines to overtake another motor vehicle or perform a U-turn. You may only cross them to enter/leave a driveway or side road, or where state law allows safe clearance around a bicycle rider.",
    handbookRef: "Australian Road Rules — Rule 132 & Rule 134 (Dividing Lines)",
  },
  {
    id: "ts-002",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "A road has a broken white line on YOUR side and a continuous white line on the OTHER side of the centre dividing lines. What does this mean?",
    options: [
      "Neither direction may overtake",
      "You may cross the line to overtake if the road ahead is clear and safe",
      "Only oncoming vehicles may cross the line",
      "You must drive in the emergency lane",
    ],
    correctIndex: 1,
    explanation:
      "When the broken line is closest to your side of the road, you are permitted to cross the centre line to overtake—provided you have a clear view ahead and it is completely safe.",
    handbookRef: "Australian Road Rules — Rule 132 (Keeping to the Left of Dividing Lines)",
  },
  {
    id: "ts-003",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "What does a yellow diamond-shaped sign showing a black curved arrow with a speed figure (e.g., 45 km/h) underneath indicate?",
    options: [
      "A legally enforceable speed limit with cameras ahead",
      "A warning of a curve ahead and the recommended safe advisory speed in good conditions",
      "The minimum speed you must maintain through the corner",
      "A school zone starting in 45 metres",
    ],
    correctIndex: 1,
    explanation:
      "Yellow diamond signs are warning signs. An advisory speed plate underneath shows the maximum safe speed recommended for that bend in dry, ideal conditions.",
    handbookRef: "Australian Road Rules — Warning & Advisory Signs",
  },
  {
    id: "ts-004",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "What does a painted yellow unbroken line along the edge of the road (kerb) signify?",
    options: [
      "Loading zone for 15 minutes",
      "No Stopping at any time — you must not stop even briefly to drop off a passenger",
      "Clearway during peak hour only",
      "Taxi rank permitted after 6 PM",
    ],
    correctIndex: 1,
    explanation:
      "A continuous yellow edge line painted along the kerb means No Stopping at any time. Stopping even for a few seconds to pick up or drop off a passenger is illegal.",
    handbookRef: "Australian Road Rules — Rule 169 (No Stopping on a Road with a Yellow Edge Line)",
  },

  // =========================================================================
  // 5. TRAFFIC LIGHTS & CROSSINGS (5 questions — State Overrides + 2 diagrams)
  // =========================================================================
  {
    id: "tl-001",
    states: ["ALL"],
    excludedStates: ["VIC"],
    category: "Traffic Lights & Crossings",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "Are you allowed to make a U-turn at an intersection controlled by traffic lights when there are no U-turn signs posted?",
    options: [
      "Yes, whenever the green light is showing and no oncoming cars are close",
      "No — U-turns at traffic lights are illegal unless a 'U-Turn Permitted' sign is displayed",
      "Yes, as long as you give way to pedestrians",
      "Only between 7 PM and 7 AM",
    ],
    correctIndex: 1,
    explanation:
      "In WA, NSW, QLD, SA, TAS, ACT, and NT, making a U-turn at traffic lights is ILLEGAL unless a 'U-Turn Permitted' sign is specifically displayed. (Victoria is the only state with the opposite default rule.)",
    handbookRef: "Australian Road Rules — Rule 40 (Making a U-Turn at an Intersection with Traffic Lights)",
    diagram: {
      type: "four-way",
      sign: "TRAFFIC_LIGHT_GREEN",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "u-turn" },
      ],
    },
  },
  {
    id: "tl-002-vic",
    states: ["VIC"],
    category: "Traffic Lights & Crossings",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "In Victoria, are you permitted to make a U-turn at an intersection with traffic lights if there is NO sign prohibiting it?",
    options: [
      "No, U-turns are always banned at Victorian traffic lights",
      "Yes — in Victoria, U-turns at traffic lights are permitted unless a 'No U-Turn' sign is displayed (and you must give way to all traffic and pedestrians)",
      "Only if a green right-turn arrow is illuminated",
      "Only for full-licence holders, never learners",
    ],
    correctIndex: 1,
    explanation:
      "Unique to Victoria, you MAY make a U-turn at traffic lights unless a 'No U-Turn' (or 'No Right Turn') sign is displayed. You must always give way to all vehicles and pedestrians.",
    handbookRef: "VicRoads Road Safety Road Rules — Rule 40 (Victoria Variation)",
    diagram: {
      type: "four-way",
      sign: "NO_UTURN",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "u-turn" },
      ],
    },
  },
  {
    id: "tl-003-vic",
    states: ["VIC"],
    category: "Traffic Lights & Crossings",
    difficulty: 3,
    isCriticalFail: true,
    questionText:
      "In Melbourne (VIC), you approach an intersection signed for a mandatory Hook Turn. How must you execute the right turn?",
    options: [
      "Move into the right-hand tram lane and turn immediately on green",
      "Approach from the far-left lane, enter on green, wait at the far-left corner until the cross-street light turns green, then complete the turn",
      "Turn left first, then perform a U-turn",
      "Wait behind the stop line until all trams have passed",
    ],
    correctIndex: 1,
    explanation:
      "At a signed Hook Turn intersection in Victoria, stay in the far-left lane, signal right, enter the intersection on green, position near the left kerb clear of pedestrian crossings, and wait until the traffic lights on the road you are entering turn GREEN before completing your turn.",
    handbookRef: "VicRoads Road to Solo Driving — Hook Turns",
  },
  {
    id: "tl-004",
    states: ["ALL"],
    category: "Traffic Lights & Crossings",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "As you approach a green traffic light, it changes to solid YELLOW (amber). What must you do?",
    options: [
      "Accelerate quickly to beat the red light",
      "Stop safely before the stop line unless you are so close that stopping suddenly could cause a crash",
      "Continue through because yellow means the same as green",
      "Sound your horn and drive through slowly",
    ],
    correctIndex: 1,
    explanation:
      "A solid yellow light means STOP. You may only proceed through a yellow light if you are so close to the stop line that you cannot stop safely without risking a collision.",
    handbookRef: "Australian Road Rules — Rule 57 (Stopping for a Yellow Traffic Light)",
  },
  {
    id: "tl-005",
    states: ["ALL"],
    category: "Traffic Lights & Crossings",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "Traffic lights at a busy four-way intersection have completely failed (blacked out or flashing yellow). How must you treat the intersection?",
    options: [
      "Main road drivers proceed at normal speed without stopping",
      "Treat it as an uncontrolled intersection: slow down, give way to vehicles on your right, and give way when turning right to oncoming traffic",
      "Turn around and avoid the intersection",
      "First car to flash headlights gets priority",
    ],
    correctIndex: 1,
    explanation:
      "When traffic lights fail or flash yellow, standard uncontrolled intersection give-way rules apply: slow down carefully, give way to vehicles on your right, and give way to oncoming traffic if turning right.",
    handbookRef: "Australian Road Rules — Rule 63 (Giving Way at Traffic Lights Not Working)",
  },

  // =========================================================================
  // 6. ALCOHOL, DRUGS & FATIGUE (4 questions)
  // =========================================================================
  {
    id: "ad-001",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "What is the maximum legal Blood Alcohol Concentration (BAC) for a Learner (L-plate) driver anywhere in Australia?",
    options: ["0.05%", "0.02%", "0.00% (Zero alcohol)", "0.01%"],
    correctIndex: 2,
    explanation:
      "Every Australian state and territory enforces a strict 0.00% (zero) BAC limit for all Learner and Provisional (P1/P2) drivers.",
    handbookRef: "Australian Road Safety Laws — Zero BAC for Novice Drivers",
  },
  {
    id: "ad-002",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "On a long country highway drive, how often do Australian road authorities recommend taking a 15-minute rest break to prevent fatigue?",
    options: [
      "Every 4 hours",
      "Every 2 hours",
      "Only when you start yawning or drifting lanes",
      "Every 6 hours if drinking coffee",
    ],
    correctIndex: 1,
    explanation:
      "Take at least a 15-minute break every 2 hours on long drives. Coffee and loud music do not cure microsleeps — only real rest and sleep restore alertness.",
    handbookRef: "National Driver Fatigue Guidelines — Stop, Revive, Survive",
  },
  {
    id: "ad-003",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You had several alcoholic drinks at a party and want to drive home sooner. Which method genuinely speeds up lowering your Blood Alcohol Concentration (BAC)?",
    options: [
      "Drinking two strong black coffees",
      "Taking a cold shower and eating a heavy meal",
      "Nothing — only time allows your liver to break down alcohol",
      "Doing 20 minutes of vigorous exercise",
    ],
    correctIndex: 2,
    explanation:
      "Only TIME reduces your BAC. Coffee, cold showers, food, and exercise do not accelerate alcohol metabolism — a learner with 0.00% limit may still be over zero the morning after drinking.",
    handbookRef: "Australian Road User Handbook — Alcohol & Driving",
  },
  {
    id: "ad-004",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "Your doctor prescribes medication that carries a warning label stating it 'may cause drowsiness'. What should you do before driving?",
    options: [
      "Drive normally because it is a legal prescription",
      "Do not drive until you check with your doctor/pharmacist and are certain your driving is not impaired",
      "Drive only during daylight hours under 60 km/h",
      "Drink an energy drink to cancel out the drowsiness",
    ],
    correctIndex: 1,
    explanation:
      "Driving while impaired by prescription or over-the-counter medication is both dangerous and illegal. Always consult your doctor or pharmacist before driving on drowsy medication.",
    handbookRef: "Australian Road User Handbook — Medicines & Drugs",
  },

  // =========================================================================
  // 7. LICENSING & PENALTIES (5 questions — State Overrides)
  // =========================================================================
  {
    id: "lp-001-wa",
    states: ["WA", "SA"],
    category: "Licensing & Penalties",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "You are a Learner driver on a rural highway posted at 110 km/h. What is the maximum speed you are legally allowed to drive?",
    options: ["80 km/h", "90 km/h", "100 km/h", "110 km/h"],
    correctIndex: 2,
    explanation:
      "In WA and SA, Learner drivers are strictly capped at 100 km/h — even when the posted highway speed limit is 110 km/h.",
    handbookRef: "WA Drive Safe / SA Driver's Handbook — Learner Speed Limits",
  },
  {
    id: "lp-002-nsw",
    states: ["NSW", "TAS"],
    category: "Licensing & Penalties",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "As a Learner driver travelling on a 110 km/h motorway, what is your maximum legal speed limit?",
    options: ["80 km/h", "90 km/h", "100 km/h", "110 km/h"],
    correctIndex: 1,
    explanation:
      "In NSW (and Tasmania L1), Learner drivers must never exceed 90 km/h, regardless of a higher posted speed limit.",
    handbookRef: "NSW Road User Handbook / TAS Plates Plus — Learner Speed Cap",
  },
  {
    id: "lp-003-nt",
    states: ["NT"],
    category: "Licensing & Penalties",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "In the Northern Territory, what is the maximum speed a Learner driver may travel on an open 130 km/h highway?",
    options: ["80 km/h", "90 km/h", "100 km/h", "110 km/h"],
    correctIndex: 0,
    explanation:
      "Northern Territory Learner drivers are capped at a strict maximum of 80 km/h on all roads.",
    handbookRef: "NT Road Users' Handbook — Learner Licence Conditions",
  },
  {
    id: "lp-004",
    states: ["ALL"],
    category: "Licensing & Penalties",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "As a Learner driver stopped at a red traffic light, are you allowed to tap a navigation app or read a text message on a mounted phone?",
    options: [
      "Yes, because the vehicle is completely stationary",
      "No — Learner drivers are banned from using mobile phone functions (even hands-free or stopped in traffic)",
      "Yes, if the phone is in a commercial cradle",
      "Only if the supervising passenger gives verbal permission",
    ],
    correctIndex: 1,
    explanation:
      "Australian road laws impose a total ban on Learner drivers touching or operating mobile phones—including while stopped at traffic lights or stuck in traffic. Only the supervising passenger may handle devices.",
    handbookRef: "Australian Road Rules — Rule 300 (Mobile Phone Restrictions for Novice Drivers)",
  },
  {
    id: "lp-005",
    states: ["ALL"],
    category: "Licensing & Penalties",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "When must your yellow L-plates be displayed on the vehicle?",
    options: [
      "Only on main roads and during practical tests",
      "On both the front and rear exterior (or clearly visible as required by state) ONLY while a learner is driving — remove them when a full-licence driver drives",
      "Permanently taped inside tinted rear glass",
      "Only on the rear of the vehicle",
    ],
    correctIndex: 1,
    explanation:
      "L-plates must be clearly visible from both front and rear whenever a learner is driving, and removed when a non-learner drives the car.",
    handbookRef: "State Learner Licence Conditions — Displaying L-Plates",
  },

  // =========================================================================
  // 8. PEDESTRIANS & CYCLISTS (4 questions)
  // =========================================================================
  {
    id: "pc-001",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "What is the minimum legal lateral passing distance you must leave when overtaking a bicycle rider in a 60 km/h zone vs an 80 km/h zone?",
    options: [
      "0.5m at 60 km/h and 1.0m at 80 km/h",
      "1.0m at 60 km/h or less, and 1.5m when the speed limit is over 60 km/h",
      "1.5m at all speeds",
      "Whatever space fits inside your marked lane",
    ],
    correctIndex: 1,
    explanation:
      "Across Australia, drivers must leave at least 1 metre when passing a cyclist in zones up to 60 km/h, and at least 1.5 metres in zones over 60 km/h. You may briefly cross centre lines when safe to give this space.",
    handbookRef: "Australian Road Rules — Minimum Passing Distance for Bicycle Riders",
  },
  {
    id: "pc-002",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "You are turning left into a side street with no traffic lights or zebra crossing. A pedestrian is already crossing that side street. What must you do?",
    options: [
      "Continue turning because there is no marked pedestrian crossing",
      "Give way to the pedestrian and wait until they are safely clear of your path",
      "Tap your horn so the pedestrian hurries up",
      "Pass closely behind the pedestrian before they reach the kerb",
    ],
    correctIndex: 1,
    explanation:
      "Whenever you turn left or right at ANY intersection (with or without markings), you must give way to any pedestrian crossing the road you are entering.",
    handbookRef: "Australian Road Rules — Rule 72 & Rule 73 (Giving Way to Pedestrians When Turning)",
  },
  {
    id: "pc-003",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are approaching a marked zebra (pedestrian) crossing where a car in the adjacent lane has stopped, blocking your view of the crossing. What must you do?",
    options: [
      "Proceed at 30 km/h while scanning carefully",
      "Do NOT overtake the stopped vehicle — stop beside/behind it and ensure the crossing is completely clear",
      "Flash headlights and pass in the right lane",
      "Only stop if you see a pedestrian step in front of your bonnet",
    ],
    correctIndex: 1,
    explanation:
      "It is strictly illegal and extremely dangerous to overtake any vehicle that has stopped or is slowing down at a pedestrian or children's crossing.",
    handbookRef: "Australian Road Rules — Rule 82 (Overtaking or Passing a Vehicle at a Children's/Pedestrian Crossing)",
  },
  {
    id: "pc-004",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "At a Children's Crossing (orange flags displayed), when may you proceed after stopping for children?",
    options: [
      "As soon as the children pass the front of your car",
      "Only after ALL pedestrians (and the crossing supervisor) have completely left the crossing",
      "Once the children reach the halfway island",
      "Whenever the cars behind you start honking",
    ],
    correctIndex: 1,
    explanation:
      "At a Children's Crossing when flags are displayed, you must stop before the stop line and remain stationary until EVERY pedestrian has completely stepped off the crossing onto the footpath.",
    handbookRef: "Australian Road Rules — Rule 80 (Stopping at a Children's Crossing)",
  },

  // =========================================================================
  // 9. DEFENSIVE DRIVING (4 questions)
  // =========================================================================
  {
    id: "dd-001",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "In dry, good driving conditions, what is the minimum safe following distance (time gap) behind the vehicle in front of you?",
    options: [
      "1 second",
      "At least 2 to 3 seconds (increasing to 4+ seconds in wet or poor conditions)",
      "One car length regardless of speed",
      "5 metres at 60 km/h",
    ],
    correctIndex: 1,
    explanation:
      "Use the 2-to-3 second rule in dry conditions (pick a fixed landmark; when the car ahead passes it, count 'one thousand and one, one thousand and two...'). Double it to 4+ seconds in rain, fog, or at night.",
    handbookRef: "Australian Road Rules — Rule 126 (Keeping a Safe Distance Behind Vehicles)",
  },
  {
    id: "dd-002",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "Before changing lanes on a multi-lane road, what is the exact safe observation sequence assessed in a Practical Driving Assessment?",
    options: [
      "Signal -> Steer -> Check Mirrors",
      "Mirrors -> Signal (at least 3 seconds) -> Shoulder Head Check -> Move when clear",
      "Head Check -> Brake hard -> Signal -> Move",
      "Check side mirror only, then move quickly",
    ],
    correctIndex: 1,
    explanation:
      "Mirrors alone leave dangerous blind spots where cyclists and cars hide. Always check Mirrors first, activate your Indicator early, perform a quick Shoulder Head Check toward the target lane, then move smoothly.",
    handbookRef: "WA PDA Assessor Guide / National Safe Driving Routine",
  },
  {
    id: "dd-003",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "You are driving at night with high-beam headlights on. At what distance must you dip your headlights to low beam for an oncoming vehicle or a vehicle you are following?",
    options: [
      "Within 50 metres",
      "Within 200 metres of an oncoming vehicle OR within 200 metres behind another vehicle",
      "Only when the other driver flashes their lights",
      "Within 500 metres",
    ],
    correctIndex: 1,
    explanation:
      "You must dip your high-beam headlights to low beam when within 200 metres of an oncoming vehicle, or when driving within 200 metres behind another vehicle.",
    handbookRef: "Australian Road Rules — Rule 218 (Using Headlights on High-Beam)",
  },
  {
    id: "dd-004",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "Your vehicle begins to aquaplane (hydroplane) across standing water during heavy rain. What is the safest immediate action?",
    options: [
      "Slam the brakes firmly and steer sharply toward the kerb",
      "Ease off the accelerator gently, keep the steering wheel straight, and avoid harsh braking until tyres regain grip",
      "Accelerate to push water out from under the tyres",
      "Pull up the handbrake immediately",
    ],
    correctIndex: 1,
    explanation:
      "During aquaplaning, your tyres ride on a film of water with zero traction. Ease smoothly off the accelerator, hold the steering steady in your direction of travel, and avoid sudden braking or steering until grip returns.",
    handbookRef: "Australian Road User Handbook — Wet Weather & Aquaplaning",
  },

  // =========================================================================
  // 10. PARKING & SAFETY (4 questions)
  // =========================================================================
  {
    id: "ps-001",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "How close to an intersection WITHOUT traffic lights are you legally allowed to park (unless signed otherwise)?",
    options: [
      "Within 3 metres",
      "No closer than 10 metres from the intersection",
      "No closer than 20 metres",
      "Right up to the corner kerb",
    ],
    correctIndex: 1,
    explanation:
      "You must not stop or park within 10 metres of an intersection without traffic lights, or within 20 metres of an intersection with traffic lights (unless a sign states otherwise).",
    handbookRef: "Australian Road Rules — Rule 170 (Stopping in or Near an Intersection)",
  },
  {
    id: "ps-002",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "When parking parallel to the kerb on a two-way street, how must your vehicle be positioned?",
    options: [
      "Facing either direction as long as wheels touch the kerb",
      "Facing the same direction as traffic in your lane, as close as practicable to the left kerb, and leaving at least 3 metres beside any continuous dividing line",
      "With two wheels resting on the footpath to save road space",
      "At least 1 metre away from the kerb",
    ],
    correctIndex: 1,
    explanation:
      "Parallel-parked vehicles on two-way roads must face the direction of travel on the left side of the road, parallel and close to the kerb, leaving at least 3 metres of clear road beside any continuous centre line.",
    handbookRef: "Australian Road Rules — Rule 208 (Parallel Parking on a Road)",
  },
  {
    id: "ps-003",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "Who is legally responsible for ensuring every passenger inside your vehicle (including adults in the back seat) is wearing a properly fastened seatbelt?",
    options: [
      "Each adult passenger is solely responsible for themselves",
      "The driver is legally responsible for ensuring all passengers wear seatbelts or approved child restraints",
      "Only the supervising passenger",
      "Only passengers under 16 years old",
    ],
    correctIndex: 1,
    explanation:
      "In Australia, the driver can be fined and lose demerit points for EVERY unrestrained passenger in the car — regardless of the passenger's age.",
    handbookRef: "Australian Road Rules — Rule 265 & Rule 266 (Wearing of Seatbelts by Passengers)",
  },
  {
    id: "ps-004",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are stopped at the kerb and about to open your driver's side door onto a street with a bicycle lane. What is the best practice?",
    options: [
      "Open the door quickly so cyclists see it early",
      "Use the 'Dutch Reach' (open with your far hand) to naturally turn your body and check mirrors + blind spot for approaching cyclists and cars",
      "Turn on hazard lights and swing the door wide",
      "Check the rear-view mirror only",
    ],
    correctIndex: 1,
    explanation:
      "Causing a hazard by opening a car door into traffic or a cyclist ('dooring') is a serious offence. Reaching with your far hand (the Dutch Reach) forces a shoulder check into your blind spot before the door opens.",
    handbookRef: "Australian Road Rules — Rule 269 (Opening Doors and Getting Out of a Vehicle)",
  },
];

export const SEED_QUESTIONS: Question[] = [
  ...CORE_SEED_QUESTIONS,
  ...EXTRA_QUESTIONS,
  ...QUESTION_BANK_PART_1,
  ...QUESTION_BANK_PART_2,
];
