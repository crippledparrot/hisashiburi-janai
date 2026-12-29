"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useData } from "@/lib/data/provider";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { Shell } from "./LoginForm";
import { Button, Input, Label } from "./ui";

/** Landing page for the password-reset email (the callback signs you in first). */
export function ResetPassword() {
  const router = useRouter();
  const { user, authReady } = useData();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await getSupabaseBrowserClient().auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(error.message);
    router.replace("/");
  }

  return (
    <Shell>
      <h1 className="text-center font-heading text-2xl font-bold">Set a new password</h1>
      {authReady && !user ? (
        <p className="mt-3 text-center text-sm text-muted-foreground">
          This reset link has expired.{" "}
          <Link href="/login" className="text-primary hover:underline">
            Request a new one
          </Link>
          .
        </p>
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="password" className="mb-2 block">
              New password
            </Label>
            <Input id="password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className="h-10" />
          </div>
          <Button type="submit" disabled={busy || !user} className="h-10 w-full">
            {busy ? "Saving..." : "Save password"}
          </Button>
          {error && <p className="text-center text-sm text-red-400">{error}</p>}
        </form>
      )}
    </Shell>
  );
}
