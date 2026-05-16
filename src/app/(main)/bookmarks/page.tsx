"use client";

import { useQuery } from "@tanstack/react-query";
import { Bookmark } from "lucide-react";
import { PostCard } from "@/components/post/post-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PostSkeleton } from "@/components/ui/skeleton";
import { createClient } from "@/lib/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import type { PostWithAuthor } from "@/types/database";

export default function BookmarksPage() {
  const { user: me } = useCurrentUser();

  const { data, isLoading } = useQuery({
    queryKey: ["bookmarks", me?.id],
    enabled: !!me,
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("bookmarks")
        .select(
          "post:posts(*, author:users!posts_user_id_fkey(id,username,avatar_url,bio))"
        )
        .eq("user_id", me!.id)
        .order("created_at", { ascending: false });
      const posts = ((data ?? [])
        .map((r: any) => r.post)
        .filter(Boolean) as PostWithAuthor[]).map((p) => ({
        ...p,
        bookmarked_by_me: true
      }));
      return posts;
    }
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-4">
      <h1 className="text-2xl font-bold">Bookmarks</h1>
      {isLoading ? (
        Array.from({ length: 3 }).map((_, i) => <PostSkeleton key={i} />)
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="size-5" />}
          title="No bookmarks yet"
          description="Tap the bookmark icon on a post to save it for later."
        />
      ) : (
        data.map((p) => <PostCard key={p.id} post={p} />)
      )}
    </div>
  );
}
