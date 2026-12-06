/**
 * DriveReady AU — 360+ Question Bank Expansion CLI Script
 *
 * Calls Google Gemini API (gemini-4-hydrogen) in batches of 20 across all 10
 * official Australian road-rule categories with strict runtime schema validation,
 * deduplicating against SEED_QUESTIONS and writing to /src/data/generatedQuestions.json.
 *
 * Usage:
 *   GEMINI_API_KEY=your_key npm run generate:questions
 */

import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import {
  ALL_CATEGORIES,
  AUState,
  DiagramConfig,
  Question,
  QuestionCategory,
} from "../data/states";
import { SEED_QUESTIONS } from "../data/seedQuestions";

const VALID_STATES: AUState[] = [
  "ALL",
  "WA",
  "NSW",
  "VIC",
  "QLD",
  "SA",
  "TAS",
  "ACT",
  "NT",
];

const VALID_DIAGRAM_TYPES = new Set([
  "t-intersection",
  "four-way",
  "roundabout",
  "multi-lane",
  "none",
]);

const VALID_POSITIONS = new Set(["north", "south", "east", "west"]);
const VALID_ACTIONS = new Set(["straight", "left", "right", "u-turn"]);
const VALID_LABELS = new Set(["A", "B", "C"]);
const VALID_SIGNS = new Set([
  "STOP",
  "GIVE_WAY",
  "TRAFFIC_LIGHT_GREEN",
  "NO_UTURN",
  "SCHOOL_ZONE",
]);

const BATCH_SIZE = 20;
const BATCHES_PER_CATEGORY = 2; // 20 * 2 * 10 = 400 generated + 46 seed > 360+

function validateDiagram(raw: unknown): DiagramConfig | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const d = raw as Record<string, unknown>;
  if (typeof d.type !== "string" || !VALID_DIAGRAM_TYPES.has(d.type)) {
    return undefined;
  }
  if (d.type === "none") return undefined;
  if (!Array.isArray(d.cars) || d.cars.length === 0) return undefined;

  const cars: DiagramConfig["cars"] = [];
  for (const c of d.cars) {
    if (!c || typeof c !== "object") continue;
    const car = c as Record<string, unknown>;
    if (
      typeof car.id === "string" &&
      typeof car.label === "string" &&
      VALID_LABELS.has(car.label) &&
      typeof car.color === "string" &&
      typeof car.position === "string" &&
      VALID_POSITIONS.has(car.position) &&
      typeof car.action === "string" &&
      VALID_ACTIONS.has(car.action)
    ) {
      cars.push({
        id: car.id,
        label: car.label as "A" | "B" | "C",
        color: car.color,
        position: car.position as "north" | "south" | "east" | "west",
        action: car.action as "straight" | "left" | "right" | "u-turn",
      });
    }
  }
  if (cars.length === 0) return undefined;

  const sign =
    typeof d.sign === "string" && VALID_SIGNS.has(d.sign)
      ? (d.sign as DiagramConfig["sign"])
      : undefined;

  return {
    type: d.type as DiagramConfig["type"],
    cars,
    sign,
  };
}

function validateQuestion(
  raw: unknown,
  category: QuestionCategory,
  fallbackId: string
): Question | null {
  if (!raw || typeof raw !== "object") return null;
  const q = raw as Record<string, unknown>;

  if (typeof q.questionText !== "string" || q.questionText.trim().length < 15) {
    return null;
  }
  if (
    !Array.isArray(q.options) ||
    q.options.length !== 4 ||
    !q.options.every((o) => typeof o === "string" && o.trim().length > 0)
  ) {
    return null;
  }
  if (
    typeof q.correctIndex !== "number" ||
    !Number.isInteger(q.correctIndex) ||
    q.correctIndex < 0 ||
    q.correctIndex > 3
  ) {
    return null;
  }
  if (typeof q.explanation !== "string" || q.explanation.trim().length < 15) {
    return null;
  }

  const rawStates = Array.isArray(q.states) ? q.states : ["ALL"];
  const states = rawStates.filter(
    (s): s is AUState => typeof s === "string" && VALID_STATES.includes(s as AUState)
  );
  if (states.length === 0) states.push("ALL");

  const rawExcluded = Array.isArray(q.excludedStates) ? q.excludedStates : [];
  const excludedStates = rawExcluded.filter(
    (s): s is AUState => typeof s === "string" && VALID_STATES.includes(s as AUState)
  );

  const diff = q.difficulty === 1 || q.difficulty === 2 || q.difficulty === 3 ? q.difficulty : 2;

  return {
    id:
      typeof q.id === "string" && q.id.trim().length >= 3
        ? q.id.trim()
        : fallbackId,
    states,
    ...(excludedStates.length > 0 ? { excludedStates } : {}),
    category,
    difficulty: diff,
    isCriticalFail: Boolean(q.isCriticalFail),
    questionText: q.questionText.trim(),
    options: (q.options as string[]).map((o) => o.trim()),
    correctIndex: q.correctIndex,
    explanation: q.explanation.trim(),
    handbookRef:
      typeof q.handbookRef === "string" && q.handbookRef.trim().length > 0
        ? q.handbookRef.trim()
        : "Australian Road Rules",
    diagram: validateDiagram(q.diagram),
  };
}

