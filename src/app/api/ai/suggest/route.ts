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

  const rl = rateLimit(`ai-suggest:${user.id}:${ipFromHeaders(req.headers)}`, {
    capacity: 25, refillPerSec: 1
  });
  if (!rl.ok) return NextResponse.json({ suggestions: [] });

  const { text } = await req.json().catch(() => ({}));
  const t = sanitizeText(text, 1000);
  if (t.length < 10) return NextResponse.json({ suggestions: [] });

  try {
    const raw = await chat({
      system: PROMPTS.suggest,
      user: t,
      temperature: 0.7,
      maxTokens: 200,
      json: true
    });
    let suggestions: string[] = [];
    try {
      const j = JSON.parse(raw);
      if (Array.isArray(j.suggestions))
        suggestions = j.suggestions
          .filter((x: unknown) => typeof x === "string")
          .slice(0, 3);
    } catch {
      /* ignore */
    }
    return NextResponse.json({ suggestions });
  } catch {
    return NextResponse.json({ suggestions: [] });
  }
}
