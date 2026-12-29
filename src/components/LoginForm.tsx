"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useData } from "@/lib/data/provider";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Button, Input, Label } from "./ui";

type Mode = "signin" | "signup" | "forgot";

const COPY: Record<Mode, { title: string; subtitle: string; submit: string }> = {
  signin: { title: "Welcome to WatchFlow", subtitle: "Sign in to continue", submit: "Sign in" },
  signup: { title: "Create your account", subtitle: "Start planning your binge-watching", submit: "Create account" },
  forgot: { title: "Reset your password", subtitle: "We'll email you a link to set a new one", submit: "Send reset link" },
};

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { user } = useData();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(
    params.get("error") ? { tone: "error", text: "That sign-in link is invalid or expired. Try again." } : null,
  );
  const from = params.get("from");
  const next = from?.startsWith("/") ? from : "/";

  useEffect(() => {
    if (user) router.replace(next);
  }, [user, router, next]);

  if (!isSupabaseConfigured) {
    return (
      <Shell>
        <h1 className="text-center font-heading text-2xl font-bold">Welcome to WatchFlow</h1>
        <p className="mt-3 text-center text-sm text-muted-foreground">
          Supabase isn&apos;t configured, so WatchFlow is running in demo mode and saving to this browser. Add your Supabase keys to{" "}
          <code className="text-foreground">.env.local</code> to turn on accounts.
        </p>
        <Link href="/" className="mt-6 block">
          <Button className="w-full">Continue in demo mode</Button>
        </Link>
      </Shell>
    );
  }

  const sb = getSupabaseBrowserClient();
  const callback = (path: string) => `${window.location.origin}/auth/callback?next=${encodeURIComponent(path)}`;

  async function google() {
    setBusy(true);
    setMessage(null);
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback(next) } });
    if (error) {
      setBusy(false);
      setMessage({ tone: "error", text: error.message });
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    if (mode === "forgot") {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: callback("/reset-password") });
      setBusy(false);
      setMessage(error ? { tone: "error", text: error.message } : { tone: "ok", text: `If ${email} has an account, a reset link is on its way.` });
      return;
    }
    const { data, error } =
      mode === "signin"
        ? await sb.auth.signInWithPassword({ email, password })
        : await sb.auth.signUp({ email, password, options: { emailRedirectTo: callback("/") } });
    setBusy(false);
    if (error) return setMessage({ tone: "error", text: error.message });
    if (mode === "signup" && !data.session) setMessage({ tone: "ok", text: "Check your inbox to confirm your email, then sign in." });
  }

  const switchTo = (m: Mode) => {
    setMode(m);
    setMessage(null);
  };

  return (
    <Shell>
      <h1 className="text-center font-heading text-2xl font-bold">{COPY[mode].title}</h1>
      <p className="mb-6 mt-1 text-center text-sm text-muted-foreground">{COPY[mode].subtitle}</p>

      {mode !== "forgot" && (
        <>
          <Button type="button" variant="outline" onClick={() => void google()} disabled={busy} className="h-10 w-full">
            <GoogleIcon />
            Continue with Google
          </Button>
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border" /> or <div className="h-px flex-1 bg-border" />
          </div>
        </>
      )}

      <form onSubmit={submit} className="space-y-4">
        <div>
          <Label htmlFor="email" className="mb-2 block">
            Email
          </Label>
          <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className="h-10" />
        </div>
        {mode !== "forgot" && (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              {mode === "signin" && (
                <button type="button" onClick={() => switchTo("forgot")} className="text-xs text-muted-foreground hover:text-primary">
                  Forgot password?
                </button>
              )}
            </div>
            <Input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              className="h-10"
            />
          </div>
        )}
        <Button type="submit" disabled={busy} className="h-10 w-full">
          {busy ? "Please wait..." : COPY[mode].submit}
        </Button>
      </form>

      {message && <p className={`mt-4 text-center text-sm ${message.tone === "error" ? "text-red-400" : "text-emerald-400"}`}>{message.text}</p>}

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {mode === "signin" ? (
          <>
            New here?{" "}
            <button type="button" onClick={() => switchTo("signup")} className="font-medium text-primary hover:underline">
              Create an account
            </button>
          </>
        ) : (
          <>
            {mode === "signup" ? "Already have an account? " : "Remembered it? "}
            <button type="button" onClick={() => switchTo("signin")} className="font-medium text-primary hover:underline">
              Sign in
            </button>
          </>
        )}
      </p>
    </Shell>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <Image src="/logo.svg" alt="WatchFlow" width={72} height={72} className="mx-auto mb-6 rounded-2xl" priority />
        <div className="rounded-xl border border-border/60 bg-card p-6 shadow-2xl">{children}</div>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12S6.6 21.7 12 21.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12z" />
    </svg>
  );
}
