import { NextRequest, NextResponse } from "next/server";
import { getStateConfig, SpecificAUState } from "@/data/states";
import { SupervisorFaultCounts } from "@/lib/storage";
import { generateAiText } from "@/lib/aiProvider";

interface DebriefRequestBody {
  stateCode?: SpecificAUState;
  questTitle?: string;
  durationMinutes?: number;
  simulatedPassed?: boolean;
  faults?: SupervisorFaultCounts;
  positives?: number;
}

function buildStaticDebrief(body: DebriefRequestBody): string[] {
  const stateCode = body.stateCode ?? "WA";
  const cfg = getStateConfig(stateCode);
  const faults = body.faults ?? {
    missedHeadCheck: 0,
    brakedBeforeSignalling: 0,
    rollingStop: 0,
    speedCreep: 0,
    lateIndicator: 0,
    verbalIntervention: 0,
  };
  const positives = body.positives ?? 0;
  const mins = body.durationMinutes ?? 15;

  const bullet1 =
    positives > 0
      ? `Awesome progress on "${body.questTitle ?? "your supervised drive"}" (+${mins} mins toward your ${cfg.code} ${cfg.logbookHoursGoal}-hour logbook) — you nailed ${positives} great hazard spot${positives === 1 ? "" : "s"}!`
      : `Solid effort logging ${mins} supervised minutes on "${body.questTitle ?? "your drive"}" toward your ${cfg.code} ${cfg.logbookHoursGoal}-hour logbook goal.`;

  let bullet2 =
    "Your core road positioning and signal timing looked calm and consistent — keep building smooth commentary driving to spot hazards 12 seconds ahead.";
  if (faults.rollingStop > 0) {
    bullet2 = `Priority fix: eliminate rolling stops (${faults.rollingStop} logged). Practise counting 'one-thousand-one, one-thousand-two' at a full 0 km/h stop behind every white Stop line.`;
  } else if (faults.missedHeadCheck > 0) {
    bullet2 = `Priority fix: lock in your shoulder Head Check (${faults.missedHeadCheck} missed) — make 'Mirror -> Signal -> Shoulder Check -> Move' a strict unbreakable habit before every lane move.`;
  } else if (faults.verbalIntervention > 0) {
    bullet2 = `Focus on independent decision-making (${faults.verbalIntervention} supervisor intervention${faults.verbalIntervention === 1 ? "" : "s"}): slow slightly earlier approaching complex intersections so you have extra time to scan.`;
  } else if (faults.speedCreep > 0) {
    bullet2 = `Watch speed creep (${faults.speedCreep} logged): glance at your speedometer every 8–10 seconds, especially downhill and approaching ${cfg.schoolZoneSpeedKmh} km/h school zones.`;
  } else if (faults.brakedBeforeSignalling > 0 || faults.lateIndicator > 0) {
    bullet2 =
      "Tighten your indicator timing: check your rear-view mirror and activate your indicator for at least 3 seconds BEFORE touching the brake pedal.";
  }

  const bullet3 = body.simulatedPassed
    ? `Next drive challenge: keep this PDA-passing standard and try a slightly busier route or dusk session to sharpen gap selection for your ${cfg.code} practical test.`
    : `Next drive challenge: repeat "${body.questTitle ?? "this quest"}" on a quiet loop targeting zero verbal interventions and zero rolling stops — you're building real muscle memory every drive.`;

  return [bullet1, bullet2, bullet3];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as DebriefRequestBody;
    const stateCode = body.stateCode ?? "WA";
    const cfg = getStateConfig(stateCode);

    const aiRes = await generateAiText({
      expectJson: true,
      systemInstruction:
        "You are a warm, encouraging Australian driving instructor giving a post-drive coaching debrief to a learner driver and their supervising parent/passenger. Return ONLY a JSON object with a single key 'bullets' containing an array of exactly 3 short, specific, actionable coaching sentences (celebrate positives first, target top fault second, suggest next drive goal third).",
      userPrompt: JSON.stringify({
        state: `${cfg.name} (${cfg.code})`,
        logbookGoalHours: cfg.logbookHoursGoal,
        questTitle: body.questTitle ?? "Supervised Drive",
        durationMinutes: body.durationMinutes ?? 15,
        simulatedPassed: body.simulatedPassed ?? true,
        faults: body.faults ?? {},
        greatHazardSpots: body.positives ?? 0,
      }),
    });

    if (aiRes) {
      const jsonMatch = aiRes.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]) as { bullets?: unknown };
        if (
          Array.isArray(parsed.bullets) &&
          parsed.bullets.length >= 3 &&
          parsed.bullets.every((b) => typeof b === "string")
        ) {
          return NextResponse.json({
            bullets: parsed.bullets.slice(0, 3),
            source: aiRes.provider,
            model: aiRes.model,
          });
        }
      }
    }

    return NextResponse.json({
      bullets: buildStaticDebrief(body),
      source: "fallback",
    });
  } catch {
    return NextResponse.json({
      bullets: [
        "Great job completing your supervised drive and building real Australian road experience.",
        "Focus on Mirror -> Signal -> Head Check timing and holding complete 2-second stops behind every Stop line.",
        "Keep logging consistent short sessions each week to build calm, automatic PDA readiness.",
      ],
      source: "fallback",
    });
  }
}
