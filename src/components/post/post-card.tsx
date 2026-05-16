"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Bookmark,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Share2,
  Sparkles,
  Trash2,
  Edit3,
  Flag
} from "lucide-react";
import toast from "react-hot-toast";
import { useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Dropdown, DropdownItem } from "@/components/ui/dropdown";
import { cn } from "@/lib/utils/cn";
import { timeAgo } from "@/lib/utils/time";
import type { PostWithAuthor } from "@/types/database";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useToggleLike } from "@/hooks/use-toggle-like";
import { useToggleBookmark } from "@/hooks/use-toggle-bookmark";
import { createClient } from "@/lib/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { EditPostModal } from "@/components/post/edit-post-modal";

export function PostCard({ post }: { post: PostWithAuthor }) {
  const { user: me } = useCurrentUser();
  const qc = useQueryClient();
  const like = useToggleLike(me?.id ?? null);
  const bookmark = useToggleBookmark(me?.id ?? null);
  const [editing, setEditing] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const [summarizing, setSummarizing] = useState(false);

  const isOwner = me?.id === post.user_id;

  async function deletePost() {
    if (!confirm("Delete this post?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (error) toast.error(error.message);
    else {
      toast.success("Post deleted");
      qc.invalidateQueries({ queryKey: ["feed"] });
      qc.invalidateQueries({ queryKey: ["profile-posts"] });
    }
  }

  async function reportPost() {
    if (!me) return;
    const reason = prompt("Why are you reporting this post?");
    if (!reason) return;
    const supabase = createClient();
    await supabase.from("reports").insert({
      reporter_id: me.id,
      reported_user: post.user_id,
      post_id: post.id,
      reason
    });
    toast.success("Reported. Thanks for keeping SociAI safe.");
  }

  async function summarize() {
    if (post.content.length < 200) {
      toast("Post is already short");
      return;
    }
    try {
      setSummarizing(true);
      const r = await fetch("/api/ai/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: post.content })
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Failed");
      setSummary(j.result);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSummarizing(false);
    }
  }

  async function share() {
    const url = `${window.location.origin}/post/${post.id}`;
    if (navigator.share) {
      try {
        await navigator.share({ url, title: "Post on SociAI" });
        return;
      } catch {
        /* fall through */
      }
    }
    await navigator.clipboard.writeText(url);
    toast.success("Link copied");
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="rounded-2xl border border-border bg-card p-4 sm:p-5 hover:border-border/80 transition"
    >
      <header className="flex items-start gap-3">
        <Link href={`/profile/${post.author.username}`}>
          <Avatar src={post.author.avatar_url} name={post.author.username} size={42} />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Link
              href={`/profile/${post.author.username}`}
              className="font-semibold hover:underline truncate"
            >
              @{post.author.username}
            </Link>
            <span className="text-muted-foreground text-xs">·</span>
            <Link
              href={`/post/${post.id}`}
              className="text-xs text-muted-foreground hover:underline"
            >
              {timeAgo(post.created_at)}
            </Link>
          </div>
          {post.author.bio && (
            <div className="text-xs text-muted-foreground truncate">
              {post.author.bio}
            </div>
          )}
        </div>

        <Dropdown
          trigger={
            <span className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted">
              <MoreHorizontal className="size-4" />
            </span>
          }
        >
          {(close) => (
            <>
              {isOwner ? (
                <>
                  <DropdownItem
                    onClick={() => {
                      setEditing(true);
                      close();
                    }}
                  >
                    <Edit3 className="size-4" /> Edit
                  </DropdownItem>
                  <DropdownItem
                    destructive
                    onClick={() => {
                      deletePost();
                      close();
                    }}
                  >
                    <Trash2 className="size-4" /> Delete
                  </DropdownItem>
                </>
              ) : (
                <DropdownItem
                  onClick={() => {
                    reportPost();
                    close();
                  }}
                >
                  <Flag className="size-4" /> Report
                </DropdownItem>
              )}
              <DropdownItem
                onClick={() => {
                  summarize();
                  close();
                }}
              >
                <Sparkles className="size-4" /> Summarize with AI
              </DropdownItem>
            </>
          )}
        </Dropdown>
      </header>

      <Link href={`/post/${post.id}`} className="block">
        <p className="mt-3 whitespace-pre-wrap leading-relaxed text-[15px]">
          {post.content}
        </p>
        {post.image_url && (
          <div className="mt-3 overflow-hidden rounded-xl border border-border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.image_url}
              alt=""
              className="w-full max-h-[520px] object-cover"
              loading="lazy"
            />
          </div>
        )}
      </Link>

      {summary && (
        <div className="mt-3 rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-primary mb-1">
            <Sparkles className="size-3.5" /> AI Summary
          </div>
          {summary}
        </div>
      )}
      {summarizing && (
        <div className="mt-3 rounded-xl border border-border bg-muted/40 p-3 text-sm text-muted-foreground animate-pulse-soft">
          Summarizing…
        </div>
      )}

      <footer className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-1">
          <button
            onClick={() =>
              like.mutate({
                postId: post.id,
                currentlyLiked: !!post.liked_by_me,
                authorId: post.user_id
              })
            }
            className={cn(
              "group flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm transition",
              post.liked_by_me
                ? "text-rose-500"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Heart
              className={cn(
                "size-4 transition-transform group-active:scale-125",
                post.liked_by_me && "fill-rose-500"
              )}
            />
            {post.likes_count}
          </button>

          <Link
            href={`/post/${post.id}`}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <MessageCircle className="size-4" />
            {post.comments_count}
          </Link>

          <button
            onClick={share}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Share2 className="size-4" />
          </button>
        </div>

        <button
          onClick={() =>
            bookmark.mutate({
              postId: post.id,
              currentlyBookmarked: !!post.bookmarked_by_me
            })
          }
          className={cn(
            "rounded-lg p-1.5 transition",
            post.bookmarked_by_me
              ? "text-primary"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
        >
          <Bookmark
            className={cn("size-4", post.bookmarked_by_me && "fill-primary")}
          />
        </button>
      </footer>

      <EditPostModal post={post} open={editing} onClose={() => setEditing(false)} />
    </motion.article>
  );
}
