"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";

interface Props {
  text: string;
  onPick: (suggestion: string) => void;
}

export function SmartSuggestions({ text, onPick }: Props) {
  const debounced = useDebounce(text, 700);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const v = debounced.trim();
    if (v.length < 12) {
      setSuggestions([]);
      return;
    }
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const r = await fetch("/api/ai/suggest", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: v })
        });
        const j = await r.json();
        if (alive && Array.isArray(j.suggestions)) {
          setSuggestions(j.suggestions.slice(0, 3));
        }
      } catch {
        /* silent */
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [debounced]);

  if (!loading && suggestions.length === 0) return null;

  return (
    <div className="rounded-xl border border-dashed border-border bg-muted/30 p-3 text-sm">
      <div className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        <Sparkles className="size-3" /> Smart suggestions
      </div>
      {loading ? (
        <div className="text-xs text-muted-foreground animate-pulse">Thinking…</div>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {suggestions.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onPick(s)}
              className="rounded-full border border-border bg-background px-3 py-1 text-xs hover:bg-muted transition"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
