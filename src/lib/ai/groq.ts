import Groq from "groq-sdk";

let _client: Groq | null = null;

export function getGroq() {
  if (_client) return _client;
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("Missing GROQ_API_KEY");
  _client = new Groq({ apiKey });
  return _client;
}

export const GROQ_MODEL = process.env.GROQ_MODEL || "llama-3.1-8b-instant";

export interface ChatOptions {
  system: string;
  user: string;
  temperature?: number;
  maxTokens?: number;
  json?: boolean;
}

export async function chat({ system, user, temperature = 0.6, maxTokens = 600, json }: ChatOptions) {
  const completion = await getGroq().chat.completions.create({
    model: GROQ_MODEL,
    temperature,
    max_tokens: maxTokens,
    response_format: json ? { type: "json_object" } : undefined,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user }
    ]
  });
  return completion.choices[0]?.message?.content?.trim() ?? "";
}
