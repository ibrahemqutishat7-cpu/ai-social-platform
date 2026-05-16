"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Bookmark, Compass, Home, PenSquare } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const NAV = [
  { href: "/feed", icon: Home, label: "Home" },
  { href: "/explore", icon: Compass, label: "Explore" },
  { href: "/compose", icon: PenSquare, label: "Post", center: true },
  { href: "/notifications", icon: Bell, label: "Alerts" },
  { href: "/bookmarks", icon: Bookmark, label: "Saved" }
];

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-border bg-card/90 backdrop-blur-xl">
      <ul className="grid grid-cols-5">
        {NAV.map((n) => {
          const active = pathname.startsWith(n.href);
          const Icon = n.icon;
          return (
            <li key={n.href}>
              <Link
                href={n.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 py-2.5 text-xs",
                  active ? "text-foreground" : "text-muted-foreground"
                )}
              >
                <span
                  className={cn(
                    "grid place-items-center rounded-xl transition",
                    n.center
                      ? "size-10 bg-gradient-brand text-white shadow-md"
                      : "size-8"
                  )}
                >
                  <Icon className={cn(n.center ? "size-5" : "size-5")} />
                </span>
                {!n.center && <span>{n.label}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
