"use client";

import { Button } from "@/components/ui/button";
import { useIsFollowing, useToggleFollow } from "@/hooks/use-follow";
import { useCurrentUser } from "@/hooks/use-current-user";
import { cn } from "@/lib/utils/cn";

export function FollowButton({
  targetId,
  compact
}: {
  targetId: string;
  compact?: boolean;
}) {
  const { user: me } = useCurrentUser();
  const { data: following } = useIsFollowing(me?.id ?? null, targetId);
  const toggle = useToggleFollow(me?.id ?? null);

  if (!me || me.id === targetId) return null;

  return (
    <Button
      size={compact ? "sm" : "md"}
      variant={following ? "outline" : "primary"}
      loading={toggle.isPending}
      onClick={() =>
        toggle.mutate({ targetId, currentlyFollowing: !!following })
      }
      className={cn(compact && "min-w-[80px]")}
    >
      {following ? "Following" : "Follow"}
    </Button>
  );
}
