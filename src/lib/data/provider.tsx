"use client";

import type { User } from "@supabase/supabase-js";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getSupabaseBrowserClient } from "../supabase/client";
import { isSupabaseConfigured } from "../supabase/config";
import type { ShowPlan } from "../types";
import { LocalRepo } from "./local-repo";
import type { Repo } from "./repo";
import { SupabaseRepo } from "./supabase-repo";

type DataState = {
  repo: Repo;
  plans: ShowPlan[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  user: User | null;
  authReady: boolean;
  signOut: () => Promise<void>;
};

const DataContext = createContext<DataState | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const repo = useMemo<Repo>(
    () => (isSupabaseConfigured ? new SupabaseRepo(getSupabaseBrowserClient()) : new LocalRepo()),
    [],
  );
  const [plans, setPlans] = useState<ShowPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      setPlans(await repo.listPlans());
    } catch (e) {
      setError((e as Error).message || "Couldn't load your shows");
    } finally {
      setLoading(false);
    }
  }, [repo]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- initial load from browser storage
      void refresh();
      return;
    }
    const sb = getSupabaseBrowserClient();
    sb.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setAuthReady(true);
    });
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, [refresh]);

  useEffect(() => {
    if (!isSupabaseConfigured || !authReady) return;
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- (re)load data when the signed-in user changes
      void refresh();
    } else {
      setPlans([]);
      setLoading(false);
    }
  }, [user, authReady, refresh]);

  // Keep devices in sync: refetch when the tab regains focus.
  useEffect(() => {
    if (isSupabaseConfigured && !user) return;
    const onVisible = () => document.visibilityState === "visible" && void refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [user, refresh]);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured) await getSupabaseBrowserClient().auth.signOut();
  }, []);

  const value = useMemo(
    () => ({ repo, plans, loading, error, refresh, user, authReady, signOut }),
    [repo, plans, loading, error, refresh, user, authReady, signOut],
  );
  return <DataContext value={value}>{children}</DataContext>;
}

export function useData(): DataState {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used inside DataProvider");
  return ctx;
}

/** Pages you can open signed out. */
export const PUBLIC_PATHS = ["/login", "/reset-password"];

/** Sends signed-out visitors to /login when accounts are on. */
export function AuthGate({ children }: { children: ReactNode }) {
  const { user, authReady } = useData();
  const pathname = usePathname();
  const router = useRouter();
  const open = !isSupabaseConfigured || PUBLIC_PATHS.includes(pathname);

  useEffect(() => {
    if (!open && authReady && !user) router.replace(`/login?from=${encodeURIComponent(pathname)}`);
  }, [open, authReady, user, router, pathname]);

  if (open) return <>{children}</>;
  if (!authReady || !user) return <Spinner />;
  return <>{children}</>;
}

export function Spinner() {
  return (
    <div className="flex items-center justify-center py-32">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
    </div>
  );
}
