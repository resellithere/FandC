"use client";

import React, { useState } from "react";
import { CopyButton } from "@/components/layout/CopyButton";

export function WorkspacePreviewWindow() {
  const [tab, setTab] = useState<"activity" | "logs" | "plan">("activity");

  return (
    <div className="workspace-window" aria-label="TERMINUS Workspace Preview">
      <div className="win-chrome">
        <div className="win-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="win-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "activity"}
            className={`win-tab${tab === "activity" ? " is-active" : ""}`}
            onClick={() => setTab("activity")}
          >
            Activity
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "logs"}
            className={`win-tab${tab === "logs" ? " is-active" : ""}`}
            onClick={() => setTab("logs")}
          >
            Ledger
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "plan"}
            className={`win-tab${tab === "plan" ? " is-active" : ""}`}
            onClick={() => setTab("plan")}
          >
            Critic v2
          </button>
        </div>
      </div>

      <div className="win-body">
        <div className="win-sidebar">
          <div className="win-side-item is-on">Workspace</div>
          <div className="win-side-item">Agents (10)</div>
          <div className="win-side-item">Policies</div>
          <div className="win-side-item">SHA-256</div>
        </div>

        <div className="win-center">
          {tab === "activity" ? (
            <div className="win-pane">
              <div className="activity-row">
                <span className="activity-left">
                  <span className="dot dot-green" />
                  Plan proposed &amp; route surface mapped
                </span>
                <span className="activity-time">2m ago</span>
              </div>
              <div className="activity-row">
                <span className="activity-left">
                  <span className="dot dot-green" />
                  Read access approved (5 routes)
                </span>
                <span className="activity-time">2m ago</span>
              </div>
              <div className="activity-row">
                <span className="activity-left">
                  <span className="dot dot-amber" />
                  Red team DAST v2 sweep (56 probes)
                </span>
                <span className="activity-time">1m ago</span>
              </div>
              <div className="activity-row">
                <span className="activity-left">
                  <span className="dot dot-red" />
                  Unscoped write blocked by policy gate
                </span>
                <span className="activity-time">1m ago</span>
              </div>
              <div className="activity-row">
                <span className="activity-left">
                  <span className="dot dot-green" />
                  Blue team patch &amp; re-verify OK
                </span>
                <span className="activity-time">now</span>
              </div>
            </div>
          ) : null}

          {tab === "logs" ? (
            <div className="win-pane">
              <div className="mono" style={{ fontSize: "11px", color: "var(--term-stone)" }}>
                RED TEAM CAMP-MXFUWP97 · 9 EXPLOITED / 56 PROBED
              </div>
              <div className="mono" style={{ fontSize: "11px", color: "var(--term-rust)" }}>
                [EXPLOIT] A05_INJECTION GET /search (Reflected XSS)
              </div>
              <div className="mono" style={{ fontSize: "11px", color: "var(--term-rust)" }}>
                [EXPLOIT] A07_AUTH src/auth.ts:8 Weak Secret Fallback
              </div>
              <div className="mono" style={{ fontSize: "11px", color: "var(--term-leaf)" }}>
                [FIXED_VERIFIED] src/auth.ts → scrypt + timingSafeEqual
              </div>
              <div className="mono" style={{ fontSize: "11px", color: "var(--term-leaf)" }}>
                EvidenceLedger: 72 records · SHA-256 chain valid
              </div>
            </div>
          ) : null}

          {tab === "plan" ? (
            <div className="win-pane">
              <div className="mono" style={{ fontSize: "11px", color: "var(--term-brass)" }}>
                VERIFICATION STATE MACHINE
              </div>
              <div style={{ fontSize: "12px", color: "var(--ink-on-dark-muted)" }}>
                1. Map routes &amp; params via Surface Mapper
              </div>
              <div style={{ fontSize: "12px", color: "var(--ink-on-dark-muted)" }}>
                2. Filter noise with Proof-Tiered Critic
              </div>
              <div style={{ fontSize: "12px", color: "var(--ink-on-dark-muted)" }}>
                3. Apply fail-closed Blue Team hardening
              </div>
              <div style={{ fontSize: "12px", color: "var(--term-leaf)" }}>
                4. Re-run failing probes → FIXED_VERIFIED
              </div>
            </div>
          ) : null}

          <div className="win-cmd-bar">
            <span>$ terminus --blueteam --fix --sarif out.sarif</span>
            <CopyButton value="terminus --blueteam --fix --sarif out.sarif" />
          </div>
        </div>

        <div className="win-inspector">
          <h4>Policy Inspector</h4>
          <div className="policy-tier">
            <div className="policy-tier-label">
              <span className="dot dot-green" />
              READ
            </div>
            <div className="policy-tier-val" style={{ color: "var(--term-leaf)" }}>
              Allowed
            </div>
          </div>
          <div className="policy-tier">
            <div className="policy-tier-label">
              <span className="dot dot-amber" />
              WRITE
            </div>
            <div className="policy-tier-val" style={{ color: "var(--term-brass)" }}>
              Approval required
            </div>
          </div>
          <div className="policy-tier">
            <div className="policy-tier-label">
              <span className="dot dot-red" />
              EXEC
            </div>
            <div className="policy-tier-val" style={{ color: "var(--term-stone)" }}>
              20 Hard-Denies
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
