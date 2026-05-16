import { NextResponse } from "next/server";
import { chat } from "@/lib/ai/groq";
import { PROMPTS } from "@/lib/ai/prompts";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ipFromHeaders, rateLimit } from "@/lib/utils/rate-limit";
import { sanitizeText } from "@/lib/utils/sanitize";

export const runtime = "nodejs";

const BLOCK_THRESHOLD = 0.7;
const BAN_THRESHOLD = 0.92;

export async function POST(req: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = rateLimit(`moderate:${user.id}:${ipFromHeaders(req.headers)}`, {
    capacity: 30,
    refillPerSec: 1
  });
  if (!rl.ok) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const { text } = await req.json().catch(() => ({}));
  const t = sanitizeText(text, 4000);
  if (!t) return NextResponse.json({ ok: true, toxicity: 0 });

  let toxicity = 0;
  let categories: string[] = [];
  let reason = "";

  try {
    const raw = await chat({
      system: PROMPTS.moderate,
      user: t,
      temperature: 0,
      maxTokens: 200,
      json: true
    });
    const j = JSON.parse(raw);
    toxicity = Math.max(0, Math.min(1, Number(j.toxicity) || 0));
    if (Array.isArray(j.categories)) categories = j.categories.map(String);
    if (typeof j.reason === "string") reason = j.reason;
  } catch {
    toxicity = 0;
  }

  const admin = createAdminClient();
  let action: "none" | "warned" | "blocked" | "banned" = "none";
  let banned = false;
  let blocked = false;

  if (toxicity >= BAN_THRESHOLD) {
    action = "banned";
    banned = true;
    blocked = true;
    const banUntil = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
    await admin.from("users").update({ ban_until: banUntil }).eq("id", user.id);
  } else if (toxicity >= BLOCK_THRESHOLD) {
    action = "blocked";
    blocked = true;
  } else if (toxicity >= 0.4) {
    action = "warned";
  }

  await admin.from("moderation_logs").insert({
    user_id: user.id,
    toxicity_score: Number(toxicity.toFixed(3)),
    detected_text: t.slice(0, 1000),
    action_taken: action
  });

  return NextResponse.json({
    ok: !blocked,
    blocked,
    banned,
    toxicity,
    categories,
    reason,
    action
  });
}
