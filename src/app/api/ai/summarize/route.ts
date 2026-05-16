import { NextResponse } from "next/server";
import { chat } from "@/lib/ai/groq";
import { PROMPTS } from "@/lib/ai/prompts";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ipFromHeaders, rateLimit } from "@/lib/utils/rate-limit";
import { sanitizeText } from "@/lib/utils/sanitize";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = rateLimit(`ai-summary:${user.id}:${ipFromHeaders(req.headers)}`, {
    capacity: 15, refillPerSec: 0.5
  });
  if (!rl.ok) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const { text } = await req.json().catch(() => ({}));
  const t = sanitizeText(text, 8000);
  if (!t) return NextResponse.json({ error: "Empty text" }, { status: 400 });

  try {
    const result = await chat({ system: PROMPTS.summarize, user: t, temperature: 0.3, maxTokens: 200 });
    return NextResponse.json({ result });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "AI error" }, { status: 500 });
  }
}
