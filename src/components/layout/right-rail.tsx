"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Avatar } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { createClient } from "@/lib/supabase/client";
import type { UserRow } from "@/types/database";
import { FollowButton } from "@/components/profile/follow-button";

export function RightRail({ meId }: { meId: string | null }) {
  const { data, isLoading } = useQuery({
    queryKey: ["suggested-users", meId],
    queryFn: async () => {
      const supabase = createClient();
      const { data: users } = await supabase
        .from("users")
        .select("id,username,avatar_url,bio")
        .neq("id", meId ?? "")
        .order("created_at", { ascending: false })
        .limit(5);
      return (users ?? []) as Pick<UserRow, "id" | "username" | "avatar_url" | "bio">[];
    },
    enabled: !!meId
  });

  return (
    <aside className="hidden xl:block xl:w-[320px] shrink-0 px-4 py-6 sticky top-0 h-screen overflow-y-auto">
      <div className="rounded-2xl border border-border bg-card p-4">
        <h3 className="text-sm font-semibold mb-3">Suggested for you</h3>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-9 w-9 rounded-full" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-2 w-32" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <ul className="space-y-3">
            {data?.map((u) => (
              <li key={u.id} className="flex items-center gap-3">
                <Link href={`/profile/${u.username}`}>
                  <Avatar src={u.avatar_url} name={u.username} size={36} />
                </Link>
                <Link href={`/profile/${u.username}`} className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">@{u.username}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {u.bio || "New on SociAI"}
                  </div>
                </Link>
                <FollowButton targetId={u.id} compact />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 mt-4 text-xs text-muted-foreground space-y-1">
        <p>
          <span className="font-semibold text-foreground">SociAI</span> · 2026
        </p>
        <p>Built with Next.js · Supabase · Groq</p>
      </div>
    </aside>
  );
}