async function generateBatch(
  client: GoogleGenAI,
  category: QuestionCategory,
  batchNumber: number,
  existingTexts: Set<string>
): Promise<Question[]> {
  const prompt = `Generate ${BATCH_SIZE} unique, accurate Australian Learner Driver Theory Test multiple-choice questions for the category: "${category}" (Batch ${batchNumber}).

STRICT REQUIREMENTS:
- Follow Australian Left-Hand-Drive (LHD) road rules accurately.
- Mix national questions (states: ["ALL"]) with state-specific overrides (WA, NSW, VIC, QLD, SA, TAS, ACT, NT) using excludedStates where appropriate (e.g. VIC U-turns, NT 60 km/h built-up default, SA 25 km/h school zones, NSW 90 km/h L-max).
- Return ONLY a valid JSON array of objects matching this exact schema:
[
  {
    "id": "gen-${category.slice(0, 3).toLowerCase()}-${batchNumber}-01",
    "states": ["ALL"],
    "excludedStates": [],
    "category": "${category}",
    "difficulty": 1 | 2 | 3,
    "isCriticalFail": true | false,
    "questionText": "...",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctIndex": 0,
    "explanation": "...",
    "handbookRef": "Australian Road Rules — Rule ...",
    "diagram": {
      "type": "t-intersection" | "four-way" | "roundabout" | "multi-lane" | "none",
      "cars": [{"id":"a","label":"A","color":"#FACC15","position":"south","action":"straight"}],
      "sign": "STOP"
    }
  }
]
Include a diagram object on at least 4 questions if the category involves intersections, roundabouts, lanes, or signs; omit diagram otherwise. No markdown prose outside the JSON array.`;

  const interaction = await client.interactions.create({
    model: "gemini-4-hydrogen",
    store: false,
    input: prompt,
  });

  const raw = interaction.output_text?.trim() ?? "";
  const arrayMatch = raw.match(/\[[\s\S]*\]/);
  if (!arrayMatch) {
    throw new Error(`No JSON array returned for ${category} batch ${batchNumber}`);
  }

  const parsed = JSON.parse(arrayMatch[0]) as unknown[];
  const valid: Question[] = [];

  for (let i = 0; i < parsed.length; i++) {
    const fallbackId = `gen-${category
      .toLowerCase()
      .replace(/[^a-z]/g, "")
      .slice(0, 6)}-b${batchNumber}-${String(i + 1).padStart(2, "0")}`;
    const q = validateQuestion(parsed[i], category, fallbackId);
    if (!q) continue;

    const fingerprint = q.questionText.toLowerCase().replace(/\s+/g, " ");
    if (existingTexts.has(fingerprint)) continue;

    existingTexts.add(fingerprint);
    valid.push(q);
  }

  return valid;
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error(
      "Missing GEMINI_API_KEY environment variable. Set GEMINI_API_KEY and re-run `npm run generate:questions`."
    );
    process.exit(1);
  }

  const client = new GoogleGenAI({ apiKey });
  const existingTexts = new Set(
    SEED_QUESTIONS.map((q) => q.questionText.toLowerCase().replace(/\s+/g, " "))
  );
  const allGenerated: Question[] = [];

  console.log(
    `Starting DriveReady AU question generation across ${ALL_CATEGORIES.length} categories...`
  );

  for (const category of ALL_CATEGORIES) {
    for (let batch = 1; batch <= BATCHES_PER_CATEGORY; batch++) {
      try {
        console.log(`Generating "${category}" — Batch ${batch}/${BATCHES_PER_CATEGORY}...`);
        const batchQuestions = await generateBatch(
          client,
          category,
          batch,
          existingTexts
        );
        allGenerated.push(...batchQuestions);
        console.log(
          `  -> Validated ${batchQuestions.length} unique questions (total generated: ${allGenerated.length})`
        );
      } catch (err) {
        console.warn(
          `  -> Skipping failed batch (${category} #${batch}):`,
          err instanceof Error ? err.message : String(err)
        );
      }
    }
  }

  const combined = [...SEED_QUESTIONS, ...allGenerated];
  const outputPath = path.resolve(
    process.cwd(),
    "src/data/generatedQuestions.json"
  );
  fs.writeFileSync(outputPath, JSON.stringify(combined, null, 2), "utf8");

  console.log(
    `\nSuccess! Wrote ${combined.length} total unique questions (${SEED_QUESTIONS.length} seed + ${allGenerated.length} generated) to ${outputPath}`
  );
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
