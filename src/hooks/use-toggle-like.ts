"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { createClient } from "@/lib/supabase/client";

export function useToggleLike(meId: string | null) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      postId,
      currentlyLiked,
      authorId
    }: {
      postId: string;
      currentlyLiked: boolean;
      authorId: string;
    }) => {
      if (!meId) throw new Error("Not signed in");
      const supabase = createClient();
      if (currentlyLiked) {
        const { error } = await supabase
          .from("likes")
          .delete()
          .eq("post_id", postId)
          .eq("user_id", meId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("likes")
          .insert({ post_id: postId, user_id: meId });
        if (error) throw error;
        if (authorId !== meId) {
          await supabase.from("notifications").insert({
            user_id: authorId,
            type: "like",
            sender_id: meId,
            post_id: postId
          });
        }
      }
    },
    onMutate: async ({ postId, currentlyLiked }) => {
      await qc.cancelQueries({ queryKey: ["feed"] });
      qc.setQueriesData<any>({ queryKey: ["feed"] }, (old: any) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((page: any) => ({
            ...page,
            posts: page.posts.map((p: any) =>
              p.id === postId
                ? {
                    ...p,
                    liked_by_me: !currentlyLiked,
                    likes_count: p.likes_count + (currentlyLiked ? -1 : 1)
                  }
                : p
            )
          }))
        };
      });
    },
    onError: (err: any) => toast.error(err?.message ?? "Failed to like"),
    onSettled: () => qc.invalidateQueries({ queryKey: ["feed"] })
  });
}
