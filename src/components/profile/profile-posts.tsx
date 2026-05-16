"use client";

import { useQuery } from "@tanstack/react-query";
import { PostCard } from "@/components/post/post-card";
import { PostSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { createClient } from "@/lib/supabase/client";
import type { PostWithAuthor } from "@/types/database";

export function ProfilePosts({ userId }: { userId: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["profile-posts", userId],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("posts")
        .select("*, author:users!posts_user_id_fkey(id,username,avatar_url,bio)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50);
      return (data ?? []) as PostWithAuthor[];
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <PostSkeleton key={i} />
        ))}
      </div>
    );
  }
  if (!data || data.length === 0) {
    return <EmptyState title="No posts yet" />;
  }
  return (
    <div className="space-y-4">
      {data.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
    </div>
  );
}
