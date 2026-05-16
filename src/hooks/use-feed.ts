"use client";

import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import type { PostWithAuthor } from "@/types/database";

const PAGE_SIZE = 10;

export type FeedScope = "for-you" | "following";

export function useFeed(scope: FeedScope, meId: string | null) {
  const qc = useQueryClient();

  const query = useInfiniteQuery({
    queryKey: ["feed", scope, meId],
    initialPageParam: 0 as number,
    queryFn: async ({ pageParam }) => {
      const supabase = createClient();
      const from = (pageParam as number) * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      let q = supabase
        .from("posts")
        .select(
          "*, author:users!posts_user_id_fkey(id,username,avatar_url,bio)"
        )
        .order("created_at", { ascending: false })
        .range(from, to);

      if (scope === "following" && meId) {
        const { data: f } = await supabase
          .from("follows")
          .select("following_id")
          .eq("follower_id", meId);
        const ids = (f ?? []).map((r) => r.following_id);
        if (ids.length === 0) return { posts: [], nextPage: null };
        q = q.in("user_id", ids);
      }

      const { data, error } = await q;
      if (error) throw error;
      const posts = (data ?? []) as PostWithAuthor[];

      // hydrate liked_by_me and bookmarked_by_me
      if (meId && posts.length) {
        const ids = posts.map((p) => p.id);
        const [{ data: likes }, { data: bms }] = await Promise.all([
          supabase.from("likes").select("post_id").in("post_id", ids).eq("user_id", meId),
          supabase.from("bookmarks").select("post_id").in("post_id", ids).eq("user_id", meId)
        ]);
        const likeSet = new Set((likes ?? []).map((l) => l.post_id));
        const bmSet = new Set((bms ?? []).map((b) => b.post_id));
        for (const p of posts) {
          p.liked_by_me = likeSet.has(p.id);
          p.bookmarked_by_me = bmSet.has(p.id);
        }
      }

      return {
        posts,
        nextPage: posts.length === PAGE_SIZE ? (pageParam as number) + 1 : null
      };
    },
    getNextPageParam: (last) => last.nextPage
  });

  // Realtime: prepend newly-created posts on the For-You feed
  useEffect(() => {
    if (scope !== "for-you") return;
    const supabase = createClient();
    const channel = supabase
      .channel("realtime-posts")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "posts" },
        () => qc.invalidateQueries({ queryKey: ["feed", scope, meId] })
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [scope, meId, qc]);

  return query;
}
