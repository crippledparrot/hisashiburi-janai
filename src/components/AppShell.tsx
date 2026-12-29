"use client";

import { CalendarDays, LayoutDashboard, LogOut, Plus, Tv } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AuthGate, PUBLIC_PATHS, useData } from "@/lib/data/provider";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/add", label: "Add Show", icon: Plus },
];

const navItem = "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { signOut, user } = useData();

  if (PUBLIC_PATHS.includes(pathname)) return <AuthGate>{children}</AuthGate>;

  return (
    <div className="min-h-screen bg-background font-body">
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="group flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/20 transition-colors group-hover:bg-primary/30">
              <Tv className="h-5 w-5 text-primary" />
            </div>
            <span className="font-heading text-xl font-bold tracking-tight">WatchFlow</span>
          </Link>
          <nav className="flex items-center gap-1">
            {NAV.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={`${navItem} ${pathname === href ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            ))}
            {isSupabaseConfigured && user && (
              <button
                type="button"
                onClick={() => void signOut()}
                className={`${navItem} ml-2 text-muted-foreground hover:bg-secondary hover:text-foreground`}
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <AuthGate>{children}</AuthGate>
      </main>
    </div>
  );
}
