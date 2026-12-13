"use client";

import React, { useState } from "react";
import { BRAND_NAME, FallenMark } from "@/components/brand/FallenLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { api, errorMessage } from "@/lib/api";

/** Only go back to a page on this site (never an outside link). */
function safeNext(): string {
  const next = new URLSearchParams(window.location.search).get("next") ?? "/";
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
}

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setError("");
    try {
      await api.login(password);
      window.location.assign(safeNext());
    } catch (err) {
      setError(errorMessage(err).replace(/^API error \d+: /, ""));
      setPassword("");
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background-soft-100 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-2xl border border-base-100 bg-background-50 p-8 shadow-[0px_20px_32px_0px_rgba(17,24,39,0.04)]"
      >
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <FallenMark size={40} />
          <h1 className="text-2xl text-title-50">Sign in to {BRAND_NAME}</h1>
          <p className="text-sm text-text-100">Enter your password to continue.</p>
        </div>

        <Input
          type="password"
          label="Password"
          autoComplete="current-password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          state={error ? "error" : "default"}
          hint={error || undefined}
          maxLength={500}
        />

        <Button type="submit" className="mt-6 w-full" disabled={!password || busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </main>
  );
}
