import { NextRequest, NextResponse } from "next/server";
import { getStateConfig, SpecificAUState } from "@/data/states";
import { generateAiText } from "@/lib/aiProvider";
import { AiStudyPlan, KnowledgeLevel, StudyPlanStep } from "@/lib/storage";

interface StudyPlanRequestBody {
  stateCode?: SpecificAUState;
  knowledgeLevel?: KnowledgeLevel;
  goal?: string;
  targetWeeks?: number;
  dailyMinutes?: number;
  studentName?: string;
}

function buildFallbackPlan(params: {
  stateCode: SpecificAUState;
  knowledgeLevel: KnowledgeLevel;
  goal: string;
  targetWeeks: number;
  dailyMinutes: number;
  studentName: string;
}): AiStudyPlan {
  const cfg = getStateConfig(params.stateCode);
  const maxSpeedText =
    typeof cfg.learnerMaxSpeedKmh === "number"
      ? `${cfg.learnerMaxSpeedKmh} km/h max for L-platers`
      : "Follow posted speed limits";

  const starterBasics: Array<{ title: string; tip: string }> = [
    {
      title: "1. Drive on the LEFT in Australia",
      tip: "Always keep left of the centre line. On roads over 80 km/h (or signed 'Keep Left Unless Overtaking'), stay in the left lane unless overtaking.",
    },
    {
      title: `2. ${cfg.code} Speed & School Zones`,
      tip: `${maxSpeedText}. Default urban limit is 50 km/h (unsigned) and School Zones are ${cfg.schoolZoneSpeedKmh} km/h during active school times.`,
    },
    {
      title: "3. STOP vs GIVE WAY",
      tip: "At a red STOP sign, your wheels MUST stop completely (0 km/h) behind the solid white line. At GIVE WAY, slow down and stop if any vehicle has right of way.",
    },
    {
      title: "4. Mirror -> Signal -> Head Check",
      tip: "Before braking, glance in the rear-view mirror. Before changing lanes or merging, check mirror, indicate, and turn your head over your shoulder for blind spots.",
    },
  ];

  const isZero = params.knowledgeLevel === "zero";
  const w2 = params.targetWeeks >= 4 ? 2 : 1;
  const w3 = params.targetWeeks >= 4 ? 3 : 2;
  const w4 = params.targetWeeks >= 4 ? 4 : 2;

  const steps: StudyPlanStep[] = [
    {
      id: "step-1",
      week: 1,
      weekTitle: isZero ? "Week 1: Start from Zero" : "Week 1: Core Foundations",
      title: "Learn Traffic Signs & Road Signals",
      description:
        "Start untimed in Practice Mode using 'Reveal Answer' whenever unsure. Focus on STOP, Give Way, speed signs, and traffic lights.",
      estimatedMinutes: params.dailyMinutes,
      actionLabel: "Practice Signs",
      actionHref: `/quiz/practice?cat=${encodeURIComponent("Traffic Signs & Markings")}`,
      completed: false,
    },
    {
      id: "step-2",
      week: 1,
      weekTitle: isZero ? "Week 1: Start from Zero" : "Week 1: Core Foundations",
      title: "Master Speed Limits & School Zones",
      description: `Learn ${cfg.code}'s ${cfg.schoolZoneSpeedKmh} km/h school zones, default urban limits, and learner speed caps.`,
      estimatedMinutes: params.dailyMinutes,
      actionLabel: "Practice Speed Rules",
      actionHref: `/quiz/practice?cat=${encodeURIComponent("Speed Limits & School Zones")}`,
      completed: false,
    },
    {
      id: "step-3",
      week: w2,
      weekTitle:
        params.targetWeeks >= 4
          ? "Week 2: Right-of-Way & Turns"
          : "Week 1: Right-of-Way & Turns",
      title: "Intersections & Give Way Scenarios",
      description:
        "Practise T-intersections, uncontrolled crossroads, and giving way to the right with step-by-step diagrams.",
      estimatedMinutes: params.dailyMinutes,
      actionLabel: "Practice Give Way",
      actionHref: `/quiz/practice?cat=${encodeURIComponent("Intersections & Give Way")}`,
      completed: false,
    },
    {
      id: "step-4",
      week: w2,
      weekTitle:
        params.targetWeeks >= 4
          ? "Week 2: Right-of-Way & Turns"
          : "Week 1: Right-of-Way & Turns",
      title: "Roundabouts, Lane Markings & Pedestrians",
      description:
        "Understand clockwise Australian roundabouts, left-exit signalling, zebra crossings, and keeping clear of cyclists.",
      estimatedMinutes: params.dailyMinutes,
      actionLabel: "Practice Roundabouts",
      actionHref: `/quiz/practice?cat=${encodeURIComponent("Roundabouts & Lanes")}`,
      completed: false,
    },
    {
      id: "step-5",
      week: w3,
      weekTitle:
        params.targetWeeks >= 4
          ? "Week 3: Defensive Driving & Trainer Coaching"
          : "Week 2: Defensive Driving & Trainer Coaching",
      title: "Defensive Driving & Critical-Fail Scenarios",
      description:
        "Practise real-world hazard awareness, safe following distances, and zero-tolerance critical fail road rules in the Theory Pool.",
      estimatedMinutes: params.dailyMinutes,
      actionLabel: "Practice Defensive Driving",
      actionHref: `/quiz/practice?cat=${encodeURIComponent("Defensive Driving")}`,
      completed: false,
    },
    {
      id: "step-6",
      week: w3,
      weekTitle:
        params.targetWeeks >= 4
          ? "Week 3: Defensive Driving & Trainer Coaching"
          : "Week 2: Defensive Driving & Trainer Coaching",
      title: "Accept Trainer Link & Book Your Session",
      description:
        "Connect with your driving instructor via their invite link so they can track your progress and book AI Guided or In-Person sessions.",
      estimatedMinutes: params.dailyMinutes,
      actionLabel: "Open My Trainer",
      actionHref: "/my-trainer",
      completed: false,
    },
    {
      id: "step-7",
      week: w4,
      weekTitle:
        params.targetWeeks >= 4
          ? "Week 4: Official Mock Readiness"
          : "Week 2: Official Mock Readiness",
      title: `Review ${cfg.code} State Rules & Mistakes`,
      description: `Drill ${cfg.code}-specific licensing & demerit rules (including: ${cfg.uTurnRuleSummary}) and clear any missed questions.`,
      estimatedMinutes: params.dailyMinutes,
      actionLabel: "Review State Rules",
      actionHref: `/quiz/practice?cat=${encodeURIComponent("Licensing & Penalties")}`,
      completed: false,
    },
    {
      id: "step-8",
      week: w4,
      weekTitle:
        params.targetWeeks >= 4
          ? "Week 4: Official Mock Readiness"
          : "Week 2: Official Mock Readiness",
      title: `Pass Official ${cfg.code} Mock Exam (${cfg.passPercent}%+)`,
      description: `Complete the timed ${cfg.questionCount}-question ${cfg.testName} and aim for 2 consecutive passes.`,
      estimatedMinutes: cfg.timeLimitMinutes,
      actionLabel: "Take Mock Exam",
      actionHref: "/quiz/mock",
      completed: false,
    },
  ];

  const greetingName = params.studentName ? `${params.studentName}, ` : "";
  const summary = isZero
    ? `${greetingName}welcome! Starting with zero driving knowledge is completely fine — this ${params.targetWeeks}-week ${cfg.code} plan teaches you Australian road basics step by step in ${params.dailyMinutes} minutes a day, using untimed practice before timed mock exams.`
    : `${greetingName}here is your personalised ${params.targetWeeks}-week ${cfg.code} study plan (${params.dailyMinutes} min/day) focused on ${params.goal} and hitting ${cfg.passPercent}%+ on your ${cfg.testName}.`;

  return {
    id: `plan-${Date.now()}`,
    stateCode: params.stateCode,
    knowledgeLevel: params.knowledgeLevel,
    goal: params.goal,
    targetWeeks: params.targetWeeks,
    dailyMinutes: params.dailyMinutes,
    summary,
    providerUsed: "DriveReady AU Coach",
    starterBasics,
    steps,
    createdAt: new Date().toISOString(),
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as StudyPlanRequestBody;
    const stateCode: SpecificAUState = body.stateCode ?? "WA";
    const knowledgeLevel: KnowledgeLevel = body.knowledgeLevel ?? "zero";
    const goal = body.goal?.trim() || "Pass Learner Theory & Practical Test";
    const targetWeeks = Math.max(1, Math.min(12, Number(body.targetWeeks) || 4));
    const dailyMinutes = Math.max(10, Math.min(90, Number(body.dailyMinutes) || 20));
    const studentName = body.studentName?.trim() || "";

    const cfg = getStateConfig(stateCode);
    const fallback = buildFallbackPlan({
      stateCode,
      knowledgeLevel,
      goal,
      targetWeeks,
      dailyMinutes,
      studentName,
    });

    // Ask our Free AI Router to personalise the coaching summary + starter tips + step coaching descriptions
    const aiRes = await generateAiText({
      expectJson: true,
      systemInstruction: `You are a friendly, encouraging Australian driving instructor helping a learner in ${cfg.name} (${cfg.code}) prepare for their ${cfg.testName} (pass mark ${cfg.passPercent}%, ${cfg.questionCount} questions, school zone ${cfg.schoolZoneSpeedKmh} km/h, U-turn rule: ${cfg.uTurnRuleSummary}).
Keep explanations super simple, plain English, and beginner-friendly (especially if knowledgeLevel is "zero").
Return ONLY valid JSON with this exact shape:
{
  "summary": "2 warm, simple sentences tailored to the learner",
  "starterBasics": [
    { "title": "short title", "tip": "1-2 simple sentences for a complete beginner in ${cfg.code}" }
  ],
  "stepTips": [
    "short 1-sentence coaching tip for step 1",
    "short 1-sentence coaching tip for step 2",
    "short 1-sentence coaching tip for step 3",
    "short 1-sentence coaching tip for step 4",
    "short 1-sentence coaching tip for step 5",
    "short 1-sentence coaching tip for step 6",
    "short 1-sentence coaching tip for step 7",
    "short 1-sentence coaching tip for step 8"
  ]
}`,
      userPrompt: `Learner name: ${studentName || "New Learner"}
State: ${cfg.name} (${cfg.code})
Starting knowledge level: ${knowledgeLevel}
Goal: ${goal}
Timeline: ${targetWeeks} weeks, ${dailyMinutes} minutes per day
Steps in plan:
${fallback.steps.map((s, i) => `${i + 1}. ${s.title}`).join("\n")}`,
    });

    if (aiRes?.text) {
      try {
        const cleaned = aiRes.text
          .replace(/^```json\s*/i, "")
          .replace(/```$/i, "")
          .trim();
        const parsed = JSON.parse(cleaned) as {
          summary?: string;
          starterBasics?: Array<{ title?: string; tip?: string }>;
          stepTips?: string[];
        };

        const mergedBasics =
          Array.isArray(parsed.starterBasics) && parsed.starterBasics.length >= 3
            ? parsed.starterBasics
                .slice(0, 4)
                .filter((b) => b.title && b.tip)
                .map((b) => ({ title: String(b.title), tip: String(b.tip) }))
            : fallback.starterBasics;

        const mergedSteps = fallback.steps.map((step, i) => ({
          ...step,
          description:
            Array.isArray(parsed.stepTips) &&
            typeof parsed.stepTips[i] === "string" &&
            parsed.stepTips[i].trim().length > 8
              ? parsed.stepTips[i].trim()
              : step.description,
        }));

        const plan: AiStudyPlan = {
          ...fallback,
          summary:
            typeof parsed.summary === "string" && parsed.summary.trim().length > 15
              ? parsed.summary.trim()
              : fallback.summary,
          starterBasics:
            mergedBasics.length > 0 ? mergedBasics : fallback.starterBasics,
          steps: mergedSteps,
          providerUsed: `${aiRes.provider} (${aiRes.model})`,
        };

        return NextResponse.json({ plan });
      } catch {
        // Fall back cleanly if LLM JSON had a formatting hiccup
      }
    }

    return NextResponse.json({ plan: fallback });
  } catch {
    return NextResponse.json(
      { error: "Unable to build study plan right now." },
      { status: 500 }
    );
  }
}
