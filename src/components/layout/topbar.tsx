"use client";

import Link from "next/link";
import { Search, Sparkles } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import type { UserRow } from "@/types/database";

interface Props {
  me: Pick<UserRow, "id" | "username" | "avatar_url"> | null;
}

export function Topbar({ me }: Props) {
  return (
    <header className="md:hidden sticky top-0 z-20 flex items-center justify-between border-b border-border bg-card/80 px-4 py-3 backdrop-blur-xl">
      <Link href="/feed" className="flex items-center gap-2">
        <div className="size-8 rounded-lg bg-gradient-brand grid place-items-center text-white">
          <Sparkles className="size-4" />
        </div>
        <span className="font-bold">SociAI</span>
      </Link>
      <div className="flex items-center gap-2">
        <Link href="/explore" className="rounded-lg p-2 hover:bg-muted">
          <Search className="size-5" />
        </Link>
        {me && (
          <Link href={`/profile/${me.username}`}>
            <Avatar src={me.avatar_url} name={me.username} size={32} />
          </Link>
        )}
      </div>
    </header>
  );
}
