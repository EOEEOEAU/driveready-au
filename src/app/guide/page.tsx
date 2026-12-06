"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CarFront,
  CheckCircle2,
  Clock,
  Crown,
  Download,
  GraduationCap,
  HelpCircle,
  KeyRound,
  Languages,
  LogIn,
  PlayCircle,
  ShieldCheck,
  Sprout,
  Users,
} from "lucide-react";

type GuideLang = "en" | "zh";

interface GuideCopy {
  badge: string;
  title: string;
  subtitle: string;
  downloadTitle: string;
  downloadDesc: string;
  downloadBig5: string;
  downloadZhUtf8: string;
  downloadEn: string;
  demoSectionTitle: string;
  demoSectionSubtitle: string;
  studentDemoTitle: string;
  studentDemoDesc: string;
  trainerDemoTitle: string;
  trainerDemoDesc: string;
  downloadVideoLabel: string;
  sec1Title: string;
  sec1Items: { label: string; desc: string }[];
  sec2Title: string;
  sec2Steps: { step: string; title: string; points: string[] }[];
  sec3Title: string;
  sec3Cards: { title: string; desc: string }[];
  sec4Title: string;
  sec4Intro: string;
  sec4Steps: { num: string; title: string; desc: string; unlock: string }[];
  sec4Note: string;
  sec5Title: string;
  sec5Items: string[];
  sec6Title: string;
  sec6Faqs: { q: string; a: string }[];
  ctaLogin: string;
  ctaPricing: string;
}

