"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import type { PostWithAuthor } from "@/types/database";

export function EditPostModal({
  post,
  open,
  onClose
}: {
  post: PostWithAuthor;
  open: boolean;
  onClose: () => void;
}) {
  const [content, setContent] = useState(post.content);
  const [saving, setSaving] = useState(false);
  const qc = useQueryClient();

  async function save() {
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("posts")
        .update({ content: content.trim(), updated_at: new Date().toISOString() })
        .eq("id", post.id);
      if (error) throw error;
      toast.success("Post updated");
      qc.invalidateQueries({ queryKey: ["feed"] });
      qc.invalidateQueries({ queryKey: ["profile-posts"] });
      onClose();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit post"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={saving} disabled={!content.trim()}>
            Save
          </Button>
        </>
      }
    >
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={6}
        maxLength={2000}
      />
      <div className="mt-1 text-right text-xs text-muted-foreground">
        {content.length}/2000
      </div>
    </Modal>
  );
}
