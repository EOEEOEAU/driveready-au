# DriveReady AU — Apple App Store Connect & Apple Pay Launch Kit

Use this ready-to-paste submission kit to publish **DriveReady AU** on the **Apple App Store** with **StoreKit 2 Auto-Renewable Subscriptions** and **Apple Pay** on the web.

---

## 1. App Information (App Store Connect)
- **App Name (30 chars max):** `DriveReady AU`
- **Subtitle (30 chars max):** `AU Road Rules & 2D Driving Sim`
- **Subtitle (繁體中文):** `澳洲考牌筆試與2D模擬駕駛`
- **Bundle ID:** `au.driveready.app`
- **SKU:** `DRIVEREADY-AU-IOS-001`
- **Primary Category:** Education
- **Secondary Category:** Reference (or Lifestyle)
- **Age Rating:** `4+` (No objectionable content)
- **Copyright:** `© 2026 DriveReady AU`
- **Support & Marketing URL:** `https://drivereadyau.netlify.app/guide`
- **Privacy Policy URL:** `https://drivereadyau.netlify.app/privacy`
- **Apple Pay Merchant ID:** `merchant.au.driveready.app`

---

## 2. Included Professional Visual Assets
All graphics are pre-exported in exact Apple PNG dimensions (24-bit RGB, no alpha channel on App Icon):

| Asset | File Path | Dimensions | Usage |
|---|---|---|---|
| **App Store Icon** | `public/app-store/AppIcon-1024x1024.png` | `1024 × 1024` PNG | App Store Connect & Xcode `AppIcon.appiconset` |
| **Xcode Asset Icon** | `ios/DriveReadyAU/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png` | `1024 × 1024` PNG | Bundled directly in iOS target |
| **Apple Touch Icon** | `public/apple-touch-icon.png` | `180 × 180` PNG | iOS Safari / Add to Home Screen |
| **App Store Hero Banner** | `public/app-store/AppStore-Banner-1920x1080.png` | `1920 × 1080` PNG | App Store Promo Banner / Feature Graphic |
| **Social / Promo Card** | `public/app-store/AppStore-Promo-1200x630.png` | `1200 × 630` PNG | OpenGraph & Marketing Share Card |
| **iPhone 6.7" Screenshots (5)** | `ios/AppStoreAssets/screenshots/iphone-6.7/01..05-*.png` | `1290 × 2796` PNG (24-bit RGB) | Required App Store Connect Screenshots |

---

## 3. Store Listing Copy (English — Australia `en-AU`)

### Promotional Text (170 chars max)
> Pass your Australian Learner & Practical Driving Test faster! AI Study Plan, 214 AU road-rule questions, 2D Cockpit Driving Sim & Trainer Portal across all 8 states.

### Full Description
> **DriveReady AU** is the all-in-one Australian learner driver & driving trainer platform built for **NSW, VIC, QLD, WA, SA, TAS, ACT, and NT**.
>
> **4-Step Progressive Path (Zero-Knowledge to Test-Ready):**
> 1. **AI Study Plan:** Tailored to your Australian state, current knowledge level, and target test date.
> 2. **214 AU Road Rule Question Pool:** Practise Give Way, Roundabouts, School Zones, Traffic Signs, Hazards & Penalties with clear explanations and smart spaced repetition.
> 3. **2D Cockpit Driving Simulator & Hazard Perception Test (HPT):** Drive behind the windscreen on curving Australian roads with chevron turn boards, rear-view mirror reflection, realistic engine & indicator audio, plus optional local-only Head Cam mirror/blind-spot tracking.
> 4. **Official State Mock Exams & My Trainer:** Sit timed mocks calibrated to your state pass mark, accept your Driving Trainer's invite link, share progress, and book lessons.
>
> **For Australian Driving Trainers:**
> - Unified sign-in routes registered trainer emails straight to the **Trainer Portal**.
> - Invite learners, allocate 2D Simulator access, approve bookings, and export official training logbooks as CSV.
>
> **Subscriptions & Renewal Terms:**
> - Free 5-minute full-feature trial (renews every 60 minutes).
> - Upgrade anytime with Apple Pay / Apple In-App Subscriptions:
>   - **Student Monthly Pro:** A\$9.99 / month
>   - **Test-Ready 3-Month Pass:** A\$24.99 / 3 months
>   - **Solo Instructor Pro:** A\$29.00 / month
>   - **Driving School Team:** A\$79.00 / month
> - Payment is charged to your Apple Account upon confirmation. Subscriptions automatically renew unless cancelled at least 24 hours before the end of the current period. Manage or cancel anytime inside the app or in Apple Account Settings.

### Keywords (100 chars max)
`driving test australia,learner,L plates,DKT,PDA,hazard perception,road rules,driving simulator,NSW,WA`

---

## 4. Store Listing Copy (Traditional Chinese — 繁體中文)

### Promotional Text
> 輕鬆考取澳洲駕照！涵蓋全澳 8 州交通規則、AI 學習計劃、214 題筆試題庫、2D 擋風玻璃模擬駕駛及教練管理後台，一步步由零基礎直達考牌成功。

