import { Question } from "./states";

/**
 * Question Bank Part 2 — 60 New Unique Australian Road-Rule Questions
 * Categories 6 to 10 (12 questions each):
 *   6. Alcohol, Drugs & Fatigue
 *   7. Licensing & Penalties
 *   8. Pedestrians & Cyclists
 *   9. Defensive Driving
 *  10. Parking & Safety
 */
export const QUESTION_BANK_PART_2: Question[] = [
  // =========================================================================
  // 6. ALCOHOL, DRUGS & FATIGUE (+12)
  // =========================================================================
  {
    id: "ad-101",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "How much pure alcohol is in ONE Australian Standard Drink?",
    options: [
      "5 grams of pure alcohol",
      "10 grams of pure alcohol (e.g., a 285 mL middy/pot of full-strength beer or 100 mL small wine)",
      "25 grams of pure alcohol",
      "One full pint glass regardless of beer strength",
    ],
    correctIndex: 1,
    explanation:
      "One Australian Standard Drink contains 10 grams of pure alcohol — many restaurant wine pours (150–200 mL) and pints of full-strength beer actually equal 1.5 to 2+ standard drinks!",
    handbookRef: "Australian Alcohol Guidelines — Standard Drinks",
  },
  {
    id: "ad-102",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "Can you still have a Blood Alcohol Concentration (BAC) above 0.00% the morning AFTER a heavy night of drinking, even after 7 hours of sleep?",
    options: [
      "No, sleep always resets BAC to 0.00%",
      "Yes — the human liver clears roughly only 1 standard drink per hour, so BAC can remain above 0.00% well into the next morning",
      "Only if you didn't eat breakfast",
      "No, brushing your teeth removes alcohol from your breath",
    ],
    correctIndex: 1,
    explanation:
      "Because the body processes roughly 1 standard drink per hour, heavy evening drinking can leave a Learner or Provisional driver well above their 0.00% limit the following morning.",
    handbookRef: "Australian Road Safety — Next-Morning BAC Risk",
  },
  {
    id: "ad-103",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "What happens if you refuse to take a police roadside breath test or oral fluid (saliva) drug test in Australia?",
    options: [
      "You receive a small $50 warning",
      "Refusing a breath or drug test is a serious criminal offence carrying penalties equal to or harsher than high-range drink driving, including immediate licence disqualification",
      "Police must let you drive home first",
      "You can request to take it the next day",
    ],
    correctIndex: 1,
    explanation:
      "Refusing or failing to provide a breath or roadside saliva sample attracts maximum-tier fines, immediate disqualification, and potential court penalties.",
    handbookRef: "Australian Road Traffic Acts — Refusal of Breath/Drug Analysis",
  },
  {
    id: "ad-104",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "For a Learner or Provisional driver (0.00% BAC limit), how many standard drinks can you safely consume before driving?",
    options: [
      "1 light beer with food",
      "NONE — zero alcohol is permitted at any time",
      "1 drink per hour",
      "Half a glass of wine",
    ],
    correctIndex: 1,
    explanation:
      "All Learner and P1/P2 drivers across Australia must maintain an absolute 0.00% BAC — do not consume any alcohol before driving.",
    handbookRef: "Australian Road Rules — Novice Zero Alcohol Requirement",
  },
  {
    id: "ad-105",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "During which hours of the 24-hour body clock (circadian rhythm) is driver fatigue crash risk statistically HIGHEST?",
    options: [
      "Between 9:00 AM and 11:00 AM",
      "Late at night / early morning (roughly midnight to 6:00 AM) and during the mid-afternoon slump (2:00 PM to 4:00 PM)",
      "Between 5:00 PM and 7:00 PM",
      "Only on weekends",
    ],
    correctIndex: 1,
    explanation:
      "Your body is biologically programmed to sleep between midnight and 6 AM, with a secondary drowsiness dip mid-afternoon — avoid long solo trips during these windows.",
    handbookRef: "Australian Driver Fatigue Research — Circadian Rhythm",
  },
  {
    id: "ad-106",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "How does being awake for 17 consecutive hours affect your driving performance compared to Blood Alcohol Concentration?",
    options: [
      "It has no measurable effect",
      "It impairs reaction time and judgment similarly to driving with a 0.05% BAC (and 24 hours awake equals roughly 0.10% BAC!)",
      "It makes you more alert",
      "It only affects highway driving",
    ],
    correctIndex: 1,
    explanation:
      "Sleep deprivation acts like alcohol on the brain: 17 hours without sleep matches ~0.05% BAC impairment, and 24 hours without sleep matches ~0.10% BAC.",
    handbookRef: "Australian Road Safety Foundation — Fatigue vs Alcohol",
  },
  {
    id: "ad-107",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "You are planning a 7-hour regional road trip with a supervising driver. What is the safest fatigue-prevention plan?",
    options: [
      "Drive straight through with loud music and cold air-con",
      "Get a full night's sleep beforehand, schedule 15-minute breaks every 2 hours, share driving, and cap total driving at 8–10 hours per day",
      "Drink 4 energy drinks before departing at midnight",
      "Open all windows when you feel drowsy",
    ],
    correctIndex: 1,
    explanation:
      "Fresh air, music, and caffeine only briefly mask tiredness. Good pre-trip sleep, regular 2-hour breaks, and driver swaps are the only reliable protection.",
    handbookRef: "Australian Road User Handbook — Managing Long Trips",
  },
  {
    id: "ad-108",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "How does cannabis (THC) affect a driver's ability on the road?",
    options: [
      "It improves calm focus and lane positioning",
      "It slows reaction time, impairs distance/speed judgment, reduces concentration, and can remain detectable in saliva well after feeling 'normal'",
      "It has zero effect once 30 minutes have passed",
      "It only affects manual vehicles",
    ],
    correctIndex: 1,
    explanation:
      "Driving with detectable THC in your system is illegal across Australia and significantly elevates crash risk by slowing hazard perception and lane control.",
    handbookRef: "Australian Roadside Drug Testing — Cannabis & Driving",
  },
  {
    id: "ad-109",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are taking over-the-counter cold-and-flu tablets or antihistamines from a supermarket. Could these impair your driving?",
    options: [
      "No, only prescription medicines cause drowsiness",
      "Yes — many common cold/allergy/pain medications cause severe drowsiness and blurred focus; always check the warning label first",
      "Only if taken with coffee",
      "Never during daytime",
    ],
    correctIndex: 1,
    explanation:
      "Non-prescription antihistamines, cold tablets, and strong painkillers often induce drowsiness. Always read packaging warnings or ask a pharmacist.",
    handbookRef: "Australian Road User Handbook — Over-the-Counter Medicines",
  },
  {
    id: "ad-110",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "Why do stimulants like methamphetamine or ecstasy create extreme road danger?",
    options: [
      "They keep drivers completely safe all night",
      "They trigger overconfidence, aggressive risk-taking, distorted perception, and sudden severe fatigue crashes when wearing off",
      "They improve peripheral vision",
      "They only affect steering at low speeds",
    ],
    correctIndex: 1,
    explanation:
      "Stimulants cause erratic speeding, impaired judgment, agitation, and sudden exhaustion crashes — police test for methamphetamine, MDMA, and THC nationwide.",
    handbookRef: "Australian Road Safety — Illicit Stimulants",
  },
  {
    id: "ad-111",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "You start feeling heavy eyelids and drifting toward the kerb 40 minutes from home. What is the BEST immediate action?",
    options: [
      "Push through the last 40 minutes quickly",
      "Pull over safely into a rest bay or quiet street, park securely, and take a 15–20 minute power nap or swap drivers",
      "Turn up the bass on the car stereo",
      "Tailgate a truck to stay awake",
    ],
    correctIndex: 1,
    explanation:
      "Pulling over safely for a 15–20 minute power nap (or swapping drivers) is proven to dramatically reduce microsleep risk.",
    handbookRef: "Australian Road Safety — Power Naps for Fatigue",
  },
  {
    id: "ad-112",
    states: ["ALL"],
    category: "Alcohol, Drugs & Fatigue",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "What happens to a driver's vision and hazard scanning even at a low BAC of 0.05%?",
    options: [
      "Peripheral vision improves",
      "Tunnel vision sets in, eye focus slows, stopping distance lengthens, and crash risk roughly doubles",
      "Only night vision changes",
      "No measurable change occurs below 0.08%",
    ],
    correctIndex: 1,
    explanation:
      "Even at 0.05% BAC, peripheral scanning narrows, reaction times slow, and drivers underestimate their own speed — which is why novice drivers have a 0.00% limit.",
    handbookRef: "Australian Road Safety — Effects of Alcohol on Vision",
  },

  // =========================================================================
  // 7. LICENSING & PENALTIES (+12)
  // =========================================================================
  {
    id: "lp-101-wa",
    states: ["WA"],
    category: "Licensing & Penalties",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "In Western Australia, what is the minimum number of supervised logbook driving hours required before sitting your Practical Driving Assessment (PDA) if you are under 25?",
    options: [
      "25 hours (including 2 night hours)",
      "50 hours (including at least 5 hours of night driving)",
      "100 hours (including 20 night hours)",
      "120 hours",
    ],
    correctIndex: 1,
    explanation:
      "WA learner drivers under 25 must log at least 50 supervised driving hours, including a minimum of 5 hours at night, plus pass the Hazard Perception Test (HPT) before getting P-plates.",
    handbookRef: "WA Department of Transport — Learn&Log Requirements",
  },
  {
    id: "lp-102-nsw",
    states: ["NSW", "VIC"],
    category: "Licensing & Penalties",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "In NSW and Victoria, how many supervised logbook hours must a Learner driver under 21/25 complete before taking the practical driving test?",
    options: [
      "50 hours (5 night)",
      "75 hours (10 night)",
      "120 hours (including at least 20 hours of night driving)",
      "80 hours (15 night)",
    ],
    correctIndex: 2,
    explanation:
      "Both NSW (under 25) and Victoria (under 21) require 120 supervised driving hours, including a minimum of 20 hours of night driving.",
    handbookRef: "Transport for NSW / VicRoads — 120-Hour Logbook Requirement",
  },
  {
    id: "lp-103-qld",
    states: ["QLD"],
    category: "Licensing & Penalties",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "In Queensland, how many supervised logbook driving hours are required for a Learner driver under 25?",
    options: [
      "50 hours (5 night)",
      "75 hours (15 night)",
      "100 hours (including at least 10 hours of night driving)",
      "120 hours (20 night)",
    ],
    correctIndex: 2,
    explanation:
      "Queensland learner drivers under 25 must complete 100 supervised hours, including at least 10 hours at night, recorded in the official QLD logbook.",
    handbookRef: "TMR Queensland — Learner Logbook (100 Hours)",
  },
  {
    id: "lp-104-sa",
    states: ["SA"],
    category: "Licensing & Penalties",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "In South Australia, how many supervised driving hours must a Learner complete before progressing to P1?",
    options: [
      "50 hours (5 night)",
      "75 hours (including at least 15 hours of night driving)",
      "100 hours (10 night)",
      "120 hours (20 night)",
    ],
    correctIndex: 1,
    explanation:
      "South Australia requires 75 supervised driving hours, including at least 15 hours at night.",
    handbookRef: "MyLicence SA — Companion Logbook (75 Hours)",
  },
  {
    id: "lp-105",
    states: ["ALL"],
    category: "Licensing & Penalties",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "As a Learner driver, are you legally allowed to use Apple CarPlay, Android Auto, or voice-activated Bluetooth calls while driving?",
    options: [
      "Yes, hands-free Bluetooth is always legal for Learners",
      "No — Learner (and P1) drivers are strictly prohibited from using ANY mobile phone functions including hands-free, loudspeaker, or Bluetooth messaging/calls",
      "Yes, only for answering calls from parents",
      "Yes, on roads under 60 km/h",
    ],
    correctIndex: 1,
    explanation:
      "Across Australian states, Learners and Red P1 drivers face a total ban on all phone functions — including hands-free Bluetooth calls and texting — to eliminate cognitive distraction.",
    handbookRef: "Australian Novice Driver Mobile Phone Bans",
  },
  {
    id: "lp-106",
    states: ["ALL"],
    category: "Licensing & Penalties",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "In most Australian states (such as WA, NSW, VIC, QLD, SA), what is the demerit point limit for a Red P1 Provisional driver (compared to 12 points for a full licence)?",
    options: [
      "12 points",
      "Only 4 demerit points (or 5 in VIC within 12 months) — meaning ONE mobile phone or speeding offence can suspend your licence!",
      "10 points",
      "8 points",
    ],
    correctIndex: 1,
    explanation:
      "Novice drivers have very low demerit thresholds (typically 4 points in WA/NSW/QLD/SA, 5 in VIC) — a single high-penalty offence like touching a phone or speeding can immediately trigger licence suspension.",
    handbookRef: "Australian Graduated Licensing — Novice Demerit Limits",
  },
  {
    id: "lp-107",
    states: ["ALL"],
    category: "Licensing & Penalties",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "Why do most Australian states impose night-time peer-passenger restrictions on newly licensed Red P1 drivers?",
    options: [
      "To save fuel at night",
      "Crash statistics prove young drivers carrying multiple peer passengers late at night face a dramatically higher fatal crash risk due to distraction and peer pressure",
      "Because car headlights do not work well with heavy loads",
      "To reduce city parking congestion",
    ],
    correctIndex: 1,
    explanation:
      "Peer passengers late at night multiply crash risk for newly solo P1 drivers — obeying passenger and night curfew rules (e.g. WA midnight–5 AM red-P restriction, NSW/VIC/QLD/SA peer limits) saves lives.",
    handbookRef: "Australian Graduated Driver Licensing — P1 Passenger & Night Rules",
  },
  {
    id: "lp-108",
    states: ["ALL"],
    category: "Licensing & Penalties",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "If you are involved in a minor traffic crash where another vehicle or property is damaged, what are you legally required to do immediately?",
    options: [
      "Drive away if your car still runs",
      "Stop safely at the scene, check for injuries (call 000 if anyone is hurt), and exchange your name, address, and vehicle registration details with the other driver/owner",
      "Leave only your first name on a note",
      "Wait until the next day to report anything",
    ],
    correctIndex: 1,
    explanation:
      "Stopping after any crash, rendering assistance to injured people, and exchanging full contact/registration details is mandatory by law. Leaving the scene is a serious hit-and-run offence.",
    handbookRef: "Australian Road Rules — Rule 287 (Duties of a Driver Involved in a Crash)",
  },
  {
    id: "lp-109",
    states: ["ALL"],
    category: "Licensing & Penalties",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "Is a Learner driver permitted to tow a heavy boat trailer or caravan on public roads?",
    options: [
      "Yes, up to 3.5 tonnes anywhere",
      "In most states (NSW, VIC, SA, ACT, TAS), Learners are strictly prohibited from towing ANY trailer — always verify state towing bans before attaching a trailer",
      "Yes, as long as L-plates are on the front only",
      "Yes, on 110 km/h highways",
    ],
    correctIndex: 1,
    explanation:
      "Towing dramatically alters braking distance, sway, and reversing geometry — most Australian states prohibit Learner drivers from towing trailers.",
    handbookRef: "State Learner Licence Conditions — Towing Restrictions",
  },
  {
    id: "lp-110",
    states: ["ALL"],
    category: "Licensing & Penalties",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "What is the Australian national emergency telephone number to call for Police, Fire, or Ambulance at a serious road crash?",
    options: ["911", "999", "000 (Triple Zero — or 112 from mobile phones)", "131 444"],
    correctIndex: 2,
    explanation:
      "Dial 000 (Triple Zero) for life-threatening emergencies across Australia (112 also connects on GSM mobile networks).",
    handbookRef: "Australian Emergency Services — Triple Zero (000)",
  },
  {
    id: "lp-111",
    states: ["ALL"],
    category: "Licensing & Penalties",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "What can happen if a Learner driver is caught driving WITHOUT a qualified supervising driver beside them?",
    options: [
      "A polite verbal reminder only",
      "Heavy fines, demerit points, potential vehicle impoundment, licence suspension/disqualification, and voided car insurance",
      "No penalty if driving less than 2 km to the shops",
      "Only a $25 administrative fee",
    ],
    correctIndex: 1,
    explanation:
      "Driving unaccompanied as a Learner is treated as driving unlicensed — carrying severe fines, demerit points, disqualification, and zero insurance cover in a crash.",
    handbookRef: "Australian Road Traffic Acts — Unaccompanied Learner Offence",
  },
  {
    id: "lp-112",
    states: ["ALL"],
    category: "Licensing & Penalties",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "Before driving a vehicle for your Practical Driving Assessment (PDA), what vehicle roadworthiness defects can cause the assessor to cancel your test immediately?",
    options: [
      "A dusty dashboard",
      "Bald tyres (<1.5mm tread), broken brake lights/indicators, cracked windscreen obstructing vision, faulty horn, or missing L-plates",
      "Half a tank of petrol",
      "Having an automatic gearbox",
    ],
    correctIndex: 1,
    explanation:
      "Always pre-check brake lights, indicators, headlights, horn, wipers, tyre tread (>=1.5mm), seatbelts, and visible front/rear L-plates before arriving at the licensing centre.",
    handbookRef: "State Practical Driving Test — Pre-Drive Vehicle Inspection",
  },

  // =========================================================================
  // 8. PEDESTRIANS & CYCLISTS (+12)
  // =========================================================================
  {
    id: "pc-101",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "You are driving through a suburban street near a park where a soccer ball bounces out onto the road. What should you anticipate immediately?",
    options: [
      "Drive over the ball at normal speed",
      "Brake smoothly and prepare to stop — a child frequently chases a ball straight onto the road without looking",
      "Accelerate past before anyone reaches the kerb",
      "Honk loudly without slowing",
    ],
    correctIndex: 1,
    explanation:
      "A rolling ball is one of the strongest visual cues in Australian Hazard Perception Tests — slow immediately and scan between parked cars for children running out.",
    handbookRef: "Australian Hazard Perception Guide — Child Pedestrian Cues",
  },
  {
    id: "pc-102",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "A pedestrian using a white cane or accompanied by a guide dog steps onto the road at an unmarked corner. What must you do?",
    options: [
      "Sound your horn gently so they know where you are",
      "Slow down and give way completely, stopping cleanly without revving or honking so they can cross safely",
      "Pass slowly behind them",
      "Only stop at zebra crossings",
    ],
    correctIndex: 1,
    explanation:
      "Pedestrians who are blind or have low vision rely on predictable traffic flow and hearing — stop calmly, give generous room, and avoid startling them with your horn.",
    handbookRef: "Australian Road User Handbook — Vulnerable Pedestrians",
  },
  {
    id: "pc-103",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are turning left across a marked bicycle lane where a cyclist is travelling straight ahead beside or slightly behind your left side. Who has priority?",
    options: [
      "You have priority because you indicated left",
      "The cyclist going straight in the bicycle lane has priority — check your left mirror AND left blind-spot Head Check, and give way before turning across",
      "Whoever reaches the corner first",
      "Cyclists must always stop for left-turning cars",
    ],
    correctIndex: 1,
    explanation:
      "Left-hooking a cyclist is one of the most common urban collisions. Always check your left mirror and perform a left shoulder Head Check, yielding to cyclists continuing straight.",
    handbookRef: "Australian Road Rules — Rule 148 & Turning Across Bike Lanes",
  },
  {
    id: "pc-104",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "Are e-scooter (e-rideable) riders and mobility scooter users classified as vulnerable road users who require extra space and patience?",
    options: [
      "No, they must always jump onto the grass when cars approach",
      "Yes — slow down, give generous passing clearance (1m/1.5m), and anticipate sudden wobbles around potholes or grates",
      "Only inside school zones",
      "Only at night",
    ],
    correctIndex: 1,
    explanation:
      "E-rideables, cyclists, and mobility scooters have small wheels sensitive to potholes and drain grates — give wide clearance and cover your brake near them.",
    handbookRef: "Australian Road Safety — Vulnerable Road Users",
  },
  {
    id: "pc-105",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are driving past a row of parked cars along a busy café strip on Friday night. Why should you keep at least 1 metre buffer from the parked cars where possible?",
    options: [
      "To avoid scraping your hubcaps",
      "To protect against sudden car doors opening ('dooring') and pedestrians stepping out unseen from between parked vehicles",
      "To stay closer to oncoming traffic",
      "So you can drive 10 km/h faster",
    ],
    correctIndex: 1,
    explanation:
      "Leaving a 'door-zone' buffer and scanning for brake lights, heads inside parked cars, and feet under vehicles protects you from sudden door openings and pedestrians.",
    handbookRef: "Australian Defensive Driving — Buffer Zones & Scanning",
  },
  {
    id: "pc-106",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "In a narrow lane without a footpath (or a Shared Zone), pedestrians are walking along the road ahead of you. What must you do?",
    options: [
      "Rev your engine so they move faster",
      "Slow to walking pace (<=10 km/h in Shared Zones), give way to pedestrians, and pass only when there is plenty of clear safe room",
      "Pass within 20 cm at 30 km/h",
      "Flash high beams",
    ],
    correctIndex: 1,
    explanation:
      "Pedestrians have complete right of way in Shared Zones and car parks — match a slow crawling pace and wait patiently until clear.",
    handbookRef: "Australian Road Rules — Rule 83 (Giving Way to Pedestrians in a Shared Zone)",
  },
  {
    id: "pc-107",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You are reversing out of a home driveway with tall hedges blocking your view of the footpath. What is the safest procedure?",
    options: [
      "Reverse quickly so you spend less time blocking the street",
      "Walk around your car first to check for small children/pets, creep out very slowly stopping before the footpath to look both ways, or have a spotter guide you",
      "Sound the horn continuously and back straight out",
      "Rely solely on the reversing camera without looking around",
    ],
    correctIndex: 1,
    explanation:
      "Driveway run-overs tragically injure young children in blind zones below rear windows. Check behind your car before entering, creep slowly, use mirrors + head checks + camera together, and give way to footpath users.",
    handbookRef: "Australian Road Safety — Driveway Safety & Blind Zones",
  },
  {
    id: "pc-108",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "Why might a cyclist legally ride near the centre of a narrow traffic lane ('taking the lane') instead of hugging the far-left gutter?",
    options: [
      "To annoy car drivers",
      "To avoid opening car doors ('door zone'), broken glass/grates, or narrow pinch points where it is unsafe for a car to squeeze past in the same lane",
      "Because cyclists are not allowed near kerbs",
      "Only during race events",
    ],
    correctIndex: 1,
    explanation:
      "Cyclists may legally occupy the full lane for safety around hazards or narrow bridges — wait patiently until you can overtake cleanly with 1m / 1.5m clearance.",
    handbookRef: "Australian Road Rules — Cyclists Taking the Lane",
  },
  {
    id: "pc-109",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "At a divided road with a central pedestrian refuge island, a pedestrian is crossing YOUR half of the road on a zebra crossing. When may you proceed?",
    options: [
      "As soon as you can squeeze behind them",
      "Only once the pedestrian has safely stepped off your carriageway onto the central island or kerb",
      "Whenever they wave you through while still in your lane",
      "At 20 km/h right behind their heels",
    ],
    correctIndex: 1,
    explanation:
      "Wait completely clear until the pedestrian has exited your side of the crossing onto the refuge island or footpath.",
    handbookRef: "Australian Road Rules — Rule 81 (Pedestrian Crossings)",
  },
  {
    id: "pc-110",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "When driving past an entertainment district or pub precinct late on Saturday night, what extra pedestrian hazard should you watch for?",
    options: [
      "Pedestrians always use zebra crossings carefully at night",
      "Intoxicated pedestrians wearing dark clothing may step suddenly into traffic or misjudge your speed — reduce speed and scan kerbs constantly",
      "Only watch traffic lights",
      "Use high-beam headlights in the city centre",
    ],
    correctIndex: 1,
    explanation:
      "Late-night urban areas carry high risk of impaired pedestrians stepping off kerbs unexpectedly — drop your speed slightly and scan footpaths proactively.",
    handbookRef: "Australian Defensive Driving — Night Pedestrian Scanning",
  },
  {
    id: "pc-111",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "When must a bicycle rider display a flashing or steady white front light and red rear light?",
    options: [
      "Never — only reflectors are required",
      "At night and in hazardous low-visibility weather conditions",
      "Only on highways over 80 km/h",
      "Only in capital city CBDs",
    ],
    correctIndex: 1,
    explanation:
      "Cyclists are required to use front white and rear red lights at night or in low visibility — though drivers must still actively scan for unlit riders at dusk.",
    handbookRef: "Australian Road Rules — Rule 259 (Riding at Night)",
  },
  {
    id: "pc-112",
    states: ["ALL"],
    category: "Pedestrians & Cyclists",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "You are approaching a school crossing supervisor stepping onto the road holding a red 'STOP' sign. Where must you stop?",
    options: [
      "Right beside the supervisor",
      "Before the white stop line (or clear of the crossing) and stay completely stationary until ALL pedestrians AND the supervisor have left the crossing",
      "Move off as soon as the last child passes your bonnet",
      "Slow to 10 km/h and creep across",
    ],
    correctIndex: 1,
    explanation:
      "At supervised school crossings, remain stopped behind the line until EVERY child AND the crossing guard have stepped fully back onto the footpath.",
    handbookRef: "Australian Road Rules — Rule 80 (Children's Crossings)",
  },

  // =========================================================================
  // 9. DEFENSIVE DRIVING (+12)
  // =========================================================================
  {
    id: "dd-101",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "Another car is tailgating dangerously close behind you on a single-lane road. What is the safest defensive driving response?",
    options: [
      "Brake-check them sharply to teach them a lesson",
      "Stay calm, gently increase your OWN following gap ahead (to 4+ seconds) so you never have to brake abruptly, and pull over safely when possible to let them pass",
      "Speed up 20 km/h over the limit to get away",
      "Turn on your rear fog lights and gesture out the window",
    ],
    correctIndex: 1,
    explanation:
      "Increasing the space in front of you gives you room to brake gradually so the tailgater does not rear-end you — never brake-check or speed up.",
    handbookRef: "Australian Defensive Driving — Handling Tailgaters",
  },
  {
    id: "dd-102",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "Why is the road surface often MOST slippery during the FIRST 10–15 minutes of light rain after a long dry Australian summer spell?",
    options: [
      "Tyres shrink in cool weather",
      "Water mixes with accumulated oil, rubber dust, and grime on the bitumen to form a slick greasy film before heavier rain washes it away",
      "Brakes freeze immediately",
      "Bitumen only becomes slippery during hailstorms",
    ],
    correctIndex: 1,
    explanation:
      "The first light rain lifts months of oil and tyre residue to the road surface — slow down immediately and double your following gap to 4+ seconds.",
    handbookRef: "Australian Road User Handbook — Wet Weather & Oil Film",
  },
  {
    id: "dd-103",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "You come across floodwater flowing over a low country causeway or creek crossing. What is Australia's golden floodwater rule?",
    options: [
      "Drive across slowly in first gear if you have an SUV",
      "'If it's flooded, forget it' — NEVER drive into floodwater; just 15–30 cm of moving water can float a car and hide washed-out road surfaces",
      "Follow directly behind a 4WD",
      "Accelerate rapidly to bow-wave across",
    ],
    correctIndex: 1,
    explanation:
      "Driving into floodwater is the #1 cause of flood fatalities in Australia. Even shallow flowing water can sweep vehicles away and conceal collapsed culverts.",
    handbookRef: "Australian Emergency Services — If It's Flooded, Forget It",
  },
  {
    id: "dd-104",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "You are driving behind a large semi-trailer or B-double truck and CANNOT see the truck driver's face in their side wing mirrors. What does this mean?",
    options: [
      "The truck driver has extra radar cameras covering you",
      "You are sitting directly inside the truck's massive blind spot and the driver CANNOT see you — drop back until you can see their mirrors clearly",
      "You are at the ideal following distance",
      "You should overtake on the left shoulder",
    ],
    correctIndex: 1,
    explanation:
      "'If you can't see their mirrors, they can't see you.' Stay well back behind heavy vehicles and avoid lingering beside their passenger-side blind spot.",
    handbookRef: "NHVR Australian Heavy Vehicle Blind Spots",
  },
  {
    id: "dd-105",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "While driving on an open country highway, your left wheels accidentally drop off the sealed bitumen onto a soft gravel shoulder. What is the safest way to recover?",
    options: [
      "Jerk the steering wheel sharply right to climb back on immediately",
      "Hold the steering firm and straight, ease off the accelerator gently (avoid harsh braking), slow down smoothly, then steer gradually back onto the bitumen when safe",
      "Slam the foot brake hard while turning right",
      "Accelerate hard to pull out of the gravel",
    ],
    correctIndex: 1,
    explanation:
      "Over-correcting sharply from a soft gravel edge is a classic cause of rural rollovers and head-on collisions. Ease off gas, keep straight until slowed, then gently re-enter the lane.",
    handbookRef: "Australian Rural Road Safety — Unsealed Shoulder Recovery",
  },
  {
    id: "dd-106",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "When driving in dense morning fog or heavy bushfire smoke, which headlights should you use?",
    options: [
      "High-beam headlights for maximum brightness",
      "LOW-beam headlights (and fog lights if fitted) — high beams reflect straight back off fog/smoke droplets and blind you",
      "Parking lights only",
      "No lights during daytime",
    ],
    correctIndex: 1,
    explanation:
      "High beams bounce glare straight back off fog and smoke. Always use low-beam headlights, slow dramatically, and increase following distance.",
    handbookRef: "Australian Road Rules — Rule 215 & Rule 217 (Low Beam in Fog/Smoke)",
  },
  {
    id: "dd-107",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "How frequently should a defensive driver glance at their rear-view mirror during normal straight-road cruising?",
    options: [
      "Only when reversing",
      "Every 8 to 10 seconds, plus ALWAYS immediately before braking, turning, or changing lanes",
      "Once every 5 minutes",
      "Only when hearing a siren",
    ],
    correctIndex: 1,
    explanation:
      "Regular 8–10 second mirror scans keep a live mental picture of traffic behind you so you never get caught off-guard before braking or merging.",
    handbookRef: "Australian PDA Assessment — Continuous Mirror Scanning",
  },
  {
    id: "dd-108",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "In a vehicle equipped with Anti-lock Braking System (ABS), how should you brake during a true sudden emergency stop?",
    options: [
      "Pump the brake pedal rapidly up and down",
      "Press and HOLD the brake pedal firmly and continuously (ignoring pedal pulsing/vibration) while steering smoothly around danger",
      "Pull the handbrake instead of the foot brake",
      "Tap the brakes very lightly",
    ],
    correctIndex: 1,
    explanation:
      "ABS automatically modulates brake pressure dozens of times per second to prevent wheel lockup — firm continuous pedal pressure lets ABS work while preserving steering control.",
    handbookRef: "Australian Road User Handbook — Emergency Braking with ABS",
  },
  {
    id: "dd-109",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "When you stop behind another vehicle in a queue at traffic lights, how much space should you leave between your front bumper and their rear bumper?",
    options: [
      "10 cm to pack as many cars in as possible",
      "Enough space to clearly see the rear tyres of the car ahead touching the bitumen ('Tyres and Tarmac') — giving an escape gap if they break down or someone approaches fast behind",
      "At least 15 metres",
      "Touch their towbar lightly",
    ],
    correctIndex: 1,
    explanation:
      "Leaving 'Tyres and Tarmac' space gives you room to steer around a stalled vehicle without reversing and protects against being shoved into the car ahead in a rear-end crash.",
    handbookRef: "Australian Defensive Driving — Stopped Buffer Distance",
  },
  {
    id: "dd-110",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "When must you switch on your vehicle's headlights in Australia?",
    options: [
      "Only when street lights are off",
      "Between sunset and sunrise, AND at any daytime moment when rain, fog, smoke, or overcast light prevents clearly seeing a person in dark clothing 100m away",
      "Only after 8:00 PM",
      "Only outside built-up areas",
    ],
    correctIndex: 1,
    explanation:
      "Headlights aren't just so you can see — they make YOUR car visible to oncoming traffic and pedestrians in dusk, rain, and overcast conditions.",
    handbookRef: "Australian Road Rules — Rule 215 (Using Lights When Driving at Night or in Hazardous Weather)",
  },
  {
    id: "dd-111",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "Before pulling out to overtake a vehicle on a two-way highway, why should you keep a normal 3-second gap rather than tailgating close behind them first?",
    options: [
      "Tailgating uses slightly less fuel",
      "Staying back gives a far wider sightline past the vehicle ahead to spot oncoming traffic and builds smooth acceleration space before crossing the centre line",
      "It makes your indicators brighter",
      "So you do not need to check blind spots",
    ],
    correctIndex: 1,
    explanation:
      "Tailgating blocks your own forward vision! Staying 3 seconds back lets you see far down the road cleanly before committing to overtake.",
    handbookRef: "Australian Road User Handbook — Safe Overtaking Positioning",
  },
  {
    id: "dd-112",
    states: ["ALL"],
    category: "Defensive Driving",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "While waiting at a red light or cross-street to turn right, which way should you keep your front wheels pointed until you actually start turning?",
    options: [
      "Turned sharply right toward oncoming traffic",
      "Straight ahead — so if you are rear-ended from behind, your car is NOT pushed straight into oncoming traffic!",
      "Turned sharply left toward the kerb",
      "Wheel angle does not matter while stopped",
    ],
    correctIndex: 1,
    explanation:
      "Keeping your wheels straight while waiting to turn right is a classic defensive driving lifesaver: if struck from behind, your car rolls forward instead of into oncoming lanes.",
    handbookRef: "Australian Defensive Driving — Wheel Positioning at Intersections",
  },

  // =========================================================================
  // 10. PARKING & SAFETY (+12)
  // =========================================================================
  {
    id: "ps-101",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "When parking facing UPHILL next to a kerb on the left side of an Australian street, which way should you turn your front wheels?",
    options: [
      "Turn front wheels to the RIGHT (away from the kerb) so the rear of the front tyre catches gently against the kerb if brakes slip",
      "Turn front wheels sharply to the left",
      "Keep wheels straight",
      "Leave the car in neutral without handbrake",
    ],
    correctIndex: 0,
    explanation:
      "Uphill with kerb on your left: turn wheels RIGHT (away from kerb) so rolling backward tucks the front tyre against the kerb. (Downhill = LEFT toward kerb!)",
    handbookRef: "Australian Road User Handbook — Uphill Kerb Parking",
  },
  {
    id: "ps-102",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "How close to a railway level crossing are you legally allowed to park your vehicle?",
    options: [
      "Within 5 metres",
      "No closer than 20 metres on either side of a level crossing",
      "No closer than 10 metres",
      "Right beside the boom gate",
    ],
    correctIndex: 1,
    explanation:
      "You must never stop or park within 20 metres of a railway level crossing so drivers have an unobstructed view of tracks and signals.",
    handbookRef: "Australian Road Rules — Rule 175 (Stopping on or Near a Level Crossing)",
  },
  {
    id: "ps-103",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "What is the legal rule in Australia for securing children under 7 years of age in a motor vehicle?",
    options: [
      "Children over 3 can sit in the front seat with an adult seatbelt",
      "All children under 7 MUST travel in an approved, properly fitted age- and size-appropriate child restraint or booster seat (rear-facing <6 months, forward-facing/booster up to 7 years)",
      "A parent can hold a toddler safely on their lap in the back seat",
      "Booster seats are optional on short trips under 5 km",
    ],
    correctIndex: 1,
    explanation:
      "Australian national child restraint laws mandate approved child car seats or boosters for all children up to 7 years old — never hold a child on a lap.",
    handbookRef: "Australian Road Rules — Rule 266 (Child Restraints)",
  },
  {
    id: "ps-104",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "What is the minimum legal tyre tread depth across the main tread grooves of a passenger car in Australia?",
    options: ["0.5 mm", "1.5 mm", "3.0 mm", "5.0 mm"],
    correctIndex: 1,
    explanation:
      "The legal minimum tyre tread depth in Australia is 1.5 mm (indicated by the built-in tread wear bars). Worn tyres drastically increase wet-weather aquaplaning risk.",
    handbookRef: "Australian Vehicle Standards — Minimum Tyre Tread (1.5 mm)",
  },
  {
    id: "ps-105",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "When leaving your parked car unattended (more than 3 metres away), what does Australian law require you to do?",
    options: [
      "Leave the engine running to keep the cabin cool",
      "Switch off the engine, apply the parking brake, remove the ignition key, and lock the doors (and close windows to within 2 cm where required)",
      "Leave hazard lights blinking",
      "Only apply the handbrake on hills",
    ],
    correctIndex: 1,
    explanation:
      "Leaving an unattended car unlocked, with keys inside, or with the engine idling is actually an offence under Australian Road Rule 213!",
    handbookRef: "Australian Road Rules — Rule 213 (Making a Motor Vehicle Secure)",
  },
  {
    id: "ps-106",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "Are you allowed to stop across a residential driveway (even your own!) blocking the footpath/crossover?",
    options: [
      "Yes, if it is your own house",
      "No — you must not stop on or across a driveway or footpath crossover (except briefly for up to 2 minutes to drop off/pick up passengers while staying within 3m of the vehicle)",
      "Yes, if you leave a note on the windscreen",
      "Yes, overnight after 7 PM",
    ],
    correctIndex: 1,
    explanation:
      "Parking across a driveway or footpath blocks pedestrians, prams, wheelchairs, and emergency access — it is illegal even across your own driveway!",
    handbookRef: "Australian Road Rules — Rule 198 (Obstructing Access to and from a Footpath or Driveway)",
  },
  {
    id: "ps-107",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "When parking in a 45-degree or 90-degree angle bay signed 'REAR TO KERB', how must you position your car?",
    options: [
      "Drive nose-first into the bay",
      "Reverse into the bay so the rear of your car faces the kerb and you can drive forward out cleanly",
      "Either way is fine",
      "Park parallel across two bays",
    ],
    correctIndex: 1,
    explanation:
      "'Rear to Kerb' angle parking requires reversing into the bay so you have clear forward visibility when exiting into traffic.",
    handbookRef: "Australian Road Rules — Rule 210 (Angle Parking)",
  },
  {
    id: "ps-108",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "When driving with a pet dog in your car, what is the legal and safe rule?",
    options: [
      "Small dogs may sit on the driver's lap while steering",
      "Animals must NEVER sit on the driver's lap or interfere with controls — restrain pets properly in the back seat with a pet harness or cargo barrier",
      "Dogs may sit freely in the front footwell",
      "Only large dogs need restraint",
    ],
    correctIndex: 1,
    explanation:
      "Driving with an animal on your lap is strictly illegal across Australia, and unrestrained pets become dangerous projectiles in sudden braking.",
    handbookRef: "Australian Road Rules — Rule 297 (Driver to Have Proper Control of a Vehicle)",
  },
  {
    id: "ps-109",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 2,
    isCriticalFail: false,
    questionText:
      "What does a parking sign showing '2P  8:30am–5:30pm  MON–FRI' mean on a Sunday afternoon?",
    options: [
      "No stopping on Sunday",
      "The 2-hour parking limit applies ONLY Monday–Friday 8:30 AM–5:30 PM, so unrestricted legal parking applies on Sunday (unless another sign states otherwise)",
      "Maximum 2-minute drop-off on Sunday",
      "Paid parking only on weekends",
    ],
    correctIndex: 1,
    explanation:
      "Time-limited parking signs apply strictly during the days and hours printed on the sign — outside those times, normal safe parking rules apply.",
    handbookRef: "Australian Road Rules — Rule 205 (Parking for Longer Than Indicated)",
  },
  {
    id: "ps-110",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 1,
    isCriticalFail: false,
    questionText:
      "You experience a mechanical breakdown on a 100 km/h freeway. What is the safest sequence of actions?",
    options: [
      "Stop immediately in the right-hand lane and open your bonnet",
      "Signal left, steer as far left onto the emergency shoulder as possible, switch on hazard warning lights, exit via the kerbside (left) doors away from traffic, and stand safely behind the guardrail",
      "Stand behind the car waving at approaching trucks",
      "Sit inside the car in the middle lane with lights off",
    ],
    correctIndex: 1,
    explanation:
      "Move completely off live lanes onto the left emergency shoulder, switch hazard lights on, exit away from traffic on the left side, and wait behind the safety barrier while calling roadside assistance.",
    handbookRef: "Australian Freeway Safety — Breakdown Procedure",
  },
  {
    id: "ps-111",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 2,
    isCriticalFail: true,
    questionText:
      "How must loose cargo, surfboards, or furniture carried on a roof rack or ute tray be secured?",
    options: [
      "Held down by a passenger's arm out the window",
      "Properly tied down with rated straps/ropes so it cannot shift, fall, or protrude dangerously — and attach a bright red flag (at least 300x300 mm) if a load projects >1.2m past the rear",
      "Heavy items do not need straps under 60 km/h",
      "Loose blankets on top are sufficient",
    ],
    correctIndex: 1,
    explanation:
      "Unsecured loads falling onto highways cause deadly crashes and carry heavy fines. Always strap loads tightly and mark rear overhangs >1.2m with a bright red warning flag (or red light at night).",
    handbookRef: "Australian Road Rules — Rule 292 (Insecure or Overhanging Load)",
  },
  {
    id: "ps-112",
    states: ["ALL"],
    category: "Parking & Safety",
    difficulty: 1,
    isCriticalFail: true,
    questionText:
      "May you stop or park in a bay marked with the International Symbol of Access (wheelchair disability permit bay) for 'just 2 minutes' if you do not hold a valid permit?",
    options: [
      "Yes, if you leave hazard lights on and stay nearby",
      "No — stopping in a disability parking bay without displaying a valid permit is illegal at any time and attracts steep fines",
      "Yes, after 6 PM",
      "Yes, if there are other empty disability bays",
    ],
    correctIndex: 1,
    explanation:
      "Disability parking bays are reserved strictly for vehicles displaying a valid mobility parking permit at all times.",
    handbookRef: "Australian Road Rules — Rule 203 (Stopping in a Parking Area for People with Disabilities)",
  },
];
