"use client";

import { useEffect } from "react";
import { useInView } from "react-intersection-observer";
import { useFeed, type FeedScope } from "@/hooks/use-feed";
import { PostCard } from "@/components/post/post-card";
import { PostSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useCurrentUser } from "@/hooks/use-current-user";

export function FeedList({ scope }: { scope: FeedScope }) {
  const { user: me } = useCurrentUser();
  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useFeed(scope, me?.id ?? null);
  const { ref, inView } = useInView({ rootMargin: "400px" });

  useEffect(() => {
    if (inView && hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [inView, hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <PostSkeleton key={i} />
        ))}
      </div>
    );
  }

  const posts = data?.pages.flatMap((p) => p.posts) ?? [];

  if (posts.length === 0) {
    return (
      <EmptyState
        title={scope === "following" ? "No posts from people you follow yet" : "Your feed is empty"}
        description={
          scope === "following"
            ? "Follow some creators on the Explore page."
            : "Be the first to post — share something with the world."
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      {posts.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
      <div ref={ref} className="h-10" />
      {isFetchingNextPage && <PostSkeleton />}
    </div>
  );
}
