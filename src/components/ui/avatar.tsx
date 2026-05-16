"use client";

import { cn } from "@/lib/utils/cn";

interface Props {
  src?: string | null;
  alt?: string;
  size?: number;
  className?: string;
  name?: string;
}

export function Avatar({ src, alt, size = 40, className, name }: Props) {
  const initial = (name || alt || "?").trim().charAt(0).toUpperCase();
  return (
    <div
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-brand text-white font-semibold ring-1 ring-border/60",
        className
      )}
      style={{ width: size, height: size, fontSize: Math.max(12, size / 2.6) }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt || "avatar"} className="h-full w-full object-cover" />
      ) : (
        <span>{initial}</span>
      )}
    </div>
  );
}
