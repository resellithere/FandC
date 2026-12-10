"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";

const ERROR_MESSAGES: Record<string, string> = {
  invalid: "Invalid credentials",
  ratelimit:
    "Too many failed sign-in attempts. Please wait 15 minutes before trying again.",
  csrf: "Session origin check failed. Reload the page and try again.",
  config: "Authentication subsystem misconfigured.",
};

export function LoginForm() {
  const searchParams = useSearchParams();
  const nextRaw = searchParams.get("next") || "/admin";
  const safeNext =
    nextRaw.startsWith("/admin") && !nextRaw.startsWith("//")
      ? nextRaw
      : "/admin";

  const initialQueryError = searchParams.get("error");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    initialQueryError ? ERROR_MESSAGES[initialQueryError] || "Invalid credentials" : null
  );
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, next: safeNext }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        redirectTo?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error || "Invalid credentials");
        setLoading(false);
        return;
      }

      window.location.assign(data.redirectTo || safeNext);
    } catch {
      setError("Network error while verifying credentials.");
      setLoading(false);
    }
  }

  return (
    <form
      method="post"
      action="/api/auth/login"
      onSubmit={handleSubmit}
      noValidate
    >
      <input type="hidden" name="next" value={safeNext} />

      {error ? (
        <div className="error-banner" role="alert">
          {error}
        </div>
      ) : null}

      <div className="form-group">
        <label htmlFor="founder-email" className="form-label">
          Email
        </label>
        <input
          id="founder-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@fandc.dev"
          className="input-field"
        />
      </div>

      <div className="form-group" style={{ marginBottom: "24px" }}>
        <label htmlFor="founder-password" className="form-label">
          Passphrase
        </label>
        <input
          id="founder-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••••••"
          className="input-field"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="btn btn-primary"
        style={{ width: "100%", minHeight: "46px" }}
      >
        {loading ? "Verifying session..." : "Sign in"}
      </button>
    </form>
  );
}
