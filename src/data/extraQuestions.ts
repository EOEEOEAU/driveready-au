import { Question } from "./states";

/**
 * 46 Additional High-Yield Australian Road-Rule Questions (bringing core seed bank to 92+)
 * Covers slip lanes, trams, buses, road trains, SLOMO emergency laws, multi-lane roundabouts,
 * railway crossings, demerit rules, hill parking, hazard scenarios & state overrides.
 */
export const EXTRA_QUESTIONS: Question[] = [
  // =========================================================================
  // 1. INTERSECTIONS & GIVE WAY (+6, 3 with diagrams)
  // =========================================================================
  {
    id: "gw-007",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are turning left using a slip lane (separated from the main intersection by a painted or concrete island). An oncoming vehicle is turning right into the same street. Who must give way?",
    options: [
      "The right-turning vehicle must always give way to you",
      "You (in the slip lane) must give way to the right-turning vehicle AND all pedestrians on the slip lane",
      "Whoever enters the street first",
      "You only give way to heavy vehicles",
    ],
    correctIndex: 1,
    explanation:
      "When turning left via a slip lane, you must give way to ALL pedestrians crossing the slip lane AND to any vehicle turning right from the opposite direction into the same road.",
    handbookRef: "Australian Road Rules — Rule 69 & Rule 72 (Slip Lanes)",
    diagram: {
      type: "four-way",
      sign: "GIVE_WAY",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "left" },
        { id: "b", label: "B", color: "#FB7185", position: "north", action: "right" },
      ],
    },
  },
  {
    id: "gw-008",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "A public bus in a built-up area (speed limit 70 km/h or less) displays a 'GIVE WAY TO BUS' sign on its rear and activates its right indicator to pull out from a bus stop. What must you do?",
    options: [
      "Sound your horn and pass quickly before the bus moves",
      "Give way and allow the bus to pull out into the left lane safely",
      "Only give way if you are driving in the right-hand lane",
      "Stop in the middle of the road even if the bus is indicating left",
    ],
    correctIndex: 1,
    explanation:
      "On roads with a speed limit of 70 km/h or less in built-up areas, you must give way to a public bus displaying the 'Give Way to Bus' sign when it is signalling right to pull out from the kerb.",
    handbookRef: "Australian Road Rules — Rule 77 (Giving Way to Buses)",
  },
  {
    id: "gw-009",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "An ambulance approaches behind you with flashing red/blue lights and siren sounding on a two-lane road. What is the safest legal action?",
    options: [
      "Brake suddenly in the middle of the intersection",
      "Speed up over the limit to stay ahead of the ambulance",
      "Check mirrors, signal left, move safely out of its path to the left kerb and stop if necessary without running red lights",
      "Keep driving normally because you were in the lane first",
    ],
    correctIndex: 2,
    explanation:
      "You must make every safe effort to move out of the path of an emergency vehicle sounding an alarm or flashing lights — check mirrors, pull left safely, and never break red lights recklessly.",
    handbookRef: "Australian Road Rules — Rule 78 & Rule 79 (Emergency Vehicles)",
  },
  {
    id: "gw-010",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "At this unsigned T-intersection, Car A is on the continuing road turning right into the side street, while Car B is on the terminating road turning left. Who goes first?",
    options: [
      "Car A goes first because it is on the continuing road",
      "Car B goes first because it is turning left",
      "Car B goes first because Car A is turning across its path",
      "Both vehicles must stop and flash headlights",
    ],
    correctIndex: 0,
    explanation:
      "At a T-intersection, ANY vehicle on the terminating road must give way to ALL vehicles travelling on or turning from the continuing road — even when the continuing-road vehicle is turning right.",
    handbookRef: "Australian Road Rules — Rule 73 (Giving Way at a T-Intersection)",
    diagram: {
      type: "t-intersection",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "west", action: "right" },
        { id: "b", label: "B", color: "#38BDF8", position: "south", action: "left" },
      ],
    },
  },
  {
    id: "gw-011",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 3,
    isCriticalFail: true,
    questionText:
      "You are turning from a gravel/unsealed side road onto a sealed bitumen road at an unsigned intersection. Who has right of way?",
    options: [
      "Vehicles on the unsealed road approaching from the right",
      "Vehicles travelling on the sealed road — treat the unsealed road as a terminating/give-way entry",
      "Whichever vehicle is driving faster",
      "Four-wheel drive vehicles always have priority",
    ],
    correctIndex: 1,
    explanation:
      "When entering a sealed road from an unsealed road or track at a T-intersection or property access, you must slow early and give way to all traffic on the sealed road.",
    handbookRef: "Australian Road Rules — Rural & Unsealed Road Give Way",
  },
  {
    id: "gw-012",
    states: ["ALL"],
    category: "Intersections & Give Way",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "At a four-way intersection with NO signs or lights, Car A is turning right, Car B is oncoming going straight, and Car C approaches from Car A's left going straight. Who goes FIRST?",
    options: [
      "Car A goes first",
      "Car B goes first (Car C gives way to Car A on its right, and Car A gives way to oncoming Car B)",
      "Car C goes first because it is going straight",
      "Car A and Car C go together",
    ],
    correctIndex: 1,
    explanation:
      "Car B has no vehicle on its right and is going straight, so Car B proceeds first. Car A (turning right) gives way to oncoming Car B, and Car C gives way to Car A on its right.",
    handbookRef: "Australian Road Rules — Rule 72 (Multi-Vehicle Give Way Priority)",
    diagram: {
      type: "four-way",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "right" },
        { id: "b", label: "B", color: "#38BDF8", position: "north", action: "straight" },
        { id: "c", label: "C", color: "#34D399", position: "west", action: "straight" },
      ],
    },
  },

  // =========================================================================
  // 2. ROUNDABOUTS & LANES (+5, 2 with diagrams)
  // =========================================================================
  {
    id: "rb-006",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You want to turn RIGHT (more than halfway around) at a two-lane roundabout with no lane arrows painted. Which approach lane must you enter from, and how must you signal?",
    options: [
      "Left lane with no indicator",
      "Right lane, indicating RIGHT on approach, then signalling LEFT just before exiting",
      "Either lane as long as you sound your horn",
      "Left lane indicating right until exiting",
    ],
    correctIndex: 1,
    explanation:
      "Unless lane arrows direct otherwise, turning right or making a U-turn at a multi-lane roundabout requires entering from the RIGHT lane, indicating RIGHT on approach, and switching to LEFT indicator before exiting.",
    handbookRef: "Australian Road Rules — Rule 111 & Rule 113 (Multi-Lane Roundabouts)",
    diagram: {
      type: "roundabout",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "right" },
      ],
    },
  },
  {
    id: "rb-007",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "At a multi-lane roundabout, you are in the left lane going straight and an oversized semi-trailer next to you in the right lane displays 'DO NOT OVERTAKE TURNING VEHICLE'. What should you do?",
    options: [
      "Accelerate quickly beside the trailer to beat it to the exit",
      "Hold back and give the truck extra room — it may legally occupy both lanes while turning",
      "Flash headlights so the truck stays inside one lane",
      "Drive onto the kerb to pass on the left",
    ],
    correctIndex: 1,
    explanation:
      "Long vehicles displaying 'Do Not Overtake Turning Vehicle' may legally straddle or cross into adjacent lanes to navigate roundabouts and corners. Never squeeze alongside them.",
    handbookRef: "Australian Road Rules — Rule 143 (Passing or Overtaking a Turning Long Vehicle)",
  },
  {
    id: "rb-008",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "When may a standard car drive inside a marked Bus Lane?",
    options: [
      "Whenever traffic in the main lane is moving below 30 km/h",
      "For up to 100 metres ONLY when necessary to turn left/right, enter/leave a driveway, or avoid an obstruction",
      "At any time on weekends regardless of signs",
      "Never under any circumstances — not even to turn into a driveway",
    ],
    correctIndex: 1,
    explanation:
      "You may drive in a Bus Lane (not a 'Bus Only' lane) for up to 100 metres if needed to enter/leave the road, turn at an intersection, or pass a stopped obstruction.",
    handbookRef: "Australian Road Rules — Rule 154 & Rule 158 (Special Purpose Lanes)",
  },
  {
    id: "rb-009",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "On a multi-lane road, Car A in the left lane and Car B in the right lane both start moving into the same middle lane at the exact same moment. Who must give way?",
    options: [
      "Car A (on the left) must give way to Car B (on the right)",
      "Car B (on the right) must give way to Car A (on the left)",
      "Whoever has the newer car",
      "Neither — both accelerate into the middle lane",
    ],
    correctIndex: 0,
    explanation:
      "When two vehicles move laterally toward the same centre lane simultaneously, the vehicle on the LEFT must give way to the vehicle on its RIGHT.",
    handbookRef: "Australian Road Rules — Rule 148A (Giving Way When Moving Into a Centre Lane)",
    diagram: {
      type: "multi-lane",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "right" },
        { id: "b", label: "B", color: "#38BDF8", position: "west", action: "straight" },
      ],
    },
  },
  {
    id: "rb-010",
    states: ["ALL"],
    category: "Roundabouts & Lanes",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "What does a 'T2 Transit Lane' sign mean?",
    options: [
      "Only trucks over 2 tonnes may use the lane",
      "Vehicles must carry at least 2 people (driver + 1 passenger), plus buses, taxis, motorbikes, and bicycles",
      "Speed limit is restricted to 20 km/h",
      "Only learner drivers with a supervisor are prohibited",
    ],
    correctIndex: 1,
    explanation:
      "A T2 Transit Lane is reserved for vehicles carrying 2 or more people (including a learner + supervisor!), along with public buses, taxis, motorcycles, and bicycles during signed hours.",
    handbookRef: "Australian Road Rules — Rule 156 (Transit Lanes)",
  },

  // =========================================================================
  // 3. SPEED LIMITS & SCHOOL ZONES (+5)
  // =========================================================================
  {
    id: "sp-008",
    states: ["ALL"],
    category: "Speed Limits & School Zones",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "You see a stationary police car, ambulance, or tow truck on the side of the road with flashing red, blue, or magenta lights. What do Australian 'SLOMO' (Slow Down, Move Over) laws require?",
    options: [
      "Maintain the posted highway speed as long as you stay in your lane",
      "Slow down safely to 40 km/h (or 25 km/h in SA) and give extra space / move over a lane if safe",
      "Stop completely behind the emergency vehicle until it leaves",
      "Flash your high beams to alert the emergency crew",
    ],
    correctIndex: 1,
    explanation:
      "Australian SLOMO laws protect emergency & roadside workers: slow safely to 40 km/h (25 km/h in South Australia) when passing stationary emergency/incident vehicles with flashing lights, and move over a lane where safe.",
    handbookRef: "Australian SLOMO Laws — Passing Stationary Emergency Vehicles",
  },
  {
    id: "sp-009",
    states: ["ALL"],
    category: "Speed Limits & School Zones",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "What is the maximum legal speed limit inside a signed 'Shared Zone' (where pedestrians and vehicles share the same road surface)?",
    options: ["10 km/h", "20 km/h", "25 km/h", "30 km/h"],
    correctIndex: 0,
    explanation:
      "Shared Zones have a strict 10 km/h speed limit, and drivers must ALWAYS give way to pedestrians anywhere within the zone.",
    handbookRef: "Australian Road Rules — Rule 24 & Rule 83 (Shared Zones)",
  },
  {
    id: "sp-010",
    states: ["ALL"],
    category: "Speed Limits & School Zones",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "You enter a roadworks zone displaying temporary yellow-backed 40 km/h speed signs, even though no workers are currently visible on Sunday afternoon. What limit applies?",
    options: [
      "The normal permanent speed limit because no workers are there",
      "40 km/h — temporary roadworks speed limits are legally enforceable 24/7 until the 'End Roadwork' or next speed sign",
      "60 km/h if the surface looks smooth",
      "Whatever speed the traffic ahead is travelling",
    ],
    correctIndex: 1,
    explanation:
      "Roadworks speed limits protect drivers from loose gravel, drop-offs, and altered lanes — they remain legally enforceable at all times until you pass the 'End Roadwork' or new speed limit sign.",
    handbookRef: "Australian Road Rules — Rule 21 (Speed Limit Where a Speed-Limit Sign Applies)",
  },
  {
    id: "sp-011",
    states: ["ALL"],
    category: "Speed Limits & School Zones",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "Where must your vehicle reach the new LOWER speed limit when approaching a drop from 70 km/h to 50 km/h (or a 40 km/h School Zone)?",
    options: [
      "Within 50 metres after passing the sign",
      "AT or BEFORE passing the lower speed limit sign",
      "Only once you see a speed camera",
      "Gradually over the next 200 metres",
    ],
    correctIndex: 1,
    explanation:
      "A lower speed limit begins AT the sign — you must check your mirrors and slow down BEFORE crossing it. Conversely, when entering a higher speed zone, do not accelerate until AFTER passing the sign.",
    handbookRef: "Australian Road Rules — Rule 21 (Where Speed Limits Begin)",
  },
  {
    id: "sp-012-act",
    states: ["ACT"],
    category: "Speed Limits & School Zones",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "In the Australian Capital Territory (ACT), during what hours do standard 40 km/h school zones operate on school days?",
    options: [
      "7:30–9:00 AM and 2:30–4:00 PM",
      "8:00 AM to 4:00 PM continuously on school days",
      "8:00–9:30 AM and 2:30–4:00 PM",
      "Only when amber lights are flashing",
    ],
    correctIndex: 1,
    explanation:
      "ACT school zones enforce 40 km/h continuously from 8:00 AM right through to 4:00 PM on school days — not just morning and afternoon drop-off windows.",
    handbookRef: "Access Canberra Road Rules Handbook — ACT School Zones",
  },

  // =========================================================================
  // 4. TRAFFIC SIGNS & MARKINGS (+5, 1 with diagram)
  // =========================================================================
  {
    id: "ts-005",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "What is the difference between a 'No Stopping' sign and a 'No Parking' sign in Australia?",
    options: [
      "They mean the exact same thing",
      "'No Stopping' prohibits stopping even briefly; 'No Parking' allows stopping for up to 2 minutes to drop off/pick up passengers or goods while staying within 3 metres of the car",
      "'No Parking' allows 15-minute shopping stops",
      "'No Stopping' applies only to trucks",
    ],
    correctIndex: 1,
    explanation:
      "At a 'No Stopping' sign you may never stop (except for traffic/emergencies). At a 'No Parking' sign you may stop for up to 2 minutes to immediately pick up/drop off passengers or goods, provided you remain within 3 metres of your vehicle.",
    handbookRef: "Australian Road Rules — Rule 167 & Rule 168",
  },
  {
    id: "ts-006",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You approach a painted white chevron/striped traffic island (painted island) surrounded by a single continuous white line separating opposing lanes. May you drive over it to reach a right-turn lane early?",
    options: [
      "Yes, whenever traffic is banked up",
      "No — you must not drive on a painted island surrounded by double lines or separating opposing traffic (only cross single-line painted islands for up to 50m to enter/leave a turning lane where allowed)",
      "Yes, at any speed under 60 km/h",
      "Only if you turn your hazard lights on",
    ],
    correctIndex: 1,
    explanation:
      "Painted islands with double lines or separating opposing flows must never be driven over — treat them like solid concrete kerbs.",
    handbookRef: "Australian Road Rules — Rule 138 (Keeping Off a Painted Island)",
  },
  {
    id: "ts-007",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "You see 'KEEP CLEAR' painted across your lane just outside an ambulance station or side street, and traffic ahead is stopped at a red light. What must you do?",
    options: [
      "Pull into the Keep Clear zone so cars behind can squeeze up",
      "Stop BEFORE the Keep Clear marking until there is enough space on the other side for your entire vehicle to clear it",
      "Drive slowly through the Keep Clear box while sounding your horn",
      "Only keep it clear during peak hours",
    ],
    correctIndex: 1,
    explanation:
      "Never enter a 'KEEP CLEAR' area unless the road beyond it has enough room for your whole vehicle to exit without stopping on the markings.",
    handbookRef: "Australian Road Rules — Rule 96 (Keep Clear Markings)",
  },
  {
    id: "ts-008",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "At a railway level crossing, red lights are flashing and bells are ringing, though the boom gates have not started lowering yet. What must you do?",
    options: [
      "Accelerate quickly across before the gates drop",
      "Stop before the stop line and wait until the boom gates fully rise AND the red lights completely stop flashing",
      "Cross as soon as the train's last carriage passes, even if lights still flash",
      "Edge onto the tracks to be first across",
    ],
    correctIndex: 1,
    explanation:
      "Never cross while red lights are flashing — a second train may be approaching on another track! Wait until boom gates are fully raised AND all lights have stopped flashing.",
    handbookRef: "Australian Road Rules — Rule 121 & Rule 123 (Level Crossings)",
  },
  {
    id: "ts-009",
    states: ["ALL"],
    category: "Traffic Signs & Markings",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "What does a 'Clearway' sign mean during its displayed times?",
    options: [
      "Free unlimited parking for residents",
      "No stopping at all during Clearway hours — parked vehicles will be fined and towed away immediately",
      "No overtaking during peak hour",
      "Pedestrians are not allowed on the footpath",
    ],
    correctIndex: 1,
    explanation:
      "A Clearway keeps major arterial lanes moving during peak hours — stopping or parking during Clearway times attracts heavy fines and immediate towing.",
    handbookRef: "Australian Road Rules — Rule 176 (Stopping on a Clearway)",
  },

  // =========================================================================
  // 5. TRAFFIC LIGHTS & CROSSINGS (+5, 2 with diagrams)
  // =========================================================================
  {
    id: "tl-006",
    states: ["ALL"],
    category: "Traffic Lights & Crossings",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "Your traffic light is GREEN, but traffic on the other side of the intersection is completely bumper-to-bumper and cannot move forward. What must you do?",
    options: [
      "Enter the intersection anyway because your light is green",
      "Wait behind the stop line until there is clear space on the far side for your car to clear the intersection",
      "Pull halfway in and sound your horn at cars ahead",
      "Turn left into a side street immediately",
    ],
    correctIndex: 1,
    explanation:
      "Even with a green light, you must NEVER enter an intersection if the exit road is blocked — getting trapped inside causes gridlock and fails a practical driving test.",
    handbookRef: "Australian Road Rules — Rule 128 (Entering Blocked Intersections)",
    diagram: {
      type: "four-way",
      sign: "TRAFFIC_LIGHT_GREEN",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "straight" },
      ],
    },
  },
  {
    id: "tl-007",
    states: ["ALL"],
    category: "Traffic Lights & Crossings",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are waiting to turn right at traffic lights. The main circular light is GREEN, and the separate right-turn arrow is RED. May you enter the intersection to wait for a gap?",
    options: [
      "Yes, because the main light is green",
      "No — a RED right-turn arrow strictly prohibits turning right or crossing the stop line to turn right",
      "Yes, if no oncoming traffic is visible",
      "Only after midnight",
    ],
    correctIndex: 1,
    explanation:
      "A red arrow overrides the circular green light for that turning direction — you must stay behind the stop line until the red arrow turns off or changes to green.",
    handbookRef: "Australian Road Rules — Rule 60 (Proceeding Through a Red Traffic Arrow)",
  },
  {
    id: "tl-008",
    states: ["ALL"],
    category: "Traffic Lights & Crossings",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "At a signalised pedestrian crossing (Pelican crossing), the red light changes to a FLASHING YELLOW light. What does this mean?",
    options: [
      "Proceed immediately at normal speed — pedestrians must hurry",
      "Give way to any pedestrian still on the crossing, then proceed with caution once the crossing is completely clear",
      "Remain stopped until the light turns solid green",
      "Make a U-turn",
    ],
    correctIndex: 1,
    explanation:
      "A flashing yellow light at a Pelican crossing means you may proceed ONLY after giving way to every pedestrian still crossing the road.",
    handbookRef: "Australian Road Rules — Rule 64 (Giving Way at a Flashing Yellow Light)",
  },
  {
    id: "tl-009",
    states: ["ALL"],
    category: "Traffic Lights & Crossings",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You have legally moved forward past the stop line on a green circle waiting to turn right, and oncoming traffic continues until the light turns yellow and then RED. What should you do?",
    options: [
      "Reverse back behind the stop line quickly",
      "Ensure oncoming traffic is stopping, check for pedestrians, and safely clear the intersection to complete your right turn",
      "Stay parked in the middle of the intersection until the next green cycle",
      "Turn left instead",
    ],
    correctIndex: 1,
    explanation:
      "Once legally waiting inside the intersection to turn right, never reverse. Wait until oncoming vehicles have safely stopped for the red light, then smoothly clear the intersection.",
    handbookRef: "Australian Road Rules — Rule 62 (Completing a Right Turn on Light Change)",
    diagram: {
      type: "four-way",
      sign: "TRAFFIC_LIGHT_GREEN",
      cars: [
        { id: "a", label: "A", color: "#FACC15", position: "south", action: "right" },
        { id: "b", label: "B", color: "#FB7185", position: "north", action: "straight" },
      ],
    },
  },
  {
    id: "tl-010",
    states: ["ALL"],
    category: "Traffic Lights & Crossings",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "What does a flashing red light at a fire station or ambulance bay exit mean?",
    options: [
      "Slow down to 20 km/h and roll past carefully",
      "Come to a complete stop before the stop line and wait until the flashing red lights turn off",
      "Only stop if you hear a siren",
      "Change into the right lane and keep driving",
    ],
    correctIndex: 1,
    explanation:
      "Twin alternating or solid flashing red lights mean STOP immediately behind the stop line until the lights switch off.",
    handbookRef: "Australian Road Rules — Rule 56 (Stopping for a Red Traffic Light)",
  },

  // =========================================================================
  // 6. ALCOHOL, DRUGS & FATIGUE (+4)
  // =========================================================================
  {
    id: "ad-005",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "What is the legal Blood Alcohol Concentration (BAC) limit for the SUPERVISING DRIVER sitting beside a Learner driver in most Australian states?",
    options: [
      "There is no alcohol limit because they are only a passenger",
      "Under 0.05% BAC (and zero illicit drugs), because they are legally supervising the vehicle",
      "0.08% BAC",
      "0.00% only on highways",
    ],
    correctIndex: 1,
    explanation:
      "A supervising driver is legally responsible for supervising the learner and must remain under 0.05% BAC (and free from illicit drugs) — they can be breath-tested by police!",
    handbookRef: "Australian State Licensing Laws — Supervising Driver Requirements",
  },
  {
    id: "ad-006",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "How long can a 'microsleep' last — and approximately how far does a car travel at 100 km/h during a 4-second microsleep?",
    options: [
      "About 15 metres",
      "Over 110 metres completely blind — longer than a football field",
      "About 35 metres",
      "Less than 5 metres",
    ],
    correctIndex: 1,
    explanation:
      "At 100 km/h a car travels ~27.8 metres every single second — meaning a 4-second microsleep carries your car over 110 metres completely out of control.",
    handbookRef: "National Road Safety Partnership — Driver Fatigue",
  },
  {
    id: "ad-007",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "If you combine even a small amount of alcohol with cannabis or sedative medications, what happens to your crash risk?",
    options: [
      "They cancel each other out",
      "Their impairing effects multiply dramatically, severely slowing reaction time and lane control",
      "Only the alcohol affects your driving",
      "Crash risk only increases at night",
    ],
    correctIndex: 1,
    explanation:
      "Mixing alcohol with drugs or drowsy medications multiplies impairment far beyond either substance alone — and police conduct random roadside saliva drug tests across Australia.",
    handbookRef: "Australian Road Safety — Polysubstance Impairment",
  },
  {
    id: "ad-008",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "Which of the following is an early warning sign that you must pull over and rest immediately due to fatigue?",
    options: [
      "Frequent yawning, heavy eyelids, wandering lane position, or forgetting the last few kilometres driven",
      "Checking your mirrors regularly",
      "Maintaining a steady 3-second following gap",
      "Adjusting your air conditioning once",
    ],
    correctIndex: 0,
    explanation:
      "Yawning, drifting within your lane, missing exits, or not recalling the last few kilometres are critical fatigue alarms — pull over safely and take a 20-minute power nap or swap drivers.",
    handbookRef: "Australian Road User Handbook — Recognising Fatigue",
  },

  // =========================================================================
  // 7. LICENSING & PENALTIES (+4)
  // =========================================================================
  {
    id: "lp-006",
    states: ["ALL"],
    category: "Licensing & Penalties",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "During public holiday double-demerit periods (in states with double demerits like WA, NSW, ACT), which offences attract double demerit points?",
    options: [
      "Parking overtime in a 2P bay",
      "Speeding, mobile phone use, drink/drug driving, seatbelt offences, and running red lights",
      "Forgetting to wash your windscreen",
      "Only offences committed by full-licence drivers",
    ],
    correctIndex: 1,
    explanation:
      "Double demerits target high-risk behaviours (speeding, mobile phones, seatbelts, drink/drug driving, red lights) — and because Learner/P1 drivers have low demerit thresholds (typically 4 points), a single offence can suspend your licence!",
    handbookRef: "Australian Demerit Point Schemes — Novice Driver Thresholds",
  },
  {
    id: "lp-007",
    states: ["ALL"],
    category: "Licensing & Penalties",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "Who is legally eligible to sit beside you as a Supervising Driver while you drive on your L-plates?",
    options: [
      "Any licensed friend on their green P2 plates",
      "A driver who holds a current, valid FULL (unrestricted) licence for that class of vehicle (and meets state tenure rules, e.g. 4 years in WA)",
      "Any adult over 18 years old even without a licence",
      "A passenger sitting in the back seat holding a full licence",
    ],
    correctIndex: 1,
    explanation:
      "Your supervisor must sit in the front passenger seat next to you and hold a current full unrestricted licence (meeting your state's minimum holding period, e.g., 4 years in WA).",
    handbookRef: "State Learner Permit Conditions — Supervising Drivers",
  },
  {
    id: "lp-008",
    states: ["ALL"],
    category: "Licensing & Penalties",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "Must you carry your physical (or state-approved digital) Learner's Permit / Licence card every time you drive?",
    options: [
      "No, only on highways",
      "Yes — Learner and Provisional drivers must carry their licence at all times while driving and produce it if requested by police",
      "Only if your supervisor forgot theirs",
      "A photocopy is always sufficient",
    ],
    correctIndex: 1,
    explanation:
      "Novice drivers must carry their valid learner permit or official digital licence on every drive without exception.",
    handbookRef: "Australian State Road Traffic Regulations — Carrying Licence",
  },
  {
    id: "lp-009-qld",
    states: ["QLD", "NSW", "VIC"],
    category: "Licensing & Penalties",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "If you pass your Practical Driving Assessment in an AUTOMATIC transmission car, what licence condition applies on your Provisional (P) licence?",
    options: [
      "You can immediately drive manual cars solo",
      "You are restricted to driving AUTOMATIC vehicles only (until you pass a manual test or meet state upgrade rules)",
      "You can only drive during daylight",
      "No condition applies",
    ],
    correctIndex: 1,
    explanation:
      "Passing your practical test in an automatic car places an 'A' (Automatic Only) condition on your provisional licence — driving a manual unsupervised breaches your licence conditions.",
    handbookRef: "State Licensing Authorities — Automatic Transmission Condition",
  },

  // =========================================================================
  // 8. PEDESTRIANS & CYCLISTS (+4)
  // =========================================================================
  {
    id: "pc-005",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are following a cyclist on a 60 km/h two-way road with a single continuous white centre line. Are you allowed to cross the continuous centre line to give the mandatory 1-metre passing distance?",
    options: [
      "No, you must squeeze past within 30 cm to avoid touching the white line",
      "Yes — Australian passing laws allow you to briefly cross dividing lines to give the required 1m (or 1.5m over 60 km/h) clearance, ONLY when you have a clear view and it is completely safe",
      "Yes, even around a blind crest",
      "Only if you sound your horn first",
    ],
    correctIndex: 1,
    explanation:
      "Australian road rules permit crossing continuous centre lines or painted islands ONLY when safe with clear visibility ahead specifically to give cyclists the mandatory 1m / 1.5m passing space.",
    handbookRef: "Australian Road Rules — Minimum Passing Distance Exemptions",
  },
  {
    id: "pc-006",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "You see a school bus stopped on the roadside with flashing amber warning lights. What is the biggest immediate hazard you must prepare for?",
    options: [
      "The bus reversing suddenly",
      "Children darting unexpectedly out from in front of or behind the bus across the road",
      "Slow-moving cyclists behind you",
      "The bus turning on its high beams",
    ],
    correctIndex: 1,
    explanation:
      "Children stepping out from behind a stopped bus are hidden until the last split second. Slow down early, cover your brake, and obey state 40 km/h passing-school-bus rules.",
    handbookRef: "Australian Road Safety — Passing Stopped School Buses",
  },
  {
    id: "pc-007",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "You approach a horse and rider along a semi-rural road. How should you pass safely?",
    options: [
      "Sound your horn early so the horse knows you are coming",
      "Slow down smoothly, leave plenty of wide room, avoid revving your engine or sounding your horn, and stop if the rider signals you to",
      "Pass rapidly to get out of the horse's sight quickly",
      "Flash headlights",
    ],
    correctIndex: 1,
    explanation:
      "Horses are easily startled by horns, loud exhausts, and sudden speed. Slow down smoothly, pass wide and quietly, and stop if the rider raises a hand.",
    handbookRef: "Australian Road User Handbook — Sharing the Road with Animals",
  },
  {
    id: "pc-008",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "Two bicycle riders are riding side-by-side (two abreast) in your lane on a suburban street. Is this legal?",
    options: [
      "No, cyclists must always ride single file",
      "Yes — cyclists may legally ride up to two abreast (within 1.5m of each other), and you must wait until safe to overtake with 1m/1.5m clearance",
      "Only on Sundays",
      "Only if they are wearing high-vis vests",
    ],
    correctIndex: 1,
    explanation:
      "Cyclists are legally entitled to ride up to two abreast on Australian roads. Be patient, wait for a safe clear gap, and pass with full legal clearance.",
    handbookRef: "Australian Road Rules — Rule 151 (Riding a Motorbike or Bicycle Alongside More Than 1 Other Rider)",
  },

  // =========================================================================
  // 9. DEFENSIVE DRIVING (+4)
  // =========================================================================
  {
    id: "dd-005",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "On an Australian country highway, you are preparing to overtake a 53-metre Road Train travelling at 95 km/h. What must you remember?",
    options: [
      "Tailgate closely behind the trailer to slipstream before pulling out",
      "Stay well back to see past the trailer, allow a massive clear overtaking distance (up to 1+ km), watch for wind buffeting, and never cut back in sharply",
      "Overtake on the gravel left shoulder",
      "Flash high beams until the road train stops",
    ],
    correctIndex: 1,
    explanation:
      "Overtaking an Australian Road Train at highway speed can take over 25 seconds and nearly a kilometre of clear straight road! Stay back for visibility, beware air turbulence, and only pull back in once you see the truck's entire cab in your rear-view mirror.",
    handbookRef: "Australian Outback & Heavy Vehicle Safety Guide — Road Trains",
  },
  {
    id: "dd-006",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "At night on a rural highway, an oncoming driver forgets to dip their high-beam headlights, dazzling your eyes. Where should you look to stay safely in your lane?",
    options: [
      "Stare directly at their headlights and flash yours continuously",
      "Look slightly down and toward the LEFT edge line of the road while easing off the accelerator",
      "Close your eyes for 2 seconds until they pass",
      "Swerve toward the centre line",
    ],
    correctIndex: 1,
    explanation:
      "Looking toward the white left edge line preserves your night vision and keeps your car tracking safely in your lane without being blinded by oncoming glare.",
    handbookRef: "Australian Road User Handbook — Night Driving & Glare",
  },
  {
    id: "dd-007",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "What is the '12-Second Scanning Rule' taught for Hazard Perception Tests?",
    options: [
      "Stare at your speedometer for 12 seconds every minute",
      "Continuously scan at least 12 seconds ahead down the road (plus mirrors every 8–10 seconds) to spot developing hazards early",
      "Wait 12 seconds at every Stop sign",
      "Keep your indicator on for 12 seconds before turning",
    ],
    correctIndex: 1,
    explanation:
      "Scanning 12 seconds ahead lets you detect brake lights, school zones, reversing cars, and merging traffic early enough to respond smoothly without emergency braking.",
    handbookRef: "Australian Hazard Perception Guide — Visual Scanning",
  },
  {
    id: "dd-008",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 3,
    isCriticalFail: false,
    questionText:
      "Your front tyre suffers a sudden blowout at 80 km/h. What is the safest immediate response?",
    options: [
      "Slam the foot brake hard immediately",
      "Grip the steering wheel firmly to keep straight, ease smoothly off the accelerator (do NOT slam brakes), and gently steer to the left shoulder once slowed",
      "Turn the wheel sharply to the left shoulder at 80 km/h",
      "Pull the handbrake up sharply",
    ],
    correctIndex: 1,
    explanation:
      "Slamming the brakes during a blowout can spin the car. Hold the steering wheel firmly straight, take your foot off the accelerator so engine braking slows you smoothly, then gently brake once under control.",
    handbookRef: "Australian Road User Handbook — Emergency Tyre Blowout",
  },

  // =========================================================================
  // 10. PARKING & SAFETY (+4)
  // =========================================================================
  {
    id: "ps-005",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "What is the minimum legal distance you must park away from a marked Bus Stop sign (unless signed otherwise)?",
    options: [
      "5 metres before and 5 metres after",
      "20 metres on the approach side and 10 metres on the departure side",
      "10 metres before and 20 metres after",
      "3 metres either side",
    ],
    correctIndex: 1,
    explanation:
      "Unless signs show otherwise, you must not stop within 20 metres BEFORE (approach side) or 10 metres AFTER (departure side) a bus stop sign so buses can pull cleanly alongside the kerb.",
    handbookRef: "Australian Road Rules — Rule 195 (Stopping At or Near a Bus Stop)",
  },
  {
    id: "ps-006",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "How close to a fire hydrant or Australia Post mail box are you legally permitted to park?",
    options: [
      "Right beside them if you stay in the car",
      "At least 1 metre from a fire hydrant and at least 3 metres from an Australia Post mail box",
      "At least 10 metres from both",
      "At least 0.5 metres from both",
    ],
    correctIndex: 1,
    explanation:
      "Leave at least 1 metre clear on either side of a fire hydrant/plug and at least 3 metres clear of a public post box.",
    handbookRef: "Australian Road Rules — Rule 194 & Rule 199",
  },
  {
    id: "ps-007",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "When parking facing DOWNHILL next to a kerb on a steep Australian street (left side of the road), which way should you turn your front wheels?",
    options: [
      "Turn front wheels sharply to the LEFT (toward the kerb) so the kerb stops the car if brakes fail",
      "Turn front wheels sharply to the RIGHT (into traffic)",
      "Leave wheels completely straight",
      "Wheels direction does not matter on hills",
    ],
    correctIndex: 0,
    explanation:
      "Parking downhill on the left: turn wheels LEFT toward the kerb so if the handbrake ever slips, the front tyre gently rolls into the kerb instead of down the street into traffic.",
    handbookRef: "Australian Road User Handbook — Parking on Hills",
  },
  {
    id: "ps-008",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "When parked parallel to the kerb, how far must you leave clear before and after a marked pedestrian crossing (unless signed otherwise)?",
    options: [
      "5 metres before and 5 metres after",
      "20 metres on the approach side and 10 metres on the departure side",
      "2 metres before and 2 metres after",
      "No setback is required",
    ],
    correctIndex: 1,
    explanation:
      "Never park within 20 metres before or 10 metres after a pedestrian crossing — parked cars block drivers' view of pedestrians about to step onto the crossing.",
    handbookRef: "Australian Road Rules — Rule 172 (Stopping on or Near a Pedestrian Crossing)",
  },
];
