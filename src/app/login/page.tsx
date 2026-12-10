import React, { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { FandCMonogram, HeroWireframeBackdrop } from "@/components/layout/Doodles";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign In",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const existing = await getAuthenticatedAdmin();
  if (existing) {
    const sp = await searchParams;
    const target =
      sp.next && sp.next.startsWith("/admin") && !sp.next.startsWith("//")
        ? sp.next
        : "/admin";
    redirect(target);
  }

  return (
    <div className="login-shell">
      <HeroWireframeBackdrop />

      <div
        style={{
          position: "fixed",
          top: "20px",
          left: "24px",
          right: "24px",
          zIndex: 10,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Link
          href="/"
          className="mono"
          style={{
            fontSize: "12.5px",
            color: "var(--ink-secondary)",
            padding: "8px 12px",
            borderRadius: "var(--radius-sm)",
            border: "1px solid var(--line-subtle)",
            background: "var(--bg-card)",
          }}
        >
          ← Back to FandC
        </Link>
        <ThemeToggle />
      </div>

      <div className="login-card">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "22px",
          }}
        >
          <div className="brand-lockup">
            <FandCMonogram large />
          </div>
          <span className="badge">Restricted</span>
        </div>

        <h1
          className="serif"
          style={{
            margin: "0 0 8px",
            fontSize: "1.95rem",
            fontWeight: 400,
            letterSpacing: "-0.02em",
            lineHeight: 1.12,
          }}
        >
          Sign in
        </h1>
        <p
          style={{
            margin: "0 0 24px",
            fontSize: "14px",
            color: "var(--ink-secondary)",
          }}
        >
          Enter your credentials to continue.
        </p>

        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
