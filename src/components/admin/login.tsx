"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Field, Input, Wordmark } from "../ui";

/** Shown instead of Admin on a deployment that sets ADMIN_PASSWORD. */
export function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "login", password }) });
    setBusy(false);
    if (res.ok) router.refresh();
    else setError((await res.json().catch(() => ({}))).error ?? "Could not sign in.");
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-wash px-6">
      <form onSubmit={submit} className="w-full max-w-sm rounded-[var(--radius-card)] border border-line bg-white p-8">
        <div className="text-lg">
          <Wordmark />
        </div>
        <h1 className="mt-6 text-xl font-semibold tracking-tight">Admin</h1>
        <div className="mt-5">
          <Field label="Password" hint={error ?? undefined}>
            <Input type="password" autoFocus autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
        </div>
        <Button type="submit" className="mt-6 w-full" disabled={busy || !password}>
          Open Admin
        </Button>
      </form>
    </main>
  );
}
