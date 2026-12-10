import React from "react";
import Link from "next/link";
import { FandCMonogram } from "@/components/layout/Doodles";

export default function NotFound() {
  return (
    <div className="login-shell">
      <div className="login-card" style={{ textAlign: "center" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "10px",
            marginBottom: "18px",
          }}
        >
          <FandCMonogram large />
        </div>
        <div className="mono" style={{ fontSize: "12px", color: "var(--accent-copper)", marginBottom: "8px" }}>
          404 · ROUTE NOT MAPPED
        </div>
        <h1 className="serif" style={{ margin: "0 0 12px", fontSize: "2rem", fontWeight: 400 }}>
          Page not found.
        </h1>
        <p style={{ margin: "0 0 24px", fontSize: "14px", color: "var(--ink-secondary)" }}>
          The requested FandC page or artifact does not exist.
        </p>
        <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
          <Link href="/" className="btn btn-sm btn-primary">
            Return Home
          </Link>
          <Link href="/docs" className="btn btn-sm btn-ghost">
            Browse Docs
          </Link>
        </div>
      </div>
    </div>
  );
}
