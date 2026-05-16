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

  const rl = rateLimit(`ai-bio:${user.id}:${ipFromHeaders(req.headers)}`, {
    capacity: 10, refillPerSec: 0.3
  });
  if (!rl.ok) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const { keywords, text } = await req.json().catch(() => ({}));
  const seed = sanitizeText(keywords || text || "creator on a modern social network");

  try {
    const result = await chat({ system: PROMPTS.bio, user: seed, temperature: 0.85, maxTokens: 200 });
    return NextResponse.json({ result });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "AI error" }, { status: 500 });
  }
}
