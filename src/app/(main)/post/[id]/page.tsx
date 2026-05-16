import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PostCard } from "@/components/post/post-card";
import { CommentThread } from "@/components/post/comment-thread";
import type { PostWithAuthor } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function PostDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const { data: post } = await supabase
    .from("posts")
    .select("*, author:users!posts_user_id_fkey(id,username,avatar_url,bio)")
    .eq("id", id)
    .maybeSingle();
  if (!post) notFound();

  const {
    data: { user }
  } = await supabase.auth.getUser();

  let liked = false,
    bookmarked = false;
  if (user) {
    const [{ data: l }, { data: b }] = await Promise.all([
      supabase.from("likes").select("id").eq("post_id", id).eq("user_id", user.id).maybeSingle(),
      supabase.from("bookmarks").select("id").eq("post_id", id).eq("user_id", user.id).maybeSingle()
    ]);
    liked = !!l;
    bookmarked = !!b;
  }

  const fullPost: PostWithAuthor = {
    ...(post as any),
    liked_by_me: liked,
    bookmarked_by_me: bookmarked
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-4">
      <Link href="/feed" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Back
      </Link>
      <PostCard post={fullPost} />
      <h2 className="text-lg font-semibold pt-2">Comments</h2>
      <CommentThread postId={id} postAuthorId={post.user_id} />
    </div>
  );
}
