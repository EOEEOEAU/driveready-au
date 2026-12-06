# DriveReady AU — Onboarding Guideline (English)

**Platform URL:** https://drivereadyau.netlify.app  
**Audience:** Australian Learner Drivers (Zero-Knowledge to Test-Ready) & Driving Trainers  
**Supported States & Territories:** NSW, VIC, QLD, WA, SA, TAS, ACT, NT

---

## 1. Before You Begin (Requirements)
- **Browser:** Latest Chrome, Edge, Safari, or Firefox (desktop or mobile).
- **Account:** A valid **Google account** (DriveReady AU uses Google-only sign-up and sign-in; email/password registration is disabled for security).
- **Optional Camera & Audio:**
  - Speakers/headphones recommended for realistic engine RPM, indicator relay clicks, horn, and ADAS chimes in the 2D Simulator.
  - Optional webcam for **Head Cam** mirror/blind-spot tracking (processed 100% locally in your browser; video is never uploaded).

---

## 2. Step-by-Step Account Onboarding

### Step A — Pass the Human Verification Check
1. Open **https://drivereadyau.netlify.app**.
2. On the Sign-In page (or main entry), locate the **Human Verification Check** box.
3. Press and drag the yellow **L-plate** smoothly along the road track into the **green target zone**, then release.
4. Once **Human Verification Passed** appears, the **Continue with Google** button unlocks automatically for your browser session.

### Step B — Sign Up / Sign In with Google (Automatic Role Routing)
1. Click **Continue with Google** and select your Google account.
2. There are **no separate Student/Trainer tabs** — your email address automatically determines your portal:
   - **Students:** Opens the **4-Step Australian Driving Path** (`/`).
   - **Registered Driving Trainers:** Opens the **Trainer Portal** (`/trainer`) automatically.
   - *(Note: If your account is upgraded to a Trainer role in Netlify Identity, sign out and sign back in for the role to take effect.)*

---

## 3. Free Trial, Order Cart & Redeem Code Unlock

- **5-Minute Free Trial + 60-Minute Cooldown:**
  - Every newly signed-in account receives a **5-minute full-feature trial** across all functions (AI Study Plan, Theory Pool, 2D Cockpit Simulator, Mock Exams, and Trainer Tools).
  - When the 5-minute timer finishes, a **60-minute cooldown** locks all protected pages until the countdown ends.
- **Subscription Order Cart (Pending Confirmation):**
  - Visit **Plans (`/pricing`)** to add a Student or Driving Trainer plan to your **Ordering Cart** and submit an order request.
  - Submitting a cart order sets status to **Pending Confirmation** — full features do **not** unlock until your order is confirmed and you receive an official Redeem Code.
- **Unlock Unlimited Access with a Redeem Code:**
  - Enter your valid Redeem Code either on the **Plans (`/pricing`)** page or directly on the cooldown screen.
  - Valid Student codes unlock unlimited Student access; valid Trainer codes unlock unlimited Trainer Portal access immediately.

---

## 4. Student Onboarding — The 4-Step Progressive Driving Path

DriveReady AU unlocks your learning step by step so beginners never feel overwhelmed. First, select your Australian State/Territory at the top of the Dashboard (`NSW`, `VIC`, `QLD`, `WA`, `SA`, `TAS`, `ACT`, or `NT`).

### Step 1 — Zero-Knowledge Basics & AI Study Plan (`/study-plan`)
- Complete your beginner intake (current level, weekly study hours, target test date).
- Generate a state-specific **AI Study Plan** covering foundational Australian road rules, priority signs, and daily study tasks.
- Completing Step 1 automatically unlocks Step 2.

### Step 2 — Theory Pool Practice (`/quiz/practice`)
- Practise from **214 Australian road-rule questions** organized by scenario: Give Way, Roundabouts & Lanes, Traffic Signs & Markings, Speed & School Zones, Hazards, and Licensing & Penalties.
- Every answer includes a plain-English explanation and spaced-repetition tracking.
- Answering 10+ questions unlocks Step 3.

### Step 3 — 2D Cockpit Driving Simulator & Hazard Test (`/simulator`)
- Drive from behind the windscreen on curving Australian roads with chevron turn boards, reflective road studs, rear-view mirror reflection, and realistic audio.
- **Simple Controls:**
  - `W` / `Up` = Accelerate, `S` / `Down` = Brake
  - `A` / `Left` & `D` / `Right` = Steer
  - `Q` / `E` = Left / Right Indicator (or leave **Auto-Signal** enabled)
  - `H` = Horn, `Space` = Hazard Perception tap
- **Optional Head Cam:** Turn on Head Cam to practise checking your rear mirror (look up) and blind spots (turn head left/right) before turns and lane changes.
- Completing 1 simulator run unlocks Step 4.

### Step 4 — Official State Mock Exam (`/quiz/mock`) & My Trainer (`/my-trainer`)
- Take a timed mock exam calibrated to your selected state's official pass mark.
- Open **My Trainer (`/my-trainer`)** to accept your Driving Trainer's invite link, share readiness progress, and request AI or in-person driving lessons.
- *(Experienced learners who want to jump straight to any step can click **Unlock All Steps** at the bottom of the Dashboard.)*

---

## 5. Driving Trainer Onboarding (`/trainer`)

1. **Sign In with Registered Trainer Google Email** (or redeem a Trainer access code) to open the **Trainer Portal (`/trainer`)**.
2. **Invite Students:** Click **Copy Invite Link** and send the link to your learner drivers. Once they accept on `/my-trainer`, their readiness score and simulator runs sync with your roster.
3. **Allocate 2D Simulator Access:** Toggle **Allocate 2D Sim** per student to unlock Step 3 directly for assigned learners.
4. **Manage Lesson Bookings:** Review student booking requests and click **Approve Request** to confirm dates and times.
5. **Maintain Training Logbook & Export CSV:** Record completed hours, driving notes, and competencies, then export the official training log as **CSV** anytime.

---

## 6. Quick Troubleshooting
- **Cannot click "Continue with Google":** Complete the yellow L-plate **Human Verification Check** first; if it says "Too fast", drag smoothly into the green box.
- **Google Sign-In shows a provider notice:** Ensure Google External Provider is enabled in Netlify Identity settings for `drivereadyau.netlify.app`.
- **Cooldown screen appeared:** Wait for the 60-minute timer to reset your next 5-minute trial, or enter a valid Redeem Code to unlock unlimited access.
- **No sound in 2D Simulator:** Click inside the simulator or tap the sound toggle after starting a drive (browsers block audio until your first click).