const COPY: Record<GuideLang, GuideCopy> = {
  en: {
    badge: "Onboarding Guideline · EN / 繁體中文",
    title: "DriveReady AU Onboarding Guide",
    subtitle:
      "Step-by-step setup for Australian learner drivers (zero-knowledge to test-ready) and driving trainers across all 8 states & territories.",
    downloadTitle: "Download Offline Copies (Including Big5 Encoding)",
    downloadDesc:
      "Need to share with students or open in legacy Traditional Chinese software? Download the genuine Big5 (CP950) file or UTF-8 Markdown guides below.",
    downloadBig5: "Download 繁體中文 Big5 (.txt)",
    downloadZhUtf8: "Download 繁體中文 UTF-8 (.md)",
    downloadEn: "Download English (.md)",
    demoSectionTitle: "Interactive User Demonstration Videos (1080p HD)",
    demoSectionSubtitle:
      "Watch our narrated walkthroughs for Australian Learner Drivers and Accredited Driving Trainers.",
    studentDemoTitle: "Student User Demo (1:22 · HD)",
    studentDemoDesc:
      "Human check, Google Sign-In, 4-Step Path (AI Study Plan, 214 Theory Pool, 2D Cockpit Sim & Head Cam, Mock Exam) & Apple Pay renewal control.",
    trainerDemoTitle: "Driving Trainer User Demo (1:22 · HD)",
    trainerDemoDesc:
      "Auto-routed Trainer login, Student Roster & Invite Links, Allocate 2D Sim toggle, Lesson Booking Approvals, CSV Logbook Export & Apple Pay plans.",
    downloadVideoLabel: "Download MP4",
    sec1Title: "1. Before You Begin",
    sec1Items: [
      {
        label: "Browser",
        desc: "Latest Chrome, Edge, Safari, or Firefox on desktop or mobile.",
      },
      {
        label: "Google Account Only",
        desc: "DriveReady AU uses Google-only Sign-Up & Sign-In. Email/password registration is disabled for security.",
      },
      {
        label: "Audio & Optional Head Cam",
        desc: "Enable audio for engine RPM, indicator clicks & ADAS alerts. Optional webcam powers local-only Head Cam mirror checks (video never leaves your device).",
      },
    ],
    sec2Title: "2. Account Sign-In & Human Verification",
    sec2Steps: [
      {
        step: "Step A",
        title: "Pass the Human Verification Check",
        points: [
          "Open https://drivereadyau.netlify.app to view the Sign-In page.",
          "Press and drag the yellow L-plate smoothly along the track into the green drop zone, then release.",
          "Once 'Human Verification Passed' appears, Continue with Google unlocks for your browser session.",
        ],
      },
      {
        step: "Step B",
        title: "Continue with Google (Automatic Role Routing)",
        points: [
          "Click 'Continue with Google' and pick your Google account — there are no separate Student/Trainer login tabs.",
          "Standard Google emails open the Student 4-Step Driving Path (/).",
          "Registered Driving Trainer emails open the Trainer Portal (/trainer) automatically. (If your trainer role was just added, sign out and sign in again to refresh.)",
        ],
      },
    ],
    sec3Title: "3. Free Trial, Order Cart & Redeem Code",
    sec3Cards: [
      {
        title: "5-Min Free Trial + 60-Min Cooldown",
        desc: "Every new account receives 5 minutes of full-feature access. When the timer finishes, a 60-minute cooldown applies across all protected tools until reset.",
      },
      {
        title: "Subscription Order Cart (Pending Confirmation)",
        desc: "On Plans (/pricing), add a Student or Trainer plan to the Ordering Cart and submit your request. Full access stays locked until order confirmation.",
      },
      {
        title: "Redeem Code Instant Unlock",
        desc: "Enter a valid Redeem Code on /pricing or on the cooldown screen to unlock unlimited Student or Driving Trainer access immediately.",
      },
    ],
    sec4Title: "4. Student 4-Step Progressive Driving Path",
    sec4Intro:
      "First select your Australian state/territory (NSW, VIC, QLD, WA, SA, TAS, ACT, or NT) at the top of the Dashboard. Each step unlocks in order:",
    sec4Steps: [
      {
        num: "Step 1",
        title: "Zero-Knowledge Basics & AI Study Plan (/study-plan)",
        desc: "Enter your starting level and target test date to generate a tailored state road-rule roadmap.",
        unlock: "Complete Step 1 -> unlocks Step 2",
      },
      {
        num: "Step 2",
        title: "Theory Pool Practice — 214 AU Questions (/quiz/practice)",
        desc: "Practise untimed questions by scenario (Give Way, Roundabouts, School Zones, Signs, Penalties) with plain-English explanations.",
        unlock: "Answer 10+ questions -> unlocks Step 3",
      },
      {
        num: "Step 3",
        title: "2D Cockpit Simulator & HPT (/simulator)",
        desc: "Drive behind the windscreen with curving roads, mirror reflection & engine audio. Controls: W/Up gas, S/Down brake, A/D steer, Q/E indicators (or Auto-Signal), H horn, Space hazard tap.",
        unlock: "Complete 1 simulator drive -> unlocks Step 4",
      },
      {
        num: "Step 4",
        title: "Official State Mock Exam (/quiz/mock) & My Trainer (/my-trainer)",
        desc: "Sit a timed exam calibrated to your state pass mark, and accept your Driving Trainer's invite link to share progress & book sessions.",
        unlock: "Ready for your official test",
      },
    ],
    sec4Note:
      "Experienced learners who want to jump straight ahead can click 'Unlock All Steps' at the bottom of the Dashboard.",
    sec5Title: "5. Driving Trainer Onboarding (/trainer)",
    sec5Items: [
      "Sign in with your registered trainer Google email (or redeem a Trainer code) to open the Trainer Portal automatically.",
      "Click 'Copy Invite Link' and share it with learners so their readiness and 2D simulator runs sync to your roster.",
      "Toggle 'Allocate 2D Sim' for any linked student to unlock Step 3 directly.",
      "Review student booking requests and click 'Approve Request' to confirm AI or in-person lessons.",
      "Record training hours and notes in the Training Logbook and export CSV reports anytime.",
    ],
    sec6Title: "6. Quick Troubleshooting",
    sec6Faqs: [
      {
        q: "Why is 'Continue with Google' disabled?",
        a: "Complete the yellow L-plate Human Verification slider above the button first. Drag smoothly into the green zone (instant bot clicks are rejected).",
      },
      {
        q: "I see a 60-minute cooldown screen.",
        a: "Wait for the countdown to start your next 5-minute free trial, submit a plan in the Order Cart on /pricing, or enter a valid Redeem Code to unlock immediately.",
      },
      {
        q: "No sound in the 2D Simulator?",
        a: "Browsers mute audio until your first interaction — start a drive or toggle the audio icon inside the simulator.",
      },
    ],
    ctaLogin: "Go to Sign In",
    ctaPricing: "Plans & Redeem Code",
  },
  zh: {
    badge: "新手入門指南 · 繁體中文 (Big5 標準用詞)",
    title: "DriveReady AU 新手入門及使用指南",
    subtitle:
      "專為澳洲學車新手（零基礎至考牌準備）及駕駛教練而設的一步步使用教學，全面覆蓋澳洲 8 個州份及領地。",
    downloadTitle: "下載離線檔案（提供正統 Big5 編碼版本）",
    downloadDesc:
      "如需傳送給學員閱讀，或於傳統繁體中文 Big5 軟件中開啟，可直接下載下方經嚴格驗證的 Big5 (CP950) 純文字檔或 UTF-8 文件。",
    downloadBig5: "下載 繁體中文 Big5 (.txt)",
    downloadZhUtf8: "下載 繁體中文 UTF-8 (.md)",
    downloadEn: "下載 英文版 (.md)",
    demoSectionTitle: "學員及駕駛教練系統操作示範影片（1080p 高清）",
    demoSectionSubtitle:
      "立即觀看附語音旁白與字幕的完整操作示範，快速掌握學員四步考牌流程及教練管理後台。",
    studentDemoTitle: "學員操作示範影片（1:22 · 1080p）",
    studentDemoDesc:
      "涵蓋真人驗證、Google 登入、四步學習路徑（AI 學習計劃、214 題題庫、2D 駕駛模擬與 Head Cam、模擬考）及 Apple Pay 續期管理。",
    trainerDemoTitle: "駕駛教練操作示範影片（1:22 · 1080p）",
    trainerDemoDesc:
      "涵蓋教練電郵自動分流登入、學員名冊與邀請連結、分配 2D 模擬器、一鍵審批課堂、CSV 教學紀錄冊匯出及 Apple Pay 訂閱方案。",
    downloadVideoLabel: "下載 MP4 影片",
    sec1Title: "一、使用前準備（系統需求）",
    sec1Items: [
      {
        label: "瀏覽器需求",
        desc: "建議使用最新版 Chrome、Edge、Safari 或 Firefox（全面支援電腦及手機）。",
      },
      {
        label: "僅限 Google 帳號登入",
        desc: "本平台採用統一 Google 註冊及登入，不開放電郵密碼註冊，以確保帳號與學習資料安全。",
      },
      {
        label: "音效與頭部感應鏡頭（選配）",
        desc: "建議開啟音效體驗專業引擎轉速聲、指揮燈聲及提示音；可選配開啟前置鏡頭進行「Head Cam」望後鏡與盲點檢查（影像 100% 本機處理，絕不上載）。",
      },
    ],
    sec2Title: "二、真人驗證與 Google 帳號登入步驟",
    sec2Steps: [
      {
        step: "步驟 A",
        title: "完成真人驗證（Human Verification Check）",
        points: [
          "前往 https://drivereadyau.netlify.app 開啟登入頁面。",
          "按住黃色 L 牌圖示，沿道路滑槽平順拖曳至綠色目標框內再放開。",
          "出現「Human Verification Passed」綠色提示後，「Continue with Google」按鈕即自動啟用。",
        ],
      },
      {
        step: "步驟 B",
        title: "使用 Google 帳號登入（電郵自動識別身份）",
        points: [
          "點擊「Continue with Google」並選擇你的 Google 帳號（系統已簡化，不設分開的學生或教練分頁）。",
          "一般學員電郵會自動進入「四步澳洲考牌學習路徑」主頁 (/)。",
          "已註冊的駕駛教練電郵會自動開啟「教練管理後台」(/trainer)。（如剛新增教練角色，請登出再重新登入以更新權限。）",
        ],
      },
    ],
    sec3Title: "三、5 分鐘免費試用、訂購購物車與兌換碼解鎖",
    sec3Cards: [
      {
        title: "5 分鐘全功能試用 + 60 分鐘冷卻",
        desc: "所有新帳號均可免費試用全部功能 5 分鐘。時間結束後會進入 60 分鐘冷卻期，冷卻完畢即可再次免費試用。",
      },
      {
        title: "訂閱訂購購物車（等待確認機制）",
        desc: "於 Plans (/pricing) 將學員或教練方案加入購物車並提交訂單。訂單狀態為「等待確認」，確認前不會自動解鎖完整權限。",
      },
      {
        title: "兌換碼（Redeem Code）即時解鎖",
        desc: "於 /pricing 頁面或冷卻鎖定畫面輸入有效兌換碼，即可立即解除試用與冷卻限制，開通學員或教練無限權限。",
      },
    ],
    sec4Title: "四、學員入門：四步循序漸進考牌路徑",
    sec4Intro:
      "登入後請先在主頁上方選擇應考州份（NSW、VIC、QLD、WA、SA、TAS、ACT 或 NT），系統會按順序逐步解鎖各階段：",
    sec4Steps: [
      {
        num: "第一步",
        title: "零基礎入門與 AI 個人學習計劃 (/study-plan)",
        desc: "填寫目前程度與目標考期，AI 會依所選州份生成專屬學習路線，整理必讀澳洲交通規則與路牌重點。",
        unlock: "完成第一步 -> 解鎖第二步",
      },
      {
        num: "第二步",
        title: "澳洲道路規則題庫練習 — 214 題 (/quiz/practice)",
        desc: "依真實路況分類練習（讓路 Give Way、迴旋處、學校區、交通標誌、罰則），每題附清晰解說及錯題重溫。",
        unlock: "完成 10 題以上練習 -> 解鎖第三步",
      },
      {
        num: "第三步",
        title: "2D 駕駛艙模擬器與危險感知測試 (/simulator)",
        desc: "第一身擋風玻璃彎道模擬駕駛連引擎聲效。操作：W/上鍵 加速、S/下鍵 煞車、A/D 轉向、Q/E 指揮燈（或自動打燈）、H 響號、Space 危險感知反應。",
        unlock: "完成 1 次模擬駕駛 -> 解鎖第四步",
      },
      {
        num: "第四步",
        title: "州份官方標準模擬考 (/quiz/mock) 與連結教練 (/my-trainer)",
        desc: "依所選州份正式及格分數進行計時模擬筆試，並於 My Trainer 接受駕駛教練邀請連結，同步進度及預約實地課堂。",
        unlock: "做好考牌實戰準備",
      },
    ],
    sec4Note:
      "如你已有駕駛基礎想直接跳至其他階段，可點擊主頁底部的「Unlock All Steps」一次解鎖所有步驟。",
    sec5Title: "五、駕駛教練入門指引 (/trainer)",
    sec5Items: [
      "使用已註冊的教練 Google 電郵登入（或輸入教練兌換碼），系統會自動開啟教練管理後台 (/trainer)。",
      "點擊「Copy Invite Link（複製邀請連結）」傳給學員；學員接受邀請後，準備度與 2D 模擬紀錄會即時同步。",
      "於學員列表開啟「Allocate 2D Sim」，可直接為指定學員解鎖第三步 2D 駕駛模擬器。",
      "於課堂預約頁面審閱學員申請，點擊「Approve Request」即時確認 AI 輔導或實地路試課堂。",
      "於教學紀錄冊填寫訓練時數與評語，並隨時一鍵匯出 CSV 訓練紀錄檔案。",
    ],
    sec6Title: "六、常見問題排解（FAQ）",
    sec6Faqs: [
      {
        q: "為什麼「Continue with Google」按鈕無法點擊？",
        a: "請先完成上方的黃色 L 牌「真人驗證」滑塊，以自然速度平順拖曳至綠色目標框再放開。",
      },
      {
        q: "畫面出現 60 分鐘冷卻鎖定怎麼辦？",
        a: "你可等待 60 分鐘倒數結束再次試用 5 分鐘，或前往 /pricing 下單訂購，或輸入有效兌換碼立即解鎖無限使用。",
      },
      {
        q: "2D 駕駛模擬器沒有聲音？",
        a: "瀏覽器預設會阻擋自動播放音效，請先點擊開始駕駛或點擊模擬器內的音效按鈕即可啟動引擎及提示音。",
      },
    ],
    ctaLogin: "前往登入頁面",
    ctaPricing: "訂閱方案與兌換碼",
  },
};

