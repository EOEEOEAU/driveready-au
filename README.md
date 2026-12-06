# DriveReady AU

**Gamified Australian Driving Test Prep, 2D Left-Hand-Drive PDA Simulator & Real-World Supervisor Assessor Mode.**

## Features

1. **All 8 Australian States & Territories (`WA`, `NSW`, `VIC`, `QLD`, `SA`, `TAS`, `ACT`, `NT`)**
   - Exact test formats, pass marks (including QLD 90% Give Way / 80% General & SA 100% Give Way), Learner max speeds, default built-up speed limits (NT 60 km/h vs 50 km/h elsewhere), school zone limits & hours, U-turn at traffic lights variations (VIC override), VIC Hook Turns, and state logbook hour targets.

2. **Gamified Theory Engine & Pass Readiness Meter**
   - Weighted Pass Readiness gauge: `60% Category Mastery + 25% Recent Mock Exam Pass Rate + 15% 2D Simulator Pass Rate` (+5% Red Flag Vault Boss Clear bonus).
   - **Modes:** State Mock Exam, Sudden Death Survival (Instant-Fail modal), Red Flag Boss Battle, 2-Minute Daily Commute (Daily Streak + Streak Freezes), and 10-Category Drill.
   - Procedural Australian Left-Hand-Drive SVG road diagrams (`IntersectionSVG.tsx`).
   - SM-2 spaced repetition with hybrid Supabase + automatic `localStorage` fallback.

3. **60 FPS 2D Top-Down PDA Driving Simulator**
   - Strict Australian Left-Hand-Drive physics with desktop keyboard (`W/A/S/D`, `Q/E` indicators, `M` Mirror Glance, `Space/H` Head Check) and responsive mobile touch controls.
   - **Observation Mechanics:** Rear-View Mirror HUD popup & Blind-Spot Head Check vision cone revealing hidden cyclists/vehicles.
   - **3 Playable Scenarios:** Suburban Stop & Give Way (`>=1.5s` full stop hold), Multi-Lane Clockwise Roundabout, and 40 km/h School Zone & Hazard Lane Merge.
   - Live **7-Item WA PDA Assessor State Machine** (`Flow`, `Look Behind`, `Movement`, `Path`, `Responsiveness`, `Signal`, `Vehicle Management`) with realistic PDA Scorecard & timestamped event log.

4. **Real-World Supervisor "Assessor Mode"**
   - Mandatory passenger-only Australian road safety gate.
   - 6 Real-world supervised driving quests, silent thumb-friendly passenger scorecard, automatic state logbook hour logging, and Gemini-powered 3-bullet coaching debrief with Web Speech API voice coach.

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The entire app runs 100% locally out-of-the-box with `localStorage` persistence and graceful static AI coaching fallbacks.

## Optional Environment Variables

Copy `.env.example` to `.env.local` to enable cloud sync and live Gemini AI coaching:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
GEMINI_API_KEY=
```

- Run `supabase/schema.sql` in your Supabase SQL Editor to create the tables and RLS policies.
- Run `npm run generate:questions` (with `GEMINI_API_KEY` set) to expand the seed bank to 360+ validated questions in `src/data/generatedQuestions.json`.
