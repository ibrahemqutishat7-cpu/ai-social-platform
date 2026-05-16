"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { createClient } from "@/lib/supabase/client";

export function useIsFollowing(meId: string | null, targetId: string) {
  return useQuery({
    queryKey: ["is-following", meId, targetId],
    enabled: !!meId && meId !== targetId,
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("follows")
        .select("id")
        .eq("follower_id", meId!)
        .eq("following_id", targetId)
        .maybeSingle();
      return !!data;
    }
  });
}

export function useToggleFollow(meId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      targetId,
      currentlyFollowing
    }: {
      targetId: string;
      currentlyFollowing: boolean;
    }) => {
      if (!meId) throw new Error("Sign in required");
      if (meId === targetId) throw new Error("Cannot follow yourself");
      const supabase = createClient();
      if (currentlyFollowing) {
        const { error } = await supabase
          .from("follows")
          .delete()
          .eq("follower_id", meId)
          .eq("following_id", targetId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("follows")
          .insert({ follower_id: meId, following_id: targetId });
        if (error) throw error;
        await supabase.from("notifications").insert({
          user_id: targetId,
          type: "follow",
          sender_id: meId
        });
      }
    },
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ["is-following"] });
      qc.invalidateQueries({ queryKey: ["profile-stats"] });
      toast.success(v.currentlyFollowing ? "Unfollowed" : "Followed");
    },
    onError: (err: any) => toast.error(err?.message ?? "Failed")
  });
}
