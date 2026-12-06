import { Question } from "./states";

/**
 * Question Bank Part 1 — 60 New Unique Australian Road-Rule Questions
 * Categories 1 to 5 (12 questions each):
 *   1. Intersections & Give Way
 *   2. Roundabouts & Lanes
 *   3. Speed Limits & School Zones
 *   4. Traffic Signs & Markings
 *   5. Traffic Lights & Crossings
 */
export const QUESTION_BANK_PART_1: Question[] = [
  // =========================================================================
  // 1. INTERSECTIONS & GIVE WAY (+12)
  // =========================================================================
  {
    id: "gw-101",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are making a U-turn on a suburban street with a broken centre line. An oncoming car is approaching and a pedestrian is crossing nearby. Who must you give way to?",
    options: [
      "Only oncoming vehicles travelling over 50 km/h",
      "ALL vehicles and ALL pedestrians — a U-turning driver never has right of way",
      "Only vehicles approaching from your right",
      "Nobody once you activate your right indicator",
    ],
    correctIndex: 1,
    explanation:
      "When making a U-turn anywhere in Australia, you must give way to EVERY vehicle and pedestrian without exception.",
    handbookRef: "Australian Road Rules — Rule 38 (Giving Way When Making a U-Turn)",
  },
  {
    id: "gw-102",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "At an uncontrolled crossroad, Car A is turning left and Car B approaches from Car A's RIGHT going straight. Who must give way?",
    options: [
      "Car A must give way to Car B approaching from the right",
      "Car B must give way because Car A is turning left",
      "Whichever car is in the smaller lane",
      "Both cars proceed simultaneously",
    ],
    correctIndex: 0,
    explanation:
      "At an unsigned four-way intersection, you must give way to any vehicle approaching from your right regardless of whether you are going straight or turning left.",
    handbookRef: "Australian Road Rules — Rule 72 (Give Way to the Right)",
    diagram: {
      type: "four-way",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "left" },
        { id: "b", label: "B", color: "#FB7185", position: "east", action: "straight" },
      ],
    },
  },
  {
    id: "gw-103",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are on the continuing road at a modified T-intersection where painted white lines clearly curve the main continuing road around a corner, and a side road meets it with a Give Way line. Who has priority?",
    options: [
      "Traffic following the painted continuing road around the bend",
      "Traffic entering straight from the side road across the Give Way line",
      "Vehicles always travelling straight regardless of road markings",
      "Whoever arrives at the Give Way line first",
    ],
    correctIndex: 0,
    explanation:
      "At a modified T-intersection, the painted dividing lines and Give Way/Stop signs define the continuing road — vehicles crossing the holding line must give way to traffic following the continuing road.",
    handbookRef: "Australian Road Rules — Rule 73 (Modified T-Intersections)",
  },
  {
    id: "gw-104",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are turning right into a driveway across an oncoming lane and a footpath. Who must you give way to?",
    options: [
      "Only oncoming motor vehicles",
      "All oncoming vehicles, cyclists in bike lanes, AND pedestrians walking on the footpath",
      "Only pedestrians stepping onto the bitumen",
      "No one if your right indicator has flashed 3 times",
    ],
    correctIndex: 1,
    explanation:
      "Turning into a property or driveway requires giving way to all oncoming traffic, cyclists, and any pedestrian travelling along the footpath or nature strip.",
    handbookRef: "Australian Road Rules — Rule 75 (Giving Way When Entering a Road-Related Area)",
  },
  {
    id: "gw-105",
    states: ["VIC", "SA", "NSW", "QLD"],
    category: "Intersections & Give Way",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "A light rail vehicle / tram is travelling in the middle of the road and stops at a kerbside tram stop without a safety zone barrier while its doors open for passengers. What must you do?",
    options: [
      "Pass slowly at 20 km/h on the left",
      "Stop behind the rear of the tram and remain stationary until the doors close and all passengers have safely cleared the road",
      "Overtake the tram on its right side",
      "Sound your horn so passengers wait on the kerb",
    ],
    correctIndex: 1,
    explanation:
      "Never drive past a stopped tram with open doors where passengers board directly from the road — stop behind the rear doors until doors close and the road is clear of pedestrians.",
    handbookRef: "Australian Road Rules — Rule 164 (Stopping Beside a Stopping Tram)",
  },
  {
    id: "gw-106",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "Car A faces a STOP sign and Car B on the opposite side of the same four-way intersection faces a GIVE WAY sign. Car A wants to go straight and Car B wants to turn right. Who goes first?",
    options: [
      "Car B goes first because Give Way outranks Stop",
      "Car A goes first once it has come to a complete stop — turning right (Car B) must give way to oncoming straight traffic (Car A)",
      "Whichever driver flashes headlights first",
      "Car B goes first if it did not have to stop",
    ],
    correctIndex: 1,
    explanation:
      "Stop and Give Way signs have equal give-way priority relative to each other once Car A completes its legal full stop; standard turning rules then require right-turning Car B to give way to oncoming straight Car A.",
    handbookRef: "Australian Road Rules — Rule 67 & Rule 69",
    diagram: {
      type: "four-way",
      sign: "STOP",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "straight" },
        { id: "b", label: "B", color: "#38BDF8", position: "north", action: "right" },
      ],
    },
  },
  {
    id: "gw-107",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "You approach a one-lane wooden bridge marked with a 'GIVE WAY' sign facing your direction while an oncoming car is already driving onto the bridge. What must you do?",
    options: [
      "Accelerate quickly to reach the middle first",
      "Stop before the bridge and give way until the oncoming vehicle has completely crossed",
      "Drive onto the bridge and reverse if needed",
      "Flash high beams so the oncoming car backs up",
    ],
    correctIndex: 1,
    explanation:
      "When a Give Way sign applies at a narrow one-lane bridge or road narrowing, you must stop clear of the bridge and yield to all oncoming vehicles on or approaching the bridge.",
    handbookRef: "Australian Road Rules — Rule 70 (Giving Way at a Give Way Sign on a Bridge)",
  },
  {
    id: "gw-108",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are stopped behind another car at a STOP sign. The car in front stops, moves off, and clears the intersection. What must YOU do?",
    options: [
      "Follow directly behind it without stopping again since you already stopped once",
      "Move forward to the Stop line, come to your OWN complete wheel stop, check all directions, and proceed only when safe",
      "Roll slowly over the line at 5 km/h",
      "Sound your horn and turn left quickly",
    ],
    correctIndex: 1,
    explanation:
      "Stopping behind another vehicle does NOT count as stopping at the Stop line — every individual driver must pull up to the line and make their own full standstill stop.",
    handbookRef: "Australian Road Rules — Rule 67 (Individual Full Stop Requirement)",
  },
  {
    id: "gw-109",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "At an unsigned T-intersection, Car A is on the terminating road turning left and Car B is on the continuing road travelling from Car A's left toward the right. Who must give way?",
    options: [
      "Car A must give way to Car B",
      "Car B must give way because it is on Car A's left",
      "Car A goes first if turning left tightly",
      "Neither car needs to slow down",
    ],
    correctIndex: 0,
    explanation:
      "At a T-intersection, a vehicle on the terminating road must give way to traffic on the continuing road coming from BOTH left and right.",
    handbookRef: "Australian Road Rules — Rule 73 (T-Intersections)",
    diagram: {
      type: "t-intersection",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "left" },
        { id: "b", label: "B", color: "#34D399", position: "west", action: "straight" },
      ],
    },
  },
  {
    id: "gw-110",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are reversing out of a 90-degree shopping centre car park bay into a car park aisle while another car is driving down the aisle. Who must give way?",
    options: [
      "The moving car in the aisle must stop for reversing cars",
      "You (the reversing driver) must give way to all vehicles and pedestrians moving along the aisle",
      "Whoever has hazard lights on",
      "The driver on the left",
    ],
    correctIndex: 1,
    explanation:
      "A driver reversing out of a parking space must always give way to passing vehicles, trolleys, and pedestrians, and only reverse as far as is safe and reasonable.",
    handbookRef: "Australian Road Rules — Rule 296 (Driving a Vehicle in Reverse)",
  },
  {
    id: "gw-111",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are turning left from a multi-lane road onto another multi-lane road. Unless road markings show otherwise, which lane must you turn FROM and turn INTO?",
    options: [
      "From the left lane into the far-right lane",
      "As close as practicable to the far-left kerb from the left lane, staying in the left lane unless marked otherwise",
      "From the middle lane into any open lane",
      "Wide across both lanes to maintain speed",
    ],
    correctIndex: 1,
    explanation:
      "Standard left turns must start from as close as practicable to the left side of the road and stay tight to the left lane unless painted turn arrows direct otherwise.",
    handbookRef: "Australian Road Rules — Rule 27 & Rule 28 (Starting a Left Turn)",
  },
  {
    id: "gw-112",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 3,
    isCriticalFail: true,
    questionText:
      "At an unsigned four-way intersection, Car A (south) wants to turn right, and Car B (east, on Car A's right) wants to turn right too. Who has priority?",
    options: [
      "Car A goes first",
      "Car B goes first because Car B is approaching from Car A's right",
      "Both cars turn together around each other",
      "Car A goes first if it signals earlier",
    ],
    correctIndex: 1,
    explanation:
      "Even when both vehicles are turning, at an uncontrolled crossroad Car A must give way to Car B approaching from Car A's right.",
    handbookRef: "Australian Road Rules — Rule 72",
    diagram: {
      type: "four-way",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "right" },
        { id: "b", label: "B", color: "#A78BFA", position: "east", action: "right" },
      ],
    },
  },

  // =========================================================================
  // 2. ROUNDABOUTS & LANES (+12)
  // =========================================================================
  {
    id: "rb-101",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "You want to turn LEFT (first exit) at a roundabout. How should you use your indicators?",
    options: [
      "Do not indicate at all",
      "Indicate LEFT as you approach and keep the left indicator on until you have exited the roundabout",
      "Indicate right on approach, then left inside",
      "Flash hazard lights on approach",
    ],
    correctIndex: 1,
    explanation:
      "When taking the first exit (turning left) at a roundabout, activate your LEFT indicator before entering and keep it on until you have completely exited.",
    handbookRef: "Australian Road Rules — Rule 112 (Giving a Left Change of Direction Signal Entering a Roundabout)",
    diagram: {
      type: "roundabout",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "left" },
      ],
    },
  },
  {
    id: "rb-102",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "Can you legally make a U-turn around a roundabout in Australia?",
    options: [
      "No, U-turns at roundabouts are always illegal",
      "Yes — enter from the right lane (on multi-lane roundabouts), indicate RIGHT on approach, circulate clockwise all the way around, and indicate LEFT before exiting",
      "Only from the left-hand lane",
      "Only if there is a 'U-Turn Permitted' sign",
    ],
    correctIndex: 1,
    explanation:
      "Roundabouts are specifically designed to allow safe U-turns (unless signed otherwise): approach in the right lane with right indicator on, give way to circulating traffic, and signal left before exiting.",
    handbookRef: "Australian Road Rules — Rule 111 & Rule 113 (Full Turn at a Roundabout)",
  },
  {
    id: "rb-103",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are driving inside a two-lane roundabout in the INNER (right) lane and want to exit, while a car is travelling beside you in the OUTER (left) lane continuing around the roundabout. What must you do?",
    options: [
      "Cut across in front of the outer-lane car because inner lane has priority",
      "Give way / check mirrors & left blind spot — never cut across a vehicle in the left lane; if blocked, stay in the inner lane and go around again safely",
      "Sound your horn and force them to brake",
      "Stop dead inside the roundabout immediately",
    ],
    correctIndex: 1,
    explanation:
      "Changing lanes or exiting across another lane inside a multi-lane roundabout requires giving way to vehicles already in that lane. If it is unsafe to exit, safely complete another circuit.",
    handbookRef: "Australian Road Rules — Rule 116 & Rule 148 (Multi-Lane Roundabout Lane Discipline)",
  },
  {
    id: "rb-104",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "When may you legally overtake another vehicle on its LEFT side in Australia?",
    options: [
      "Never under any circumstances",
      "On a multi-lane road, OR when the vehicle ahead is stopped/signalling to turn right (or making a U-turn) and there is safe marked road space on the left",
      "By driving along the gravel nature strip",
      "Whenever you are in a hurry in a 50 km/h zone",
    ],
    correctIndex: 1,
    explanation:
      "Overtaking on the left is permitted on multi-lane roads (in a marked lane) or when passing a vehicle waiting to turn right / make a U-turn, provided it is safe and you stay on the road surface.",
    handbookRef: "Australian Road Rules — Rule 141 (No Overtaking to the Left of a Vehicle — Exceptions)",
  },
  {
    id: "rb-105",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "A cyclist is already riding around the outside of a roundabout when you reach the Give Way line. What must you do?",
    options: [
      "Enter ahead of the cyclist because cars travel faster",
      "Give way to the cyclist just like any other vehicle already inside the roundabout",
      "Squeeze beside the cyclist in the same single lane",
      "Honk so the cyclist dismounts",
    ],
    correctIndex: 1,
    explanation:
      "Bicycles are legal vehicles on the road. You must always give way to any cyclist already circulating in a roundabout.",
    handbookRef: "Australian Road Rules — Rule 114 & Rule 119",
  },
  {
    id: "rb-106",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "What does a painted arrow on your lane pointing ONLY LEFT mean as you approach an intersection or roundabout?",
    options: [
      "Left turn is recommended, but you may still go straight",
      "You MUST turn left only — going straight or right from a left-only lane is illegal",
      "Only buses must turn left",
      "You may go straight if you indicate right",
    ],
    correctIndex: 1,
    explanation:
      "Lane direction arrows are legally binding regulatory markings. If you accidentally enter a left-turn-only lane, safely follow the arrow and reroute rather than swerving illegally across traffic.",
    handbookRef: "Australian Road Rules — Rule 92 (Traffic Lane Arrows)",
  },
  {
    id: "rb-107",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "On a highway with no marked lanes and a 100 km/h speed limit, where must you position your vehicle?",
    options: [
      "In the centre of the bitumen to avoid potholes",
      "As near as practicable to the far-LEFT side of the road",
      "Straddling the centre line until oncoming headlights appear",
      "On the unsealed shoulder at all times",
    ],
    correctIndex: 1,
    explanation:
      "On an unmarked single-carriageway road, Australian road rules require driving as near as practicable to the far-left side of the road.",
    handbookRef: "Australian Road Rules — Rule 129 (Keeping to the Far Left Side of a Road)",
  },
  {
    id: "rb-108",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are entering a freeway from an on-ramp (acceleration lane). What is the safest, PDA-compliant merging technique?",
    options: [
      "Stop at the top of the on-ramp and wait for completely empty lanes",
      "Accelerate along the ramp to match freeway traffic speed (within your L-max limit), signal early, check mirrors & blind spot, and merge smoothly into a safe gap",
      "Merge immediately at 50 km/h across the solid painted gore area",
      "Expect freeway cars to slam their brakes for you",
    ],
    correctIndex: 1,
    explanation:
      "Use the full acceleration lane to match traffic speed smoothly (respecting state L-max caps), signal right early, perform a shoulder Head Check, and give way to vehicles already on the freeway when crossing a marked merge line.",
    handbookRef: "Australian Freeway Driving Guide — Merging Safely",
  },
  {
    id: "rb-109",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "When may you drive inside a marked Bicycle Lane painted along the left edge of the road?",
    options: [
      "Whenever traffic in the main lane is slow",
      "For up to 50 metres ONLY when necessary to turn left, enter/leave a driveway, park legally, or pass a vehicle turning right — and you must always give way to cyclists",
      "At any time after 6 PM",
      "For up to 500 metres when overtaking",
    ],
    correctIndex: 1,
    explanation:
      "Motorists may only enter a marked bicycle lane for up to 50 metres to turn, park, enter a driveway, or avoid an obstacle, and must ALWAYS give way to cyclists in that lane.",
    handbookRef: "Australian Road Rules — Rule 153 & Rule 158 (Bicycle Lanes)",
  },
  {
    id: "rb-110",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are driving on a two-way road and another driver begins overtaking you on the right. What must you do?",
    options: [
      "Speed up slightly to test if they have enough power",
      "Do NOT increase your speed — stay left and let them complete the overtake safely",
      "Move right toward the centre line",
      "Flash your high beams repeatedly",
    ],
    correctIndex: 1,
    explanation:
      "Speeding up while another vehicle is overtaking you is illegal and extremely dangerous. Maintain a steady speed or ease off slightly and keep left.",
    handbookRef: "Australian Road Rules — Rule 145 (Driver Being Overtaken Not to Increase Speed)",
  },
  {
    id: "rb-111",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "Are you allowed to overtake a vehicle approaching the crest of a hill or a blind curve on a two-way single-lane road?",
    options: [
      "Yes, if you sound your horn first",
      "No — you must NEVER overtake unless you have a clear, unobstructed view of approaching traffic for the entire overtaking distance",
      "Yes, if the car ahead is travelling under 60 km/h",
      "Only during daytime",
    ],
    correctIndex: 1,
    explanation:
      "Overtaking near crests, blind bends, intersections, or pedestrian crossings where you cannot see oncoming traffic clearly is illegal and a leading cause of head-on crashes.",
    handbookRef: "Australian Road Rules — Rule 140 (No Overtaking Unless Safe to Do So)",
  },
  {
    id: "rb-112",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "How long before changing lanes or pulling away from the kerb must you give a clear change-of-direction signal?",
    options: [
      "1 blink is enough once you begin steering",
      "Long enough to give sufficient warning to other road users (and at least 5 seconds when pulling out from a stationary parked position at the kerb!)",
      "Signals are optional when no cars are directly behind you",
      "Only after your front wheel crosses the lane line",
    ],
    correctIndex: 1,
    explanation:
      "Under Australian Road Rules, you must signal for at least 5 seconds before pulling out from a stationary kerbside position, and early enough before any turn or lane change so surrounding drivers can react safely.",
    handbookRef: "Australian Road Rules — Rule 46 & Rule 48 (5-Second Stationary Pull-Out Signal)",
  },

  // =========================================================================
  // 3. SPEED LIMITS & SCHOOL ZONES (+12)
  // =========================================================================
  {
    id: "sp-101",
    states: ["ALL"],
    excludedStates: ["WA", "NT"],
    category: "Speed Limits & School Zones",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "What is the default speed limit on an unsigned rural / open road outside a built-up area in NSW, VIC, QLD, SA, TAS, and ACT?",
    options: ["80 km/h", "90 km/h", "100 km/h", "110 km/h"],
    correctIndex: 2,
    explanation:
      "Outside built-up areas where no speed limit sign is posted, the default speed limit is 100 km/h in NSW, VIC, QLD, SA, TAS, and ACT (and 110 km/h in WA and NT — always subject to Learner max speed caps!).",
    handbookRef: "Australian Road Rules — Rule 25 (Default Non-Built-Up Speed Limit)",
  },
  {
    id: "sp-102-wa",
    states: ["WA", "NT"],
    category: "Speed Limits & School Zones",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "What is the default open-road speed limit outside a built-up area in WA and NT when no speed sign is posted (for full-licence drivers)?",
    options: ["90 km/h", "100 km/h", "110 km/h", "130 km/h"],
    correctIndex: 2,
    explanation:
      "In WA and NT, the default rural open-road speed limit is 110 km/h (though WA Learners remain capped at 100 km/h and NT Learners at 80 km/h!).",
    handbookRef: "WA Drive Safe / NT Road Users' Handbook — Default Rural Speed Limit",
  },
  {
    id: "sp-103",
    states: ["ALL"],
    category: "Speed Limits & School Zones",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "If heavy rain and spray reduce visibility to 40 metres on a 100 km/h motorway, what speed should you drive?",
    options: [
      "100 km/h so you do not slow traffic down",
      "Significantly slower than 100 km/h — a speed limit is a MAXIMUM for ideal conditions, never a target in poor weather",
      "95 km/h with hazard lights flashing",
      "Stop in the middle lane",
    ],
    correctIndex: 1,
    explanation:
      "Posted speed limits are maximum limits for dry, clear conditions. In heavy rain, fog, or poor visibility you must reduce speed so you can stop safely within the distance you can see clearly.",
    handbookRef: "Australian Road User Handbook — Driving to Conditions",
  },
  {
    id: "sp-104",
    states: ["ALL"],
    category: "Speed Limits & School Zones",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "Approximately how much does your stopping distance increase if you double your driving speed from 40 km/h to 80 km/h?",
    options: [
      "It stays roughly the same with modern ABS brakes",
      "Braking distance increases roughly FOUR times (4x) — doubling speed quadruples kinetic energy",
      "It increases by only 25%",
      "It doubles exactly",
    ],
    correctIndex: 1,
    explanation:
      "Because kinetic energy scales with the square of speed (v²), doubling your speed quadruples your braking distance — which is why 40 km/h school zones save lives.",
    handbookRef: "Australian Road Safety Physics — Speed & Stopping Distance",
  },
  {
    id: "sp-105",
    states: ["ALL"],
    category: "Speed Limits & School Zones",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "On an Australian Practical Driving Assessment (PDA), what happens if you consistently drive 15–20 km/h BELOW the posted speed limit on a clear, dry road with no hazards?",
    options: [
      "You receive bonus safety points",
      "You can fail or lose Flow / Progress marks for unnecessarily obstructing traffic and creating frustration behind you",
      "Nothing — driving 30 km/h in a 60 km/h zone is preferred",
      "The assessor asks you to turn hazard lights on",
    ],
    correctIndex: 1,
    explanation:
      "Assessors grade 'Flow' and 'Progress' — driving unduly slowly without a safety reason holds up traffic and encourages dangerous overtaking. Aim smoothly near (never over!) the safe limit.",
    handbookRef: "WA DoT PDA / State Practical Assessment Standards — Flow & Speed Management",
  },
  {
    id: "sp-106",
    states: ["ALL"],
    category: "Speed Limits & School Zones",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "You are driving past a primary school on a Monday that happens to be a pupil-free staff development day (still inside gazetted school term). Do NSW/WA/QLD school zone speed limits apply?",
    options: [
      "No, only when you physically spot children outside",
      "Yes — school zone times apply on ALL gazetted school days including pupil-free days",
      "Only during afternoon hours",
      "Only if flashing lights are fitted",
    ],
    correctIndex: 1,
    explanation:
      "Gazetted school days include pupil-free days and end-of-term days — always obey signed school zone times unless it is an official public holiday or school holiday break.",
    handbookRef: "State Road Authorities — School Zone Operating Days",
  },
  {
    id: "sp-107",
    states: ["ALL"],
    category: "Speed Limits & School Zones",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "What does a circular white sign with a red ring showing '40' inside an electronic overhead motorway gantry mean?",
    options: [
      "An optional advisory speed",
      "A legally enforceable variable speed limit — speed cameras enforce the electronic limit immediately",
      "The road ahead is closed",
      "Minimum speed allowed",
    ],
    correctIndex: 1,
    explanation:
      "Variable electronic speed signs with a red ring are legally enforceable regulatory speed limits used for congestion, incidents, or roadworks.",
    handbookRef: "Australian Road Rules — Variable Speed Limit Signs",
  },
  {
    id: "sp-108",
    states: ["ALL"],
    category: "Speed Limits & School Zones",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "You are travelling in a 60 km/h zone and see an '80' speed limit sign 100 metres ahead. When may you legally accelerate above 60 km/h?",
    options: [
      "As soon as you can read the '80' sign ahead",
      "ONLY once your vehicle has physically passed the '80' sign",
      "50 metres before the sign",
      "Immediately if no cars are in front",
    ],
    correctIndex: 1,
    explanation:
      "Higher speed limits only begin AFTER you pass the sign; accelerating early before reaching the sign is speeding.",
    handbookRef: "Australian Road Rules — Rule 21",
  },
  {
    id: "sp-109-tas",
    states: ["TAS"],
    category: "Speed Limits & School Zones",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "In Tasmania, what is the maximum speed limit for an L1 Learner driver on a 110 km/h highway?",
    options: ["80 km/h", "90 km/h", "100 km/h", "110 km/h"],
    correctIndex: 1,
    explanation:
      "Tasmanian L1 Learner drivers are restricted to a maximum speed of 90 km/h (increasing to 100 km/h at L2).",
    handbookRef: "Tasmania Plates Plus — Learner Speed Limits",
  },
  {
    id: "sp-110",
    states: ["ALL"],
    category: "Speed Limits & School Zones",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "How does a 5 km/h increase in impact speed (e.g., 65 km/h instead of 60 km/h) affect the risk of a fatal crash in an urban 60 km/h zone?",
    options: [
      "Virtually zero difference",
      "It roughly DOUBLES the risk of a casualty or fatal crash",
      "It increases risk by less than 2%",
      "It only matters above 100 km/h",
    ],
    correctIndex: 1,
    explanation:
      "Australian road safety research shows travelling just 5 km/h over a 60 km/h urban speed limit roughly doubles the risk of a serious casualty crash.",
    handbookRef: "National Road Safety Strategy — Low-Level Speeding",
  },
  {
    id: "sp-111",
    states: ["ALL"],
    category: "Speed Limits & School Zones",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "You are driving through a 40 km/h High Pedestrian Activity Area (local shopping strip) at 9:00 PM on Saturday night. What is your speed limit?",
    options: [
      "50 km/h because shops are closed",
      "40 km/h — High Pedestrian Activity Zones apply 24/7 unless specific times are printed on the sign",
      "60 km/h at night",
      "30 km/h",
    ],
    correctIndex: 1,
    explanation:
      "Unless hours are specifically stated on the sign, 40 km/h High Pedestrian Activity Zones apply 24 hours a day, 7 days a week.",
    handbookRef: "Australian Road Rules — Rule 22 (Speed Limit in a Speed-Limited Area)",
  },
  {
    id: "sp-112",
    states: ["ALL"],
    category: "Speed Limits & School Zones",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "At 60 km/h on a dry sealed road, roughly how far does an alert driver's car travel during a typical 1.5-second reaction time BEFORE the brakes even begin to slow the wheels?",
    options: ["About 5 metres", "About 25 metres", "About 60 metres", "About 2 metres"],
    correctIndex: 1,
    explanation:
      "At 60 km/h (16.7 m/s), a 1.5-second reaction time covers ~25 metres before braking even starts, plus ~20m braking distance = ~45 metres total stopping distance!",
    handbookRef: "Australian Road User Handbook — Reaction & Braking Distance",
  },

  // =========================================================================
  // 4. TRAFFIC SIGNS & MARKINGS (+12)
  // =========================================================================
  {
    id: "ts-101",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "What does a circular white sign with a red border, red diagonal slash, and a black right-turn arrow mean?",
    options: [
      "Right turn lane ahead",
      "No Right Turn — turning right (and making a U-turn) is strictly prohibited",
      "Right turns permitted for local residents only",
      "Keep right of the island",
    ],
    correctIndex: 1,
    explanation:
      "A red circle with a slash is a regulatory prohibition sign. 'No Right Turn' prohibits both right turns AND U-turns at that intersection.",
    handbookRef: "Australian Road Rules — Rule 91 (No Turns Signs)",
  },
  {
    id: "ts-102",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "You see a red circle containing a white horizontal bar with the words 'NO ENTRY' at the mouth of a city street. What does it mean?",
    options: [
      "Do not enter unless making a quick delivery",
      "Strictly do not drive past this sign — oncoming one-way traffic flows toward you",
      "No parking beyond this sign",
      "Pedestrian shared zone ahead",
    ],
    correctIndex: 1,
    explanation:
      "'No Entry' guards one-way streets and freeway off-ramps — driving past it puts you head-on against oncoming traffic and is an instant test fail.",
    handbookRef: "Australian Road Rules — Rule 100 (No Entry Signs)",
  },
  {
    id: "ts-103",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "What does a rectangular white regulatory sign displaying 'KEEP LEFT' with a curved arrow mean on a central median island?",
    options: [
      "Pass on either side of the island",
      "You MUST pass to the LEFT of the sign/median island",
      "Move into the left lane to park",
      "Turn left at the next street",
    ],
    correctIndex: 1,
    explanation:
      "'Keep Left' signs on traffic islands require all vehicles to drive to the left of the island to avoid colliding with oncoming traffic.",
    handbookRef: "Australian Road Rules — Rule 99 (Keep Left and Keep Right Signs)",
  },
  {
    id: "ts-104",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "What does a yellow diamond sign showing a red/yellow/green traffic signal symbol warn you about?",
    options: [
      "Speed camera ahead",
      "Traffic lights ahead — be prepared to slow down and stop (often placed before blind crests or high-speed approaches)",
      "Traffic lights are out of order",
      "Pedestrian zebra crossing only",
    ],
    correctIndex: 1,
    explanation:
      "Yellow diamond warning signs alert you early to upcoming hazards — the traffic signals ahead sign prepares you to brake smoothly if lights are red around a bend or crest.",
    handbookRef: "Australian Standard Road Signs — Warning Signs",
  },
  {
    id: "ts-105",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "What does a 'WRONG WAY — GO BACK' red sign on a freeway ramp mean?",
    options: [
      "Roadworks diversion ahead",
      "You have entered a one-way freeway exit ramp facing oncoming high-speed traffic — stop safely immediately and safely reverse/turn out",
      "Toll road starts ahead",
      "No U-turns permitted",
    ],
    correctIndex: 1,
    explanation:
      "Red 'Wrong Way — Go Back' signs warn that you are entering an exit ramp against oncoming traffic — halt immediately before entering the main carriageway.",
    handbookRef: "Australian Freeway Signage — Wrong Way Warnings",
  },
  {
    id: "ts-106",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "What does a yellow diamond sign depicting a truck tilted on a steep downward slope with 'USE LOW GEAR' indicate?",
    options: [
      "Only trucks need to slow down",
      "Steep descent ahead — select a lower gear early to use engine braking and prevent brake overheating",
      "Steep uphill climb ahead",
      "Gravel road starts ahead",
    ],
    correctIndex: 1,
    explanation:
      "On long steep descents, selecting a lower gear uses engine braking so your service brakes do not overheat and fade.",
    handbookRef: "Australian Road User Handbook — Steep Descents",
  },
  {
    id: "ts-107",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "What does a white painted bicycle symbol inside a green-painted box right in front of the stop line at traffic lights mean?",
    options: [
      "Motorcycle waiting zone",
      "Bicycle Storage Area — motorists must stop behind the first stop line so cyclists can wait safely ahead in clear view",
      "No stopping box for cars turning left only",
      "Taxi rank",
    ],
    correctIndex: 1,
    explanation:
      "Green bicycle storage boxes at traffic lights give cyclists a visible, safe head-start space — cars must stop behind the rear white line.",
    handbookRef: "Australian Road Rules — Rule 56 (Bicycle Storage Areas)",
  },
  {
    id: "ts-108",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "What colour are Australian reflective road studs (cat's eyes) along the LEFT edge of a highway vs the CENTRE dividing line?",
    options: [
      "Red on the left edge, white along the centre line (yellow near double lines/medians)",
      "Green on the left edge, blue on the centre line",
      "All studs are bright orange",
      "White on the left edge, red on the centre line",
    ],
    correctIndex: 0,
    explanation:
      "On Australian highways at night, RED reflectors mark the left road edge, WHITE marks broken lane/centre lines, and YELLOW marks solid median/centre lines (blue marks fire hydrants!).",
    handbookRef: "Australian Road Markings — Retroreflective Pavement Markers",
  },
  {
    id: "ts-109",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "What does a blue reflective stud (cat's eye) set into the road surface near the kerb indicate?",
    options: [
      "Police speed trap ahead",
      "Location of a roadside fire hydrant for emergency fire brigades (do not park within 1m of the hydrant!)",
      "Flood-prone creek crossing",
      "Disabled parking bay",
    ],
    correctIndex: 1,
    explanation:
      "Blue cat's eyes help firefighters locate hydrants rapidly at night — remember never to park within 1 metre of a fire hydrant.",
    handbookRef: "Australian Road Markings — Fire Hydrant Markers",
  },
  {
    id: "ts-110",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "What does a white crossbuck sign marked 'RAILWAY CROSSING' paired with a red octagonal 'STOP' sign require?",
    options: [
      "Slow to 20 km/h and listen for trains",
      "Come to a complete stop before the stop line, look both ways along the tracks, and cross ONLY when certain no train is approaching",
      "Stop only if you hear a train whistle",
      "Flash headlights before crossing",
    ],
    correctIndex: 1,
    explanation:
      "At a passive railway crossing with a STOP sign, you must come to a full standstill every single time and scan both directions carefully before crossing.",
    handbookRef: "Australian Road Rules — Rule 121 (Stopping and Giving Way at a Stop Sign at a Level Crossing)",
  },
  {
    id: "ts-111",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "What does a yellow diamond sign showing a silhouette of a kangaroo (or wombat/koala) mean?",
    options: [
      "Wildlife sanctuary parking ahead",
      "Wild animals frequently cross the road in this area — reduce speed (especially at dawn, dusk, and night) and scan road edges",
      "Stop and feed wildlife",
      "Road is closed after dark",
    ],
    correctIndex: 1,
    explanation:
      "Kangaroos and native wildlife are most active at dawn, dusk, and night. Slow down, scan verges, and if an animal jumps out, brake firmly in a straight line rather than swerving sharply off the road.",
    handbookRef: "Australian Rural Driving Guide — Wildlife Hazards",
  },
  {
    id: "ts-112",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "What does a green-and-white sign displaying 'FORM 1 LANE' indicate?",
    options: [
      "The left lane is turning into a parking strip",
      "Two lanes are merging into a single lane ahead — watch markings to see whether it is a zip merge (unmarked) or lane-ending give way (marked)",
      "Only one car may cross the bridge at a time",
      "Freeway ends in 1 km",
    ],
    correctIndex: 1,
    explanation:
      "'Form 1 Lane' warns that two traffic streams merge ahead: if there is no broken lane line separating them, give way to whichever vehicle is ahead (zip merge); if your marked lane ends, give way to the continuing lane.",
    handbookRef: "Australian Road Rules — Rule 148 & Rule 149 (Merging Lanes)",
  },

  // =========================================================================
  // 5. TRAFFIC LIGHTS & CROSSINGS (+12)
  // =========================================================================
  {
    id: "tl-101",
    states: ["ALL"],
    category: "Traffic Lights & Crossings",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "When turning right on a GREEN RIGHT-TURN ARROW, what can you assume about oncoming traffic?",
    options: [
      "Oncoming traffic is stopped by a red light, though you should still scan carefully for red-light runners and pedestrians",
      "You must still stop halfway in the intersection",
      "You can ignore all pedestrians completely",
      "Oncoming traffic also has a green light",
    ],
    correctIndex: 0,
    explanation:
      "A green turning arrow gives you a protected turn against oncoming vehicles, yet defensive drivers always scan briefly for red-light runners or late pedestrians before accelerating.",
    handbookRef: "Australian Road Rules — Rule 58 (Traffic Arrows)",
  },
  {
    id: "tl-102",
    states: ["ALL"],
    category: "Traffic Lights & Crossings",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are waiting in a right-turn lane where a green right arrow turns YELLOW, then disappears while the main circular light remains GREEN. What does this mean?",
    options: [
      "You are strictly prohibited from turning right",
      "You may still turn right with caution, ONLY after giving way to all oncoming vehicles and crossing pedestrians",
      "You must drive straight ahead instead",
      "You have priority over oncoming traffic",
    ],
    correctIndex: 1,
    explanation:
      "When a green arrow turns off (leaving only a circular green light with no red arrow), right turns are still permitted on a 'filter turn' basis — you must give way to all oncoming straight/left traffic and pedestrians.",
    handbookRef: "Australian Road Rules — Rule 62 (Filter Turns)",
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
    id: "tl-103",
    states: ["ALL"],
    category: "Traffic Lights & Crossings",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "You approach a white 'B' signal illuminated at traffic lights next to a red circular light. May a standard car proceed?",
    options: [
      "Yes, 'B' means Both lanes go",
      "No — the white 'B' signal applies ONLY to public buses (and 'T' applies only to trams); standard cars must stay stopped on red",
      "Yes, if turning left",
      "Only if carrying 2 or more passengers",
    ],
    correctIndex: 1,
    explanation:
      "A white 'B' light grants priority exclusively to buses, and a white 'T' light exclusively to trams. All other vehicles must obey the standard red/yellow/green signals.",
    handbookRef: "Australian Road Rules — Rule 281 & Rule 284 (B-Lights & T-Lights)",
  },
  {
    id: "tl-104",
    states: ["ALL"],
    category: "Traffic Lights & Crossings",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "Can you turn LEFT at a red traffic light in Australia if the crossroad looks completely empty?",
    options: [
      "Yes, right/left on red is legal nationwide",
      "NO — turning left on red is strictly ILLEGAL unless a specific 'LEFT TURN ON RED PERMITTED AFTER STOPPING' sign is posted at that intersection",
      "Yes, between 10 PM and 6 AM",
      "Yes, if you wait 5 seconds first",
    ],
    correctIndex: 1,
    explanation:
      "Unlike North America, Australia prohibits turning on a red light EXCEPT at the very few intersections displaying an explicit 'Left Turn on Red Permitted After Stopping' sign.",
    handbookRef: "Australian Road Rules — Rule 56 & Rule 59",
  },
  {
    id: "tl-105",
    states: ["ALL"],
    category: "Traffic Lights & Crossings",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "At a red traffic light, where exactly must you bring your vehicle to a stop?",
    options: [
      "Over the pedestrian crosswalk lines for a better view",
      "As near as practicable to, but NOT beyond, the solid white stop line (keeping the pedestrian crossing completely clear)",
      "10 metres back from the stop line",
      "Halfway into the intersection",
    ],
    correctIndex: 1,
    explanation:
      "Stop neatly just behind the solid white stop line — creeping past the line triggers red-light cameras and blocks pedestrian crossings.",
    handbookRef: "Australian Road Rules — Rule 56 (Stopping at a Stop Line)",
  },
  {
    id: "tl-106",
    states: ["ALL"],
    category: "Traffic Lights & Crossings",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are approaching a marked pedestrian (zebra) crossing on a rainy afternoon. A pedestrian is standing on the kerb leaning forward ready to step onto the stripes. What should you do?",
    options: [
      "Keep driving at 50 km/h because their foot has not touched the paint yet",
      "Check mirrors, slow down early, and prepare to stop smoothly so they can cross safely",
      "Flash headlights to tell them to wait",
      "Swerve into the oncoming lane around them",
    ],
    correctIndex: 1,
    explanation:
      "Approach every zebra crossing at a speed that allows you to stop safely if a pedestrian steps onto the crossing — anticipating early prevents harsh emergency braking.",
    handbookRef: "Australian Road Rules — Rule 81 (Giving Way at a Pedestrian Crossing)",
  },
  {
    id: "tl-107",
    states: ["ALL"],
    category: "Traffic Lights & Crossings",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "Overhead lane-control signals on a city bridge or tunnel display a red 'X' above your lane and green downward arrows above adjacent lanes. What must you do?",
    options: [
      "Keep driving in that lane until you see cones",
      "Do NOT drive in a lane marked with a red 'X' — check mirrors, signal, head check, and move smoothly into a green-arrow lane immediately",
      "Speed up to clear the red X lane quickly",
      "Turn on hazard lights and stay in the lane",
    ],
    correctIndex: 1,
    explanation:
      "An overhead red 'X' indicates the lane is closed (often due to a breakdown, crash, or tidal-flow reversal). Never drive under a red 'X'.",
    handbookRef: "Australian Road Rules — Rule 152 (Overhead Lane Control Devices)",
  },
  {
    id: "tl-108",
    states: ["ALL"],
    category: "Traffic Lights & Crossings",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "A traffic controller at a roadworks site holds a hand-held 'STOP' bat facing your lane while a nearby traffic light shows green. Which instruction must you obey?",
    options: [
      "Obey the green traffic light",
      "Obey the traffic controller's 'STOP' sign — directions from police or authorised traffic controllers override traffic lights",
      "Drive slowly around the controller",
      "Wait 3 seconds then proceed",
    ],
    correctIndex: 1,
    explanation:
      "Instructions from police officers and authorised roadworks traffic controllers legally override traffic lights and permanent signs.",
    handbookRef: "Australian Road Rules — Rule 101 & Rule 304 (Obeying Traffic Controllers)",
  },
  {
    id: "tl-109",
    states: ["ALL"],
    category: "Traffic Lights & Crossings",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "At a freeway ramp metering signal (one car per green), the light turns green for 2 seconds and switches quickly back to red. How many vehicles may pass on each green?",
    options: [
      "As many cars as can tailgate through",
      "Only ONE vehicle per lane per green signal (unless signed 'Two Vehicles Per Green')",
      "Up to 3 vehicles",
      "Ramp signals are advisory only",
    ],
    correctIndex: 1,
    explanation:
      "Freeway ramp meters smooth traffic flow by releasing strictly one vehicle per lane per green flash (unless explicitly signed '2 Vehicles Per Green').",
    handbookRef: "Australian Freeway Ramp Signals — One Vehicle Per Green",
  },
  {
    id: "tl-110",
    states: ["ALL"],
    category: "Traffic Lights & Crossings",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are approaching a level railway crossing with NO boom gates, only a 'GIVE WAY' sign, and bright low sun is shining right into your eyes. What should you do?",
    options: [
      "Maintain 80 km/h to cross quickly",
      "Slow right down (stop if needed), shade glare, look carefully both ways along the railway line, and cross only when 100% sure no train is approaching",
      "Rely solely on hearing a train horn",
      "Follow the car ahead without checking",
    ],
    correctIndex: 1,
    explanation:
      "Trains are quieter and much faster than they appear, and can take over 1 km to stop. Never rely on sound or the vehicle ahead — verify both directions visually.",
    handbookRef: "Australian Road Rules — Rule 122 (Level Crossings with Give Way Signs)",
  },
  {
    id: "tl-111",
    states: ["ALL"],
    category: "Traffic Lights & Crossings",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "At a signalised intersection, your light turns green, yet a slow-moving pedestrian is still halfway across the road in front of you. What must you do?",
    options: [
      "Edge forward gently to hurry them along",
      "Wait patiently behind the stop line until the pedestrian has safely cleared your path",
      "Sound your horn because the pedestrian has a red man",
      "Swerve sharply around them",
    ],
    correctIndex: 1,
    explanation:
      "A green light means proceed ONLY when the intersection is clear — you must always give way to any pedestrian still finishing crossing.",
    handbookRef: "Australian Road Rules — Rule 62 & Duty to Avoid Collision",
  },
  {
    id: "tl-112",
    states: ["ALL"],
    category: "Traffic Lights & Crossings",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "What is a 'Wombat Crossing' in Australia?",
    options: [
      "A wildlife tunnel on country roads",
      "A raised flat-top speed hump with white pedestrian zebra stripes painted on top — slow down early and give way to pedestrians",
      "A rural dirt track crossing",
      "A shared bike-only overpass",
    ],
    correctIndex: 1,
    explanation:
      "Wombat crossings combine a raised speed plateau with a zebra crossing to slow vehicles and boost pedestrian visibility — always slow smoothly and yield to crossing pedestrians.",
    handbookRef: "Australian Traffic Engineering — Raised Pedestrian (Wombat) Crossings",
  },
];
