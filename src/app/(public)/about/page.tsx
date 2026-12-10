import React from "react";
import Link from "next/link";
import { getSiteSettings } from "@/lib/settings";
import {
  HeroWireframeBackdrop,
  IsometricCubeDoodle,
  OrbitalRingsDoodle,
  PolicyPlanesDoodle,
} from "@/components/layout/Doodles";

export const metadata = {
  title: "About FandC & Sairaj M. Nadaf",
  description:
    "Built by Sairaj M. Nadaf, solo founder of FandC (Founders & Coders). The real engineering timeline behind TERMINUS v0.1.0 to v0.6.0.",
};

const REAL_TIMELINE = [
  {
    date: "2026-10-14 · v0.1.0",
    title: "Core Runtime, Policy Gate & SQLite Store",
    detail:
      "Bootstrapped the strict TypeScript workspace, deterministic PermissionEngine, pre-edit file snapshots, SQLite audit log, and first 4/4 live coding benchmark pass.",
  },
  {
    date: "2026-10-28 · v0.1.2",
    title: "Anchored Context & Skills Framework",
    detail:
      "Added anchored context encapsulation, stale-write detection, and the SKILL.md playbook system with SHA-256 quarantine inspection.",
  },
  {
    date: "2026-11-09 · v0.3.x",
    title: "Workspace GUI, VS Code Extension & Anti-REA",
    detail:
      "Shipped the OLED dark monochrome webview UI, Terminal Frame brand identity, TerminusRuntimeBridge, MCP Client, isolated Extension Host, and Anti-REA release protection.",
  },
  {
    date: "2026-11-29 · v0.5.0",
    title: "10 Specialist Agents, 26-Rule SAST & Red/Blue DAST",
    detail:
      "Introduced SHA-256 EvidenceLedger, 10 role-scoped harnesses, 26 OWASP + Agentic ASI01–10 rules, loopback DAST, and 8-provider BYOK routing.",
  },
  {
    date: "2026-12-09 · v0.6.0",
    title: "Persistent Engagement Graph, Critic & Closed-Loop Re-Verification",
    detail:
      "Added multi-framework route auto-discovery, SQLite-persisted SecurityWorldState, Yen’s K-shortest attack chains, Proof-Tiered Critic, SARIF 2.1.0 export, and fail-closed Blue Team re-verification (198 tests passing).",
  },
];

export default function AboutPage() {
  const settings = getSiteSettings();

  return (
    <>
      <section className="page-hero">
        <HeroWireframeBackdrop />
        <div className="container" style={{ position: "relative", zIndex: 2 }}>
          <div className="section-eyebrow">FandC · Founders &amp; Coders</div>
          <h1>Built in the open, from logs—not hype.</h1>
          <p>
            FandC (Founders &amp; Coders) is an independent developer systems
            studio founded by <strong>{settings.founder.name}</strong>, maker of{" "}
            <strong>TERMINUS v0.6.0</strong>.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container" style={{ maxWidth: "860px" }}>
          <div className="section-eyebrow">Why FandC Exists</div>
          <h2 className="section-title" style={{ marginBottom: "22px" }}>
            The start, <em>with no ending.</em>
          </h2>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "18px",
              fontSize: "16px",
              lineHeight: 1.76,
              color: "var(--ink-secondary)",
            }}
          >
            <p style={{ margin: 0 }}>
              When you start building developer tools solo, it is easy to go
              silent overthinking how every rough commit or early experiment
              will look. FandC started with a simple decision: stop hiding
              behind polish-theater and ship real systems in the open—logs,
              dashboards, failing probes, and cryptographic fixes included.
            </p>
            <p style={{ margin: 0 }}>
              Wiring an LLM to <code>write_file</code> takes an afternoon.
              Making an autonomous coding agent safe and reliable in production
              is where everything breaks: agents hallucinate passing tests,
              introduce hardcoded secrets or SSRF sinks, and mark their own bugs
              “complete.”
            </p>
            <p style={{ margin: 0 }}>
              TERMINUS was built to fix that exact problem. One core rule drives
              the entire architecture:{" "}
              <strong style={{ color: "var(--ink-primary)" }}>
                workers cannot certify their own work
              </strong>
              . Every claim must link back to a tamper-evident SHA-256{" "}
              <code>EvidenceLedger</code>, and every security patch must survive
              an independent Red Team re-test.
            </p>
          </div>

          <div
            className="surface-card"
            style={{ marginTop: "32px", padding: "22px 24px" }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "12px",
              }}
            >
              <div>
                <div className="card-eyebrow">{settings.founder.role}</div>
                <h3 className="card-title" style={{ marginTop: "4px" }}>
                  {settings.founder.name}
                </h3>
              </div>
              <a
                href={settings.founder.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm btn-ghost"
              >
                GitHub ↗
              </a>
            </div>
            <p className="card-copy">{settings.founder.bio}</p>
          </div>

          <div className="doodle-grid-3" style={{ marginTop: "24px" }}>
            <div className="doodle-card">
              <IsometricCubeDoodle />
              <h3>Local-First Ownership</h3>
              <p>
                SQLite WAL state, BYOK credentials with <code>0600</code>{" "}
                permissions, and zero mandatory cloud telemetry.
              </p>
            </div>
            <div className="doodle-card">
              <OrbitalRingsDoodle />
              <h3>Adversarial Proofs</h3>
              <p>
                Every mutation is verified by independent test execution or
                loopback Red/Blue DAST v2 re-probing.
              </p>
            </div>
            <div className="doodle-card">
              <PolicyPlanesDoodle />
              <h3>Deterministic Policy</h3>
              <p>
                20 non-overridable hard-deny invariants keep destructive commands
                and secret exfiltration off the table.
              </p>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              gap: "12px",
              flexWrap: "wrap",
              marginTop: "28px",
            }}
          >
            <Link
              href="/blog/the-start-with-no-ending"
              className="btn btn-primary"
            >
              Read Inaugural Build Log
            </Link>
            <Link href="/products/terminus" className="btn btn-ghost">
              Download TERMINUS v0.6.0
            </Link>
          </div>
        </div>
      </section>

      <section className="section" style={{ borderBottom: "none" }}>
        <div className="container" style={{ maxWidth: "860px" }}>
          <div style={{ marginBottom: "28px" }}>
            <div className="section-eyebrow">Real Git History · 55 Commits</div>
            <h2 className="section-title">
              How TERMINUS evolved (<em>v0.1.0 → v0.6.0</em>)
            </h2>
          </div>

          <div className="timeline-list">
            {REAL_TIMELINE.map((item) => (
              <div key={item.date} className="timeline-item">
                <div className="timeline-date">{item.date}</div>
                <h3
                  style={{
                    margin: "0 0 6px",
                    fontSize: "17px",
                    fontWeight: 600,
                  }}
                >
                  {item.title}
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: "14.5px",
                    color: "var(--ink-secondary)",
                    lineHeight: 1.64,
                  }}
                >
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
