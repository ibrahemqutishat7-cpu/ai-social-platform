"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Heart, MessageCircle, UserPlus } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { timeAgo } from "@/lib/utils/time";
import { createClient } from "@/lib/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import type { NotificationWithSender } from "@/types/database";

export default function NotificationsPage() {
  const { user: me } = useCurrentUser();
  const [items, setItems] = useState<NotificationWithSender[] | null>(null);

  useEffect(() => {
    if (!me) return;
    const supabase = createClient();

    async function load() {
      const { data } = await supabase
        .from("notifications")
        .select(
          "*, sender:users!notifications_sender_id_fkey(id,username,avatar_url), post:posts(id,content)"
        )
        .eq("user_id", me!.id)
        .order("created_at", { ascending: false })
        .limit(50);
      setItems((data ?? []) as NotificationWithSender[]);
      // mark all as read
      await supabase
        .from("notifications")
        .update({ read: true })
        .eq("user_id", me!.id)
        .eq("read", false);
    }
    load();

    const channel = supabase
      .channel("notif-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${me.id}`
        },
        () => load()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [me]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-4">
      <h1 className="text-2xl font-bold">Notifications</h1>

      {items === null ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex gap-3 rounded-2xl border border-border p-3">
              <Skeleton className="h-9 w-9 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-2 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell className="size-5" />}
          title="No notifications yet"
          description="When people interact with you, you'll see it here."
        />
      ) : (
        <ul className="space-y-2">
          {items.map((n) => (
            <li
              key={n.id}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3"
            >
              <div className="relative">
                {n.sender ? (
                  <Avatar src={n.sender.avatar_url} name={n.sender.username} size={40} />
                ) : (
                  <Avatar size={40} name="?" />
                )}
                <span className="absolute -bottom-1 -right-1 grid place-items-center size-5 rounded-full bg-card border border-border">
                  {n.type === "like" && <Heart className="size-3 text-rose-500 fill-rose-500" />}
                  {(n.type === "comment" || n.type === "reply") && (
                    <MessageCircle className="size-3 text-primary" />
                  )}
                  {n.type === "follow" && <UserPlus className="size-3 text-emerald-500" />}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm">
                  {n.sender ? (
                    <Link
                      href={`/profile/${n.sender.username}`}
                      className="font-semibold hover:underline"
                    >
                      @{n.sender.username}
                    </Link>
                  ) : (
                    <span className="font-semibold">Someone</span>
                  )}{" "}
                  {n.type === "like" && "liked your post"}
                  {n.type === "comment" && "commented on your post"}
                  {n.type === "reply" && "replied to your comment"}
                  {n.type === "follow" && "started following you"}
                  {n.type === "mention" && "mentioned you"}
                </p>
                {n.post?.content && (
                  <Link
                    href={`/post/${n.post.id}`}
                    className="block text-xs text-muted-foreground truncate hover:underline"
                  >
                    "{n.post.content}"
                  </Link>
                )}
                <p className="text-xs text-muted-foreground">{timeAgo(n.created_at)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
