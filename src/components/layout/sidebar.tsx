"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Bookmark,
  Compass,
  Home,
  LogOut,
  PenSquare,
  Settings,
  Sparkles,
  Sun,
  Moon,
  User
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { useAppStore } from "@/store/use-app-store";
import { createClient } from "@/lib/supabase/client";
import type { UserRow } from "@/types/database";

interface Props {
  me: Pick<UserRow, "id" | "username" | "avatar_url"> | null;
}

const NAV = [
  { href: "/feed", label: "Home", icon: Home },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/bookmarks", label: "Bookmarks", icon: Bookmark }
];

export function Sidebar({ me }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useAppStore();

  async function signOut() {
    await createClient().auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="hidden md:flex md:w-[260px] lg:w-[280px] shrink-0 flex-col gap-2 border-r border-border bg-card/40 px-4 py-6 sticky top-0 h-screen">
      <Link href="/feed" className="flex items-center gap-2 px-2 mb-4">
        <div className="size-9 rounded-xl bg-gradient-brand grid place-items-center text-white shadow-lg">
          <Sparkles className="size-5" />
        </div>
        <span className="text-xl font-bold tracking-tight">SociAI</span>
      </Link>

      <nav className="space-y-1">
        {NAV.map((n) => {
          const active = pathname.startsWith(n.href);
          const Icon = n.icon;
          return (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition",
                active
                  ? "bg-muted text-foreground font-semibold"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className="size-5" />
              {n.label}
            </Link>
          );
        })}

        {me && (
          <Link
            href={`/profile/${me.username}`}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition",
              pathname.startsWith("/profile")
                ? "bg-muted text-foreground font-semibold"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <User className="size-5" />
            Profile
          </Link>
        )}

        <Link
          href="/settings"
          className={cn(
            "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition",
            pathname.startsWith("/settings")
              ? "bg-muted text-foreground font-semibold"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
        >
          <Settings className="size-5" />
          Settings
        </Link>
      </nav>

      <Link href="/compose" className="mt-3">
        <Button className="w-full" size="lg">
          <PenSquare className="size-4" />
          New post
        </Button>
      </Link>

      <div className="mt-auto pt-4 border-t border-border space-y-2">
        <button
          onClick={toggleTheme}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>

        {me && (
          <div className="flex items-center justify-between rounded-xl bg-muted/60 p-2">
            <Link href={`/profile/${me.username}`} className="flex items-center gap-2 min-w-0">
              <Avatar src={me.avatar_url} name={me.username} size={36} />
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">@{me.username}</div>
                <div className="text-xs text-muted-foreground">View profile</div>
              </div>
            </Link>
            <button
              onClick={signOut}
              title="Sign out"
              className="rounded-lg p-2 text-muted-foreground hover:bg-background"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
