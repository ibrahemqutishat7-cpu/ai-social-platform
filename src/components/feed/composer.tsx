"use client";

import { useRef, useState } from "react";
import { Image as ImageIcon, Loader2, Send, X } from "lucide-react";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { AIAssistant } from "@/components/ai/ai-assistant";
import { SmartSuggestions } from "@/components/ai/smart-suggestions";
import { useCurrentUser } from "@/hooks/use-current-user";
import { createClient } from "@/lib/supabase/client";

const MAX_LEN = 2000;

export function Composer({ compact, onPosted }: { compact?: boolean; onPosted?: () => void }) {
  const { user } = useCurrentUser();
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const router = useRouter();

  const banned =
    user?.ban_until && new Date(user.ban_until).getTime() > Date.now();

  function pickFile(f: File | null) {
    if (!f) return;
    if (f.size > 6 * 1024 * 1024) return toast.error("Max 6 MB");
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(f.type))
      return toast.error("PNG, JPG, WEBP or GIF only");
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
  }

  async function submit() {
    if (!user) return;
    if (banned) return toast.error("Your account is suspended");
    const content = text.trim();
    if (!content && !file) return toast.error("Write something or attach a photo");
    setSubmitting(true);

    try {
      // 1. Moderation gate
      if (content) {
        const mod = await fetch("/api/moderate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: content })
        }).then((r) => r.json());

        if (mod?.banned) {
          toast.error("Account suspended for 30 days due to severe toxicity.");
          setSubmitting(false);
          return;
        }
        if (mod?.blocked) {
          toast.error(`Post blocked: ${mod.reason || "toxic content"}`);
          setSubmitting(false);
          return;
        }
      }

      // 2. Upload image (if any) via secure server route
      let image_url: string | null = null;
      if (file) {
        const fd = new FormData();
        fd.append("file", file);
        const up = await fetch("/api/upload", { method: "POST", body: fd });
        const upj = await up.json();
        if (!up.ok) throw new Error(upj.error || "Upload failed");
        image_url = upj.url;
      }

      // 3. Insert post
      const supabase = createClient();
      const { error } = await supabase.from("posts").insert({
        user_id: user.id,
        content,
        image_url
      });
      if (error) throw error;

      toast.success("Posted!");
      setText("");
      setFile(null);
      setPreviewUrl(null);
      qc.invalidateQueries({ queryKey: ["feed"] });
      onPosted?.();
      if (!compact) router.push("/feed");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!user) return null;

  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex gap-3">
        <Avatar src={user.avatar_url} name={user.username} size={42} />
        <div className="flex-1 min-w-0">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, MAX_LEN))}
            placeholder={compact ? "Share something..." : "What's on your mind?"}
            rows={compact ? 2 : 4}
            className="border-0 px-0 focus:ring-0"
          />

          {previewUrl && (
            <div className="relative mt-2 inline-block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="preview"
                className="max-h-72 rounded-xl border border-border"
              />
              <button
                onClick={() => {
                  setFile(null);
                  setPreviewUrl(null);
                }}
                className="absolute top-2 right-2 rounded-full bg-black/60 text-white p-1.5 hover:bg-black/80"
                aria-label="Remove image"
              >
                <X className="size-3.5" />
              </button>
            </div>
          )}

          {!compact && text.length > 12 && (
            <div className="mt-2">
              <SmartSuggestions
                text={text}
                onPick={(s) => setText((t) => (t + " " + s).slice(0, MAX_LEN))}
              />
            </div>
          )}

          <div className="mt-3 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                hidden
                onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                title="Add photo"
              >
                <ImageIcon className="size-4" />
              </button>
              <AIAssistant text={text} onApply={(t) => setText(t)} />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">
                {text.length}/{MAX_LEN}
              </span>
              <Button onClick={submit} disabled={submitting || (!text.trim() && !file)}>
                {submitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
                Post
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
