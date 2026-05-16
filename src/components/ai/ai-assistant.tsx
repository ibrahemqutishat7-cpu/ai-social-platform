"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Briefcase,
  CheckCheck,
  Hash,
  Smile,
  Sparkles,
  Wand2,
  X
} from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils/cn";

type Action =
  | "improve"
  | "professional"
  | "casual"
  | "grammar"
  | "caption"
  | "bio";

const ACTIONS: { id: Action; label: string; icon: any; endpoint: string; field: "improve" | "professional" | "casual" | "grammar" | "caption" | "bio" }[] = [
  { id: "improve", label: "Improve", icon: Wand2, endpoint: "/api/ai/rewrite", field: "improve" },
  { id: "professional", label: "Professional", icon: Briefcase, endpoint: "/api/ai/rewrite", field: "professional" },
  { id: "casual", label: "Casual", icon: Smile, endpoint: "/api/ai/rewrite", field: "casual" },
  { id: "grammar", label: "Fix grammar", icon: CheckCheck, endpoint: "/api/ai/grammar", field: "grammar" },
  { id: "caption", label: "Caption", icon: Hash, endpoint: "/api/ai/caption", field: "caption" },
  { id: "bio", label: "Bio", icon: Sparkles, endpoint: "/api/ai/bio", field: "bio" }
];

interface Props {
  text: string;
  onApply: (newText: string) => void;
  variant?: "post" | "bio";
}

export function AIAssistant({ text, onApply, variant = "post" }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<Action | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [previewAction, setPreviewAction] = useState<Action | null>(null);

  const visibleActions =
    variant === "bio"
      ? ACTIONS.filter((a) => ["bio", "improve", "grammar"].includes(a.id))
      : ACTIONS.filter((a) => a.id !== "bio");

  async function run(action: Action, endpoint: string, field: string) {
    if (!text.trim() && action !== "bio") {
      toast.error("Write something first");
      return;
    }
    try {
      setBusy(action);
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          mode: action === "professional" || action === "casual" || action === "improve" ? action : undefined,
          keywords: action === "bio" ? text : undefined
        })
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "AI failed");
      setPreview(j.result);
      setPreviewAction(action);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  }

  function apply() {
    if (preview) {
      onApply(preview);
      toast.success("Applied");
      setPreview(null);
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition",
          open
            ? "bg-gradient-brand text-white shadow"
            : "bg-muted text-foreground hover:bg-border"
        )}
      >
        <Sparkles className="size-3.5" />
        AI Assistant
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.18 }}
            className="absolute right-0 z-20 mt-2 w-[320px] rounded-2xl border border-border bg-card p-3 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-semibold text-muted-foreground">
                Powered by Groq
              </div>
              <button
                onClick={() => setOpen(false)}
                className="rounded-md p-1 hover:bg-muted"
              >
                <X className="size-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {visibleActions.map((a) => {
                const Icon = a.icon;
                return (
                  <button
                    key={a.id}
                    type="button"
                    disabled={busy !== null}
                    onClick={() => run(a.id, a.endpoint, a.field)}
                    className={cn(
                      "flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs hover:bg-muted transition",
                      busy === a.id && "opacity-60"
                    )}
                  >
                    <Icon className="size-3.5" />
                    {busy === a.id ? "…" : a.label}
                  </button>
                );
              })}
            </div>

            {preview && (
              <div className="mt-3 rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm">
                <div className="text-[11px] uppercase tracking-wide font-semibold text-primary mb-1">
                  {previewAction} suggestion
                </div>
                <p className="whitespace-pre-wrap">{preview}</p>
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={apply}
                    className="rounded-lg bg-gradient-brand text-white px-3 py-1.5 text-xs font-medium"
                  >
                    Apply
                  </button>
                  <button
                    onClick={() => setPreview(null)}
                    className="rounded-lg px-3 py-1.5 text-xs hover:bg-muted"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