function GuideContent() {
  const searchParams = useSearchParams();
  const [lang, setLang] = useState<GuideLang>("en");

  useEffect(() => {
    const param = (searchParams.get("lang") ?? "").toLowerCase();
    if (param === "zh" || param === "big5" || param === "tw" || param === "hk") {
      setLang("zh");
    }
  }, [searchParams]);

  const t = COPY[lang];

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      {/* Header + Language Switcher */}
      <div className="rounded-2xl border border-slate-800 bg-road-card p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lplate/15 px-3 py-1 text-xs font-black text-lplate">
            <BookOpen className="h-3.5 w-3.5" />
            {t.badge}
          </span>

          {/* EN / 繁體中文 (Big5) Toggle */}
          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 p-1">
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black transition-all ${
                lang === "en"
                  ? "bg-lplate text-slate-950 shadow-glowYellow"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Languages className="h-3.5 w-3.5" />
              English
            </button>
            <button
              type="button"
              onClick={() => setLang("zh")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black transition-all ${
                lang === "zh"
                  ? "bg-lplate text-slate-950 shadow-glowYellow"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              繁體中文 (Big5)
            </button>
          </div>
        </div>

        <h1 className="mt-4 text-2xl font-black tracking-tight text-white sm:text-3xl">
          {t.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          {t.subtitle}
        </p>

        {/* Download Offline Big5 / UTF-8 / EN Files */}
        <div className="mt-5 rounded-xl border border-lplate/35 bg-slate-950/75 p-4">
          <div className="flex items-center gap-2 text-xs font-black text-lplate">
            <Download className="h-4 w-4" />
            <span>{t.downloadTitle}</span>
          </div>
          <p className="mt-1 text-xs text-slate-400">{t.downloadDesc}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href="/guides/DriveReady-AU-Onboarding-Big5.txt"
              download="DriveReady-AU-Onboarding-Big5.txt"
              className="inline-flex items-center gap-1.5 rounded-xl bg-lplate px-3.5 py-2 text-xs font-black text-slate-950 transition-opacity hover:opacity-90"
            >
              <Download className="h-3.5 w-3.5" />
              {t.downloadBig5}
            </a>
            <a
              href="/guides/DriveReady-AU-Onboarding-ZH-UTF8.md"
              download="DriveReady-AU-Onboarding-ZH-UTF8.md"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-200 hover:border-slate-500 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" />
              {t.downloadZhUtf8}
            </a>
            <a
              href="/guides/DriveReady-AU-Onboarding-EN.md"
              download="DriveReady-AU-Onboarding-EN.md"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-200 hover:border-slate-500 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" />
              {t.downloadEn}
            </a>
          </div>
        </div>
      </div>

      {/* Demonstration Videos Section */}
      <section className="rounded-2xl border border-slate-800 bg-road-card p-6">
        <div className="flex items-center gap-2">
          <PlayCircle className="h-5 w-5 text-lplate" />
          <h2 className="text-lg font-black text-white">
            {t.demoSectionTitle}
          </h2>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
          {t.demoSectionSubtitle}
        </p>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {/* Student Demo Video */}
          <div className="flex flex-col justify-between rounded-xl border border-lplate/40 bg-slate-950/80 p-4">
            <div>
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-lplate">
                  <GraduationCap className="h-4 w-4" />
                  {t.studentDemoTitle}
                </span>
                <a
                  href="/demos/DriveReady-AU-Student-Demo.mp4"
                  download="DriveReady-AU-Student-Demo.mp4"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:border-lplate hover:text-lplate"
                >
                  <Download className="h-3 w-3" />
                  {t.downloadVideoLabel}
                </a>
              </div>
              <video
                controls
                playsInline
                preload="metadata"
                poster="/demos/student-poster.png"
                className="aspect-video w-full rounded-xl border border-slate-800 bg-black"
              >
                <source
                  src="/demos/DriveReady-AU-Student-Demo.mp4"
                  type="video/mp4"
                />
              </video>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                {t.studentDemoDesc}
              </p>
            </div>
          </div>

          {/* Driving Trainer Demo Video */}
          <div className="flex flex-col justify-between rounded-xl border border-highway/50 bg-slate-950/80 p-4">
            <div>
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-green-400">
                  <Users className="h-4 w-4" />
                  {t.trainerDemoTitle}
                </span>
                <a
                  href="/demos/DriveReady-AU-Trainer-Demo.mp4"
                  download="DriveReady-AU-Trainer-Demo.mp4"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:border-highway hover:text-green-300"
                >
                  <Download className="h-3 w-3" />
                  {t.downloadVideoLabel}
                </a>
              </div>
              <video
                controls
                playsInline
                preload="metadata"
                poster="/demos/trainer-poster.png"
                className="aspect-video w-full rounded-xl border border-slate-800 bg-black"
              >
                <source
                  src="/demos/DriveReady-AU-Trainer-Demo.mp4"
                  type="video/mp4"
                />
              </video>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                {t.trainerDemoDesc}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: Before You Begin */}
      <section className="rounded-2xl border border-slate-800 bg-road-card p-6">
        <h2 className="flex items-center gap-2 text-lg font-black text-white">
          <CheckCircle2 className="h-5 w-5 text-lplate" />
          {t.sec1Title}
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {t.sec1Items.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
            >
              <h3 className="text-xs font-black uppercase tracking-wide text-lplate">
                {item.label}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Human Check & Google Sign-In */}
      <section className="rounded-2xl border border-slate-800 bg-road-card p-6">
        <h2 className="flex items-center gap-2 text-lg font-black text-white">
          <ShieldCheck className="h-5 w-5 text-green-400" />
          {t.sec2Title}
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {t.sec2Steps.map((block) => (
            <div
              key={block.step}
              className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
            >
              <span className="inline-block rounded-md bg-highway/25 px-2 py-0.5 font-mono text-[10px] font-black uppercase text-green-300">
                {block.step}
              </span>
              <h3 className="mt-2 text-sm font-black text-white">
                {block.title}
              </h3>
              <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-300">
                {block.points.map((pt, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-lplate" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Trial, Order Cart & Redeem Code */}
      <section className="rounded-2xl border border-slate-800 bg-road-card p-6">
        <h2 className="flex items-center gap-2 text-lg font-black text-white">
          <Clock className="h-5 w-5 text-lplate" />
          {t.sec3Title}
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {t.sec3Cards.map((card, i) => (
            <div
              key={card.title}
              className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
            >
              <div className="flex items-center gap-2 text-xs font-black text-white">
                {i === 0 ? (
                  <Clock className="h-4 w-4 text-lplate" />
                ) : i === 1 ? (
                  <Crown className="h-4 w-4 text-amber-300" />
                ) : (
                  <KeyRound className="h-4 w-4 text-green-400" />
                )}
                <span>{card.title}</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                {card.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: Student 4-Step Path */}
      <section className="rounded-2xl border border-slate-800 bg-road-card p-6">
        <h2 className="flex items-center gap-2 text-lg font-black text-white">
          <Sprout className="h-5 w-5 text-lplate" />
          {t.sec4Title}
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">
          {t.sec4Intro}
        </p>

        <div className="mt-4 space-y-3">
          {t.sec4Steps.map((s, idx) => {
            const StepIcon =
              idx === 0
                ? Sprout
                : idx === 1
                ? BookOpen
                : idx === 2
                ? CarFront
                : GraduationCap;
            return (
              <div
                key={s.num}
                className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4 sm:flex-row sm:items-start"
              >
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-lplate/15 text-lplate">
                  <StepIcon className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-lplate px-2 py-0.5 text-[10px] font-black uppercase text-slate-950">
                      {s.num}
                    </span>
                    <h3 className="text-sm font-black text-white">{s.title}</h3>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {s.desc}
                  </p>
                  <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-green-400">
                    <ArrowRight className="h-3 w-3" />
                    {s.unlock}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-slate-400">{t.sec4Note}</p>
      </section>

      {/* Section 5: Driving Trainer Portal */}
      <section className="rounded-2xl border border-highway/40 bg-road-card p-6">
        <h2 className="flex items-center gap-2 text-lg font-black text-white">
          <Users className="h-5 w-5 text-green-400" />
          {t.sec5Title}
        </h2>
        <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-300">
          {t.sec5Items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-highway/25 font-mono text-[10px] font-black text-green-300">
                {idx + 1}
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Section 6: FAQ */}
      <section className="rounded-2xl border border-slate-800 bg-road-card p-6">
        <h2 className="flex items-center gap-2 text-lg font-black text-white">
          <HelpCircle className="h-5 w-5 text-lplate" />
          {t.sec6Title}
        </h2>
        <div className="mt-4 space-y-3">
          {t.sec6Faqs.map((faq) => (
            <div
              key={faq.q}
              className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
            >
              <h3 className="text-xs font-black text-white">{faq.q}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 rounded-xl bg-lplate px-5 py-3 text-xs font-black text-slate-950 shadow-glowYellow transition-opacity hover:opacity-90"
        >
          <LogIn className="h-4 w-4" />
          {t.ctaLogin}
        </Link>
        <Link
          href="/pricing"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-xs font-bold text-slate-200 hover:border-lplate/50 hover:text-white"
        >
          <Crown className="h-4 w-4 text-lplate" />
          {t.ctaPricing}
        </Link>
      </div>
    </div>
  );
}

export default function GuidePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl rounded-2xl border border-slate-800 bg-road-card p-8 text-center text-sm text-slate-400">
          Loading Onboarding Guide...
        </div>
      }
    >
      <GuideContent />
    </Suspense>
  );
}
