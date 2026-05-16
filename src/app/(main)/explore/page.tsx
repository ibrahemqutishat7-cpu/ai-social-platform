"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Compass, Flame, Search, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import { Skeleton, PostSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { PostCard } from "@/components/post/post-card";
import { useDebounce } from "@/hooks/use-debounce";
import { useCurrentUser } from "@/hooks/use-current-user";
import { createClient } from "@/lib/supabase/client";
import type { PostWithAuthor, UserRow } from "@/types/database";
import { FollowButton } from "@/components/profile/follow-button";

type Tab = "trending" | "people" | "ai";

export default function ExplorePage() {
  const [tab, setTab] = useState<Tab>("trending");
  const [q, setQ] = useState("");
  const dq = useDebounce(q, 350);
  const { user: me } = useCurrentUser();

  const [trending, setTrending] = useState<PostWithAuthor[] | null>(null);
  const [people, setPeople] = useState<UserRow[] | null>(null);
  const [aiRecs, setAiRecs] = useState<PostWithAuthor[] | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Trending: top posts from last 7 days by likes_count
  useEffect(() => {
    const supabase = createClient();
    (async () => {
      setTrending(null);
      const since = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
      let query = supabase
        .from("posts")
        .select("*, author:users!posts_user_id_fkey(id,username,avatar_url,bio)")
        .gte("created_at", since)
        .order("likes_count", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(20);
      if (dq.trim()) query = query.ilike("content", `%${dq.trim()}%`);
      const { data } = await query;
      setTrending((data ?? []) as PostWithAuthor[]);
    })();
  }, [dq]);

  // People search
  useEffect(() => {
    if (tab !== "people") return;
    const supabase = createClient();
    (async () => {
      setPeople(null);
      let q2 = supabase.from("users").select("*").limit(30);
      if (dq.trim()) q2 = q2.ilike("username", `%${dq.trim()}%`);
      else q2 = q2.order("created_at", { ascending: false });
      const { data } = await q2;
      setPeople((data ?? []) as UserRow[]);
    })();
  }, [tab, dq]);

  // AI recommendations
  useEffect(() => {
    if (tab !== "ai" || !me) return;
    (async () => {
      try {
        setAiLoading(true);
        const r = await fetch("/api/recommend", { method: "POST" });
        const j = await r.json();
        setAiRecs(j.posts ?? []);
      } finally {
        setAiLoading(false);
      }
    })();
  }, [tab, me]);

  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: "trending", label: "Trending", icon: Flame },
    { id: "people", label: "People", icon: Compass },
    { id: "ai", label: "For you · AI", icon: Sparkles }
  ];

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-5">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold">Explore</h1>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={tab === "people" ? "Search people…" : "Search posts…"}
            className="pl-9 h-11"
          />
        </div>

        <div className="flex gap-1 overflow-x-auto no-scrollbar">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={
                  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm transition " +
                  (active
                    ? "bg-gradient-brand text-white shadow"
                    : "bg-muted text-foreground hover:bg-border")
                }
              >
                <Icon className="size-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === "trending" && (
        <div className="space-y-4">
          {trending === null ? (
            Array.from({ length: 4 }).map((_, i) => <PostSkeleton key={i} />)
          ) : trending.length === 0 ? (
            <EmptyState title="Nothing trending yet" description="Be the first to post!" />
          ) : (
            trending.map((p) => <PostCard key={p.id} post={p} />)
          )}
        </div>
      )}

      {tab === "people" && (
        <div className="space-y-2">
          {people === null
            ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-2xl border border-border">
                  <Skeleton className="h-11 w-11 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-1/3" />
                    <Skeleton className="h-2 w-1/2" />
                  </div>
                </div>
              ))
            : people.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center gap-3 p-3 rounded-2xl border border-border bg-card"
                >
                  <Link href={`/profile/${u.username}`}>
                    <Avatar src={u.avatar_url} name={u.username} size={44} />
                  </Link>
                  <Link href={`/profile/${u.username}`} className="min-w-0 flex-1">
                    <div className="font-semibold truncate">@{u.username}</div>
                    <div className="text-xs text-muted-foreground truncate">
                      {u.bio || "New on SociAI"}
                    </div>
                  </Link>
                  <FollowButton targetId={u.id} compact />
                </div>
              ))}
        </div>
      )}

      {tab === "ai" && (
        <div className="space-y-4">
          {aiLoading || aiRecs === null ? (
            Array.from({ length: 3 }).map((_, i) => <PostSkeleton key={i} />)
          ) : aiRecs.length === 0 ? (
            <EmptyState
              title="No AI recommendations yet"
              description="Engage with a few posts and we'll personalize your feed."
            />
          ) : (
            aiRecs.map((p) => <PostCard key={p.id} post={p} />)
          )}
        </div>
      )}
    </div>
  );
}
