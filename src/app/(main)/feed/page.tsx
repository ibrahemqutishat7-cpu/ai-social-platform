"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Composer } from "@/components/feed/composer";
import { FeedList } from "@/components/feed/feed-list";
import { cn } from "@/lib/utils/cn";
import type { FeedScope } from "@/hooks/use-feed";

export default function FeedPage() {
  const [scope, setScope] = useState<FeedScope>("for-you");

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-5">
      <header className="sticky top-0 md:top-2 z-10 -mx-4 px-4 py-3 bg-background/80 backdrop-blur-xl border-b md:border md:rounded-2xl border-border">
        <div className="flex items-center gap-1">
          {(["for-you", "following"] as FeedScope[]).map((s) => (
            <button
              key={s}
              onClick={() => setScope(s)}
              className={cn(
                "relative px-4 py-2 text-sm font-medium rounded-xl transition",
                scope === s ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {s === "for-you" ? "For you" : "Following"}
              {scope === s && (
                <motion.span
                  layoutId="feed-tab"
                  className="absolute inset-0 -z-10 rounded-xl bg-muted"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
            </button>
          ))}
        </div>
      </header>

      <Composer compact />
      <FeedList scope={scope} />
    </div>
  );
}
