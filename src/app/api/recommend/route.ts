import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { chat } from "@/lib/ai/groq";

export const runtime = "nodejs";

/**
 * AI-powered recommendations:
 * 1) Build an interest signal from posts the user liked recently.
 * 2) Ask Groq to extract 5 topical keywords.
 * 3) Fetch matching candidate posts (excl. own) and rank by recency × likes.
 */
export async function POST() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Fetch up to 20 recent likes by the user
  const { data: liked } = await supabase
    .from("likes")
    .select("posts(content)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  const sample =
    (liked ?? [])
      .map((r: any) => r.posts?.content)
      .filter(Boolean)
      .join("\n---\n")
      .slice(0, 4000) || "general lifestyle, technology, creators";

  let keywords: string[] = [];
  try {
    const raw = await chat({
      system:
        'Extract up to 5 single-word topical keywords from these social posts. Return JSON: {"keywords":["..."]}. Lowercase, no hashtags.',
      user: sample,
      json: true,
      temperature: 0.2,
      maxTokens: 120
    });
    const j = JSON.parse(raw);
    if (Array.isArray(j.keywords)) keywords = j.keywords.map(String).slice(0, 5);
  } catch {
    /* ignore */
  }

  let candidates: any[] = [];

  if (keywords.length) {
    const orFilter = keywords.map((k) => `content.ilike.%${k}%`).join(",");
    const { data } = await supabase
      .from("posts")
      .select("*, author:users!posts_user_id_fkey(id,username,avatar_url,bio)")
      .or(orFilter)
      .neq("user_id", user.id)
      .order("likes_count", { ascending: false })
      .limit(40);
    candidates = data ?? [];
  }

  if (candidates.length < 6) {
    const { data } = await supabase
      .from("posts")
      .select("*, author:users!posts_user_id_fkey(id,username,avatar_url,bio)")
      .neq("user_id", user.id)
      .order("likes_count", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(20);
    const seen = new Set(candidates.map((c) => c.id));
    for (const p of data ?? []) if (!seen.has(p.id)) candidates.push(p);
  }

  const now = Date.now();
  candidates.sort((a, b) => {
    const ageA = (now - new Date(a.created_at).getTime()) / 86400000;
    const ageB = (now - new Date(b.created_at).getTime()) / 86400000;
    const scoreA = a.likes_count - ageA * 0.5;
    const scoreB = b.likes_count - ageB * 0.5;
    return scoreB - scoreA;
  });

  return NextResponse.json({ posts: candidates.slice(0, 12), keywords });
}
