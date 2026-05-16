"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { Reply } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { timeAgo } from "@/lib/utils/time";
import { createClient } from "@/lib/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import type { CommentWithAuthor } from "@/types/database";

export function CommentThread({ postId, postAuthorId }: { postId: string; postAuthorId: string }) {
  const { user: me } = useCurrentUser();
  const [comments, setComments] = useState<CommentWithAuthor[] | null>(null);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [replyTo, setReplyTo] = useState<{ id: string; username: string } | null>(null);

  async function load() {
    const supabase = createClient();
    const { data } = await supabase
      .from("comments")
      .select("*, author:users!comments_user_id_fkey(id,username,avatar_url)")
      .eq("post_id", postId)
      .order("created_at", { ascending: true });
    const all = (data ?? []) as CommentWithAuthor[];
    const map = new Map<string, CommentWithAuthor>();
    all.forEach((c) => map.set(c.id, { ...c, replies: [] }));
    const tree: CommentWithAuthor[] = [];
    for (const c of map.values()) {
      if (c.parent_id && map.has(c.parent_id)) {
        map.get(c.parent_id)!.replies!.push(c);
      } else {
        tree.push(c);
      }
    }
    setComments(tree);
  }

  useEffect(() => {
    load();
    const supabase = createClient();
    const channel = supabase
      .channel(`comments-${postId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "comments", filter: `post_id=eq.${postId}` },
        () => load()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId]);

  async function submit() {
    if (!me) return;
    const content = text.trim();
    if (!content) return;
    setSubmitting(true);
    try {
      const mod = await fetch("/api/moderate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: content })
      }).then((r) => r.json());
      if (mod?.banned) {
        toast.error("Account suspended for 30 days due to severe toxicity.");
        return;
      }
      if (mod?.blocked) {
        toast.error(`Comment blocked: ${mod.reason || "toxic content"}`);
        return;
      }

      const supabase = createClient();
      const { error } = await supabase.from("comments").insert({
        post_id: postId,
        user_id: me.id,
        parent_id: replyTo?.id ?? null,
        content
      });
      if (error) throw error;

      // notify
      if (postAuthorId !== me.id) {
        await supabase.from("notifications").insert({
          user_id: postAuthorId,
          type: replyTo ? "reply" : "comment",
          sender_id: me.id,
          post_id: postId
        });
      }
      setText("");
      setReplyTo(null);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {me && (
        <div className="rounded-2xl border border-border bg-card p-3">
          {replyTo && (
            <div className="mb-2 text-xs text-muted-foreground flex items-center gap-2">
              Replying to <span className="font-semibold text-foreground">@{replyTo.username}</span>
              <button
                onClick={() => setReplyTo(null)}
                className="text-rose-500 text-xs hover:underline"
              >
                cancel
              </button>
            </div>
          )}
          <div className="flex gap-2">
            <Avatar src={me.avatar_url} name={me.username} size={36} />
            <div className="flex-1">
              <Textarea
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, 1000))}
                rows={2}
                placeholder={replyTo ? "Write a reply…" : "Write a comment…"}
                className="border-0 px-0 focus:ring-0"
              />
              <div className="flex justify-end">
                <Button onClick={submit} loading={submitting} disabled={!text.trim()}>
                  {replyTo ? "Reply" : "Comment"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {comments === null ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex gap-3 rounded-2xl border border-border p-3">
              <Skeleton className="h-9 w-9 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="h-3 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <EmptyState title="No comments yet" description="Be the first to share your thoughts." />
      ) : (
        <ul className="space-y-3">
          {comments.map((c) => (
            <CommentItem key={c.id} comment={c} onReply={(t) => setReplyTo(t)} />
          ))}
        </ul>
      )}
    </div>
  );
}

function CommentItem({
  comment,
  onReply
}: {
  comment: CommentWithAuthor;
  onReply: (t: { id: string; username: string }) => void;
}) {
  return (
    <li className="rounded-2xl border border-border bg-card p-3">
      <div className="flex gap-3">
        <Link href={`/profile/${comment.author.username}`}>
          <Avatar src={comment.author.avatar_url} name={comment.author.username} size={36} />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Link href={`/profile/${comment.author.username}`} className="font-semibold hover:underline">
              @{comment.author.username}
            </Link>
            <span className="text-xs text-muted-foreground">{timeAgo(comment.created_at)}</span>
          </div>
          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{comment.content}</p>
          <button
            onClick={() => onReply({ id: comment.id, username: comment.author.username })}
            className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <Reply className="size-3" /> Reply
          </button>

          {comment.replies && comment.replies.length > 0 && (
            <ul className="mt-3 space-y-2 border-l border-border pl-3">
              {comment.replies.map((r) => (
                <li key={r.id} className="flex gap-2">
                  <Link href={`/profile/${r.author.username}`}>
                    <Avatar src={r.author.avatar_url} name={r.author.username} size={28} />
                  </Link>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Link href={`/profile/${r.author.username}`} className="text-sm font-semibold hover:underline">
                        @{r.author.username}
                      </Link>
                      <span className="text-xs text-muted-foreground">{timeAgo(r.created_at)}</span>
                    </div>
                    <p className="mt-0.5 whitespace-pre-wrap text-sm leading-relaxed">{r.content}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </li>
  );
}
