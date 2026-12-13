"use client";

import React, { useEffect, useState } from "react";
import { BRAND_NAME, FallenMark } from "@/components/brand/FallenLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { api, errorMessage } from "@/lib/api";

/** Only go back to a page on this site (never an outside link). */
function safeNext(): string {
  const next = new URLSearchParams(window.location.search).get("next") ?? "/";
  return next.startsWith("/") &&
    !next.startsWith("//") &&
    !next.startsWith("/\\")
    ? next
    : "/";
}

type Mode = "signin" | "signup";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("signin");
  const [signupOpen, setSignupOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .authStatus()
      .then((s) => setSignupOpen(s.signup))
      .catch(() => {});
  }, []);

  const isSignup = mode === "signup";
  const ready = email.trim() && password && (!isSignup || name.trim());

  const switchMode = (next: Mode) => {
    setMode(next);
    setError("");
    setPassword("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError("");
    try {
      if (isSignup) await api.signup(name.trim(), email.trim(), password);
      else await api.login(email.trim(), password);
      window.location.assign(safeNext());
    } catch (err) {
      setError(errorMessage(err).replace(/^API error \d+: /, ""));
      if (!isSignup) setPassword("");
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
          <h1 className="text-2xl text-title-50">
            {isSignup
              ? `Create your ${BRAND_NAME} account`
              : `Sign in to ${BRAND_NAME}`}
          </h1>
          <p className="text-sm text-text-100">
            {isSignup
              ? "Your chats and memory are private to you."
              : "Welcome back. Enter your email and password."}
          </p>
        </div>

        <div className="space-y-4">
          {isSignup && (
            <Input
              label="Name"
              autoComplete="name"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
            />
          )}
          <Input
            type="email"
            label="Email"
            autoComplete="email"
            autoFocus={!isSignup}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={200}
          />
          <Input
            type="password"
            label="Password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            state={error ? "error" : "default"}
            hint={error || (isSignup ? "At least 8 characters." : undefined)}
            maxLength={200}
          />
        </div>

        <Button type="submit" className="mt-6 w-full" disabled={!ready || busy}>
          {busy
            ? isSignup
              ? "Creating account…"
              : "Signing in…"
            : isSignup
              ? "Create account"
              : "Sign in"}
        </Button>

        {(signupOpen || isSignup) && (
          <p className="mt-6 text-center text-sm text-text-100">
            {isSignup ? "Already have an account? " : "New here? "}
            <button
              type="button"
              className="cursor-pointer font-medium text-title-50 underline-offset-4 hover:underline"
              onClick={() => switchMode(isSignup ? "signin" : "signup")}
            >
              {isSignup ? "Sign in" : "Create an account"}
            </button>
          </p>
        )}
      </form>
    </main>
  );
}
