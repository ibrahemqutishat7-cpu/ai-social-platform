"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { createClient } from "@/lib/supabase/client";

export function useToggleBookmark(meId: string | null) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      postId,
      currentlyBookmarked
    }: {
      postId: string;
      currentlyBookmarked: boolean;
    }) => {
      if (!meId) throw new Error("Not signed in");
      const supabase = createClient();
      if (currentlyBookmarked) {
        const { error } = await supabase
          .from("bookmarks")
          .delete()
          .eq("post_id", postId)
          .eq("user_id", meId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("bookmarks")
          .insert({ post_id: postId, user_id: meId });
        if (error) throw error;
      }
    },
    onMutate: async ({ postId, currentlyBookmarked }) => {
      await qc.cancelQueries({ queryKey: ["feed"] });
      qc.setQueriesData<any>({ queryKey: ["feed"] }, (old: any) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((page: any) => ({
            ...page,
            posts: page.posts.map((p: any) =>
              p.id === postId
                ? { ...p, bookmarked_by_me: !currentlyBookmarked }
                : p
            )
          }))
        };
      });
    },
    onSuccess: (_d, vars) =>
      toast.success(vars.currentlyBookmarked ? "Removed" : "Saved"),
    onError: (err: any) => toast.error(err?.message ?? "Failed"),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["feed"] });
      qc.invalidateQueries({ queryKey: ["bookmarks"] });
    }
  });
}