### Full Description
> **DriveReady AU** 是專為澳洲學車新手及駕駛教練打造的考牌訓練平台，完整支援 **NSW、VIC、QLD、WA、SA、TAS、ACT 及 NT**。
>
> **四步循序漸進學習路徑：**
> 1. **零基礎 AI 學習計劃**：按應考州份及目標日期度身訂造讀書路線。
> 2. **214 題澳洲道路規則題庫**：涵蓋讓路 Give Way、迴旋處、學校區、交通標誌及罰則。
> 3. **2D 駕駛艙模擬器與危險感知測試 (HPT)**：真實彎道視野、倒後鏡反射、引擎與指揮燈聲效，並支援選配本機 Head Cam 頭部感應盲點練習。
> 4. **州份官方標準模擬考與教練連線**：計時模擬筆試、接受教練邀請連結同步進度及預約課堂。
>
> **訂閱與自動續期說明：**
> - 免費帳號每 60 分鐘享 5 分鐘全功能試用。
> - 支援 Apple Pay / App Store 內購自動續期訂閱，付款確認後即時解鎖所有功能，並可隨時於 App 內或 Apple 帳號設定管理或取消續期。

---

## 5. App Store Connect Auto-Renewable Subscriptions Setup
Create Subscription Group **`driveready_au_pro`** (`DriveReady AU Pro`) with these exact Product IDs (matching `ios/DriveReadyAU/Products.storekit` and `src/app/api/payments/apple-pay/route.ts`):

| Product ID | Reference Name | Duration | Price (AUD) | Role Unlocked |
|---|---|---|---|---|
| `au.driveready.student.monthly` | Student Monthly Pro | 1 Month | A\$9.99 | Student Pro |
| `au.driveready.student.quarterly` | Test-Ready 3-Month Pass | 3 Months | A\$24.99 | Student Pro |
| `au.driveready.trainer.monthly` | Solo Instructor Pro | 1 Month | A\$29.00 | Trainer Portal Pro |
| `au.driveready.trainer.school.monthly` | Driving School Team | 1 Month | A\$79.00 | Trainer Portal Pro |

---

## 6. How to Deploy to Apple App Store (2 Options: From Windows via Cloud Mac OR Local Mac)

### Option A — Deploy from Windows (Zero Mac Required!) via GitHub Actions or Codemagic
1. **Push this repository to GitHub** (`git push origin main`).
2. **Create an App Store Connect API Key** in App Store Connect → **Users and Access → Integrations → App Store Connect API** (`App Manager` role). Note your `ASC_KEY_ID`, `ASC_ISSUER_ID`, `APPLE_TEAM_ID`, and `.p8` key content (`ASC_PRIVATE_KEY`).
3. **Create the App Record** in App Store Connect (`Bundle ID: au.driveready.app`, Name: `DriveReady AU`) and add the 4 Auto-Renewable Subscriptions in group `driveready_au_pro`.
4. **Trigger Cloud macOS Build & TestFlight Upload:**
   - **GitHub Actions:** Add those 4 secrets in GitHub Repo Settings → Secrets → Actions, then run **Actions → `iOS App Store Build & TestFlight Upload` → Run workflow**. It compiles with Xcode on `macos-15`, signs automatically, and uploads straight to TestFlight!
   - **Codemagic:** Connect the GitHub repo at `https://codemagic.io` — `codemagic.yaml` is already configured and uploads straight to TestFlight!

### Option B — Build & Upload on a Mac with Xcode 16

1. **Install XcodeGen (one-time on Mac):**
   ```bash
   brew install xcodegen
   ```
2. **Generate `DriveReadyAU.xcodeproj`:**
   ```bash
   cd ios/DriveReadyAU
   xcodegen generate
   open DriveReadyAU.xcodeproj
   ```
3. **Configure Signing & Capabilities in Xcode:**
   - Select the `DriveReadyAU` target → **Signing & Capabilities** → choose your **Apple Developer Team**.
   - Confirm **In-App Purchase** and **Apple Pay** (`merchant.au.driveready.app`) capabilities are enabled.
4. **Test Subscriptions Locally in Xcode Simulator:**
   - The scheme already points to `Products.storekit` (`AUS` storefront, AUD prices). Press **Cmd + R** to test StoreKit 2 purchase, confirmation, feature release, Restore Purchases, and Manage Renewal immediately!
5. **Enable Live Web Apple Pay (Netlify Environment Variables):**
   - Set `STRIPE_SECRET_KEY`, `APPLE_PAY_MERCHANT_ID=merchant.au.driveready.app`, and `APPLE_PAY_ENTITLEMENT_SECRET` in Netlify Environment Variables, and upload Apple's domain verification file to `public/.well-known/apple-developer-merchantid-domain-association`.
6. **Archive & Upload to App Store Connect:**
   - In Xcode: **Product → Archive → Distribute App → App Store Connect → Upload**.
   - Attach the `1024×1024` App Icon, screenshots, and all 4 subscriptions to Version `1.0.0`, then click **Submit for Review**.
