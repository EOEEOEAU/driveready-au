import { GoogleGenAI } from "@google/genai";

export interface AiGenerateOptions {
  systemInstruction: string;
  userPrompt: string;
  expectJson?: boolean;
  preferredOllamaModel?: string;
}

export interface AiGenerateResult {
  text: string;
  provider: "gemini" | "groq" | "openrouter" | "openai-compatible" | "ollama" | "lmstudio";
  model: string;
}

export interface AiProviderStatus {
  active: boolean;
  provider: string;
  model: string;
  availableOllamaModels: string[];
}

const DEFAULT_OLLAMA_URL = process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";
const DEFAULT_LMSTUDIO_URL = process.env.LMSTUDIO_BASE_URL || "http://127.0.0.1:1234/v1";

async function listOllamaModels(): Promise<string[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${DEFAULT_OLLAMA_URL}/api/tags`, {
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = (await res.json()) as { models?: Array<{ name?: string }> };
    return (data.models ?? [])
      .map((m) => m.name)
      .filter((n): n is string => typeof n === "string" && n.length > 0);
  } catch {
    return [];
  }
}

function pickBestOllamaModel(models: string[], preferred?: string): string | null {
  if (models.length === 0) return null;
  if (preferred && models.includes(preferred)) return preferred;
  const envModel = process.env.OLLAMA_MODEL;
  if (envModel && models.includes(envModel)) return envModel;

  // Prefer fast instruct model for real-time face-to-face voice assessment, then gemma4
  const fastPref = models.find((m) =>
    /qwen2\.5.*7b|llama3\.2|gemma3|mistral|phi/i.test(m)
  );
  if (fastPref) return fastPref;
  const gemmaPref = models.find((m) => /gemma4/i.test(m));
  if (gemmaPref) return gemmaPref;
  return models[0];
}

export async function detectActiveAiProvider(): Promise<AiProviderStatus> {
  if (process.env.GEMINI_API_KEY) {
    return {
      active: true,
      provider: "gemini",
      model: "gemini-4-hydrogen",
      availableOllamaModels: await listOllamaModels(),
    };
  }
  if (process.env.GROQ_API_KEY) {
    return {
      active: true,
      provider: "groq",
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      availableOllamaModels: await listOllamaModels(),
    };
  }
  if (process.env.OPENROUTER_API_KEY) {
    return {
      active: true,
      provider: "openrouter",
      model: process.env.OPENROUTER_MODEL || "google/gemma-3-27b-it:free",
      availableOllamaModels: await listOllamaModels(),
    };
  }
  if (process.env.AI_API_KEY && process.env.AI_BASE_URL) {
    return {
      active: true,
      provider: "openai-compatible",
      model: process.env.AI_MODEL || "gpt-4o-mini",
      availableOllamaModels: await listOllamaModels(),
    };
  }

  const ollamaModels = await listOllamaModels();
  const chosen = pickBestOllamaModel(ollamaModels);
  if (chosen) {
    return {
      active: true,
      provider: "ollama",
      model: chosen,
      availableOllamaModels: ollamaModels,
    };
  }

  return {
    active: false,
    provider: "fallback",
    model: "offline-rules-engine",
    availableOllamaModels: [],
  };
}

async function callOpenAiCompatible(
  baseUrl: string,
  apiKey: string | undefined,
  model: string,
  opts: AiGenerateOptions
): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

    const res = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.4,
        ...(opts.expectJson ? { response_format: { type: "json_object" } } : {}),
        messages: [
          { role: "system", content: opts.systemInstruction },
          { role: "user", content: opts.userPrompt },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Unified Free AI Router:
 * 1. Google Gemini API (Free Tier) if GEMINI_API_KEY is configured
 * 2. Groq Free Tier if GROQ_API_KEY is configured
 * 3. OpenRouter Free Models if OPENROUTER_API_KEY is configured
 * 4. Custom OpenAI-compatible API if AI_API_KEY + AI_BASE_URL are set
 * 5. Local Ollama (100% free, zero registration) at 127.0.0.1:11434
 * 6. Local LM Studio (100% free) at 127.0.0.1:1234/v1
 */
export async function generateAiText(
  opts: AiGenerateOptions
): Promise<AiGenerateResult | null> {
  // 1. Google Gemini API (Free Tier)
  if (process.env.GEMINI_API_KEY) {
    try {
      const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const interaction = await client.interactions.create({
        model: "gemini-4-hydrogen",
        store: false,
        system_instruction: opts.systemInstruction,
        input: opts.userPrompt,
      });
      const text = interaction.output_text?.trim();
      if (text) {
        return { text, provider: "gemini", model: "gemini-4-hydrogen" };
      }
    } catch {
      // Fall through to next provider
    }
  }

  // 2. Groq Free Tier
  if (process.env.GROQ_API_KEY) {
    const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
    const text = await callOpenAiCompatible(
      "https://api.groq.com/openai/v1",
      process.env.GROQ_API_KEY,
      model,
      opts
    );
    if (text) return { text, provider: "groq", model };
  }

  // 3. OpenRouter Free Tier
  if (process.env.OPENROUTER_API_KEY) {
    const model =
      process.env.OPENROUTER_MODEL || "google/gemma-3-27b-it:free";
    const text = await callOpenAiCompatible(
      "https://openrouter.ai/api/v1",
      process.env.OPENROUTER_API_KEY,
      model,
      opts
    );
    if (text) return { text, provider: "openrouter", model };
  }

  // 4. Custom OpenAI-compatible provider
  if (process.env.AI_API_KEY && process.env.AI_BASE_URL) {
    const model = process.env.AI_MODEL || "gpt-4o-mini";
    const text = await callOpenAiCompatible(
      process.env.AI_BASE_URL,
      process.env.AI_API_KEY,
      model,
      opts
    );
    if (text) return { text, provider: "openai-compatible", model };
  }

  // 5. Local Ollama (100% free, zero-registration local LLM)
  const ollamaModels = await listOllamaModels();
  const chosenOllama = pickBestOllamaModel(
    ollamaModels,
    opts.preferredOllamaModel
  );
  if (chosenOllama) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 45000);
      try {
        const res = await fetch(`${DEFAULT_OLLAMA_URL}/api/chat`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Connection: "close",
          },
          signal: controller.signal,
          body: JSON.stringify({
            model: chosenOllama,
            stream: false,
            ...(opts.expectJson ? { format: "json" } : {}),
            options: { temperature: 0.35 },
            messages: [
              { role: "system", content: opts.systemInstruction },
              { role: "user", content: opts.userPrompt },
            ],
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            message?: { content?: string };
          };
          const text = data.message?.content?.trim();
          if (text) {
            return { text, provider: "ollama", model: chosenOllama };
          }
        }
      } catch {
        // Retry once on transient Windows loopback socket contention
      } finally {
        clearTimeout(timer);
      }
    }
  }

  // 6. Local LM Studio server
  try {
    const lmText = await callOpenAiCompatible(
      DEFAULT_LMSTUDIO_URL,
      "lm-studio",
      process.env.LMSTUDIO_MODEL || "local-model",
      opts
    );
    if (lmText) {
      return {
        text: lmText,
        provider: "lmstudio",
        model: process.env.LMSTUDIO_MODEL || "local-model",
      };
    }
  } catch {
    // Fall through to offline fallback
  }

  return null;
}
