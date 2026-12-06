import { NextRequest, NextResponse } from "next/server";
import { getStateConfig, SpecificAUState } from "@/data/states";
import { generateAiText } from "@/lib/aiProvider";

interface ExplainRequestBody {
  stateCode?: SpecificAUState;
  questionText?: string;
  selectedOption?: string;
  correctOption?: string;
  baseExplanation?: string;
  handbookRef?: string;
}

function buildStaticFallback(body: ExplainRequestBody): string {
  const stateCode = body.stateCode ?? "WA";
  const cfg = getStateConfig(stateCode);
  const wasWrong =
    body.selectedOption &&
    body.correctOption &&
    body.selectedOption !== body.correctOption;

  if (wasWrong) {
    return `For ${cfg.name} (${cfg.testName}), the right call is "${body.correctOption}". ${body.baseExplanation ?? ""} On a real practical drive, remember that choosing "${body.selectedOption}" can create a give-way or safety conflict — anchor this rule via ${body.handbookRef ?? "your state road handbook"} so it becomes automatic under test pressure.`;
  }

  return `Great work! Under ${cfg.name} (${cfg.code}) road rules, "${body.correctOption}" is correct. ${body.baseExplanation ?? ""} Keep reinforcing this pattern (${body.handbookRef ?? "Australian Road Rules"}) so your decision is instant on both the theory exam and practical assessment.`;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ExplainRequestBody;
    const stateCode = body.stateCode ?? "WA";
    const cfg = getStateConfig(stateCode);

    const aiRes = await generateAiText({
      systemInstruction:
        "You are a friendly, clear Australian driving instructor coaching an L-plate learner. Explain the road rule in 2-3 concise sentences tailored to the learner's Australian state, highlighting the practical real-road safety reason and a quick memory trick.",
      userPrompt: [
        `State: ${cfg.name} (${cfg.code}) — ${cfg.testName}`,
        `Question: ${body.questionText ?? ""}`,
        `Learner chose: ${body.selectedOption ?? ""}`,
        `Correct answer: ${body.correctOption ?? ""}`,
        `Handbook reference: ${body.handbookRef ?? ""}`,
        `Base rule: ${body.baseExplanation ?? ""}`,
      ].join("\n"),
    });

    if (aiRes) {
      return NextResponse.json({
        explanation: aiRes.text,
        source: aiRes.provider,
        model: aiRes.model,
      });
    }

    return NextResponse.json({
      explanation: buildStaticFallback(body),
      source: "fallback",
    });
  } catch {
    return NextResponse.json({
      explanation:
        "Remember to always prioritise safe give-way margins, scan early, and verify state-specific rules in your official Australian road user handbook.",
      source: "fallback",
    });
  }
}
