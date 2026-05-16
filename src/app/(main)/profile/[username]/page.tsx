import { notFound } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Avatar } from "@/components/ui/avatar";
import { FollowButton } from "@/components/profile/follow-button";
import { ProfilePosts } from "@/components/profile/profile-posts";
import { formatDate } from "@/lib/utils/time";

export const dynamic = "force-dynamic";

export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const supabase = await createSupabaseServerClient();

  const { data: profile } = await supabase
    .from("users")
    .select("*")
    .eq("username", username)
    .maybeSingle();
  if (!profile) notFound();

  const [{ count: followersCount }, { count: followingCount }, { count: postsCount }] = await Promise.all([
    supabase.from("follows").select("*", { count: "exact", head: true }).eq("following_id", profile.id),
    supabase.from("follows").select("*", { count: "exact", head: true }).eq("follower_id", profile.id),
    supabase.from("posts").select("*", { count: "exact", head: true }).eq("user_id", profile.id)
  ]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-5">
      <header className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="h-32 bg-gradient-brand" />
        <div className="px-5 pb-5 -mt-10">
          <div className="flex items-end justify-between gap-4">
            <Avatar
              src={profile.avatar_url}
              name={profile.username}
              size={92}
              className="ring-4 ring-card"
            />
            <FollowButton targetId={profile.id} />
          </div>
          <h1 className="mt-3 text-2xl font-bold">@{profile.username}</h1>
          {profile.bio && <p className="mt-1 text-sm text-muted-foreground">{profile.bio}</p>}
          <div className="mt-3 flex items-center gap-4 text-sm">
            <span><strong>{postsCount ?? 0}</strong> <span className="text-muted-foreground">posts</span></span>
            <span><strong>{followersCount ?? 0}</strong> <span className="text-muted-foreground">followers</span></span>
            <span><strong>{followingCount ?? 0}</strong> <span className="text-muted-foreground">following</span></span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarDays className="size-3.5" /> Joined {formatDate(profile.created_at)}
          </div>
        </div>
      </header>

      <h2 className="text-lg font-semibold">Posts</h2>
      <ProfilePosts userId={profile.id} />
    </div>
  );
}
