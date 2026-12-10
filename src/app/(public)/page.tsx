import React from "react";
import Link from "next/link";
import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { posts, productReleases, products } from "@/db/schema";
import { getSiteSettings } from "@/lib/settings";
import {
  DarkBandArcs,
  HeroWireframeBackdrop,
  IsometricCubeDoodle,
  OrbitalRingsDoodle,
  PolicyPlanesDoodle,
} from "@/components/layout/Doodles";
import { CopyButton } from "@/components/layout/CopyButton";
import { WorkspacePreviewWindow } from "@/components/public/WorkspacePreviewWindow";

export default function HomePage() {
  const settings = getSiteSettings();
  const db = getDb();

  const allProducts = db
    .select()
    .from(products)
    .orderBy(desc(products.featured), asc(products.sortOrder))
    .all();

  const flagship =
    allProducts.find((p) => p.slug === "terminus") ?? allProducts[0];

  const flagshipReleases = flagship
    ? db
        .select()
        .from(productReleases)
        .where(eq(productReleases.productId, flagship.id))
        .orderBy(desc(productReleases.publishedAt))
        .all()
    : [];

  const latestPosts = db
    .select()
    .from(posts)
    .where(eq(posts.status, "published"))
    .orderBy(desc(posts.pinned), desc(posts.publishedAt))
    .limit(3)
    .all();

  const vsixRelease = flagshipReleases.find((r) => r.artifactType === "vsix");
  const tgzRelease = flagshipReleases.find((r) => r.artifactType === "tgz");

  return (
    <>
      {/* Studio Hero */}
      <section className="hero">
        <HeroWireframeBackdrop />

        <div className="container">
          <div className="hero-split">
            <div>
              <div className="eyebrow-rule">{settings.hero.eyebrow}</div>
              <h1 className="hero-title">
                {settings.hero.headline}
                <br />
                <em>{settings.hero.headlineItalic}</em>
              </h1>
              <p className="hero-sub">{settings.hero.subheadline}</p>

              <div className="hero-cta-row">
                <Link
                  href={flagship ? `/products/${flagship.slug}` : "/products"}
                  className="btn btn-primary"
                >
                  Explore {flagship?.name ?? "Products"} v
                  {flagship?.latestVersion ?? "0.6.0"}
                </Link>
                <Link href="/docs" className="btn btn-ghost">
                  Read Technical Docs →
                </Link>
              </div>

              <div className="hero-note">
                <span>
                  Local-first architecture · BYOK · SHA-256 verifiable artifacts
                </span>
              </div>
            </div>

            <WorkspacePreviewWindow />
          </div>

          <div className="hero-bottom-rule">
            <span>
              Founded by <strong>{settings.founder.name}</strong> · Built in the
              open from engineering logs
            </span>
            <span className="mono" style={{ fontSize: "12px" }}>
              {allProducts.length} Studio Products · {flagshipReleases.length}{" "}
              Verified Artifacts · {latestPosts.length} Build Logs
            </span>
          </div>
        </div>
      </section>

      {/* Studio Philosophy & Architectural Wireframe Doodles */}
      <section className="section">
        <div className="container">
          <div className="editorial-split">
            <h2 className="section-title">
              Not polish-theater.
              <br />
              <em>Verifiable software craft.</em>
            </h2>
            <p className="section-desc">
              Every FandC tool is engineered around three non-negotiable rules:
              explicit local boundaries, adversarial verification loops, and
              cryptographic proof over LLM self-reporting.
            </p>
          </div>

          <div className="doodle-grid-3">
            <article className="doodle-card">
              <div className="doodle-card-head">
                <IsometricCubeDoodle />
                <h3>A harness you define</h3>
              </div>
              <p>
                Shape 10 role-scoped specialist harnesses, pre-edit snapshots,
                and SHA-256 evidence contracts around the exact way you ship.
              </p>
            </article>

            <article className="doodle-card">
              <div className="doodle-card-head">
                <OrbitalRingsDoodle />
                <h3>Adversarial by design</h3>
              </div>
              <p>
                Workers never certify their own work. Independent Red Team DAST
                v2 probes, a Proof-Tiered Critic, and Blue Team re-tests verify
                every fix.
              </p>
            </article>

            <article className="doodle-card">
              <div className="doodle-card-head">
                <PolicyPlanesDoodle />
                <h3>Permission is a policy</h3>
              </div>
              <p>
                Separate read, write, and execute tiers across 20 hard-deny
                invariants. Local policy files can tighten rules—never silently
                loosen them.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Flagship Product Showcase: TERMINUS */}
      {flagship ? (
        <section className="section">
          <div className="container">
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "20px",
                marginBottom: "32px",
              }}
            >
              <div>
                <div className="section-eyebrow">
                  Flagship Product #1 · v{flagship.latestVersion}
                </div>
                <h2 className="section-title">
                  {flagship.name} — <em>{flagship.tagline}</em>
                </h2>
              </div>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <Link
                  href={`/products/${flagship.slug}`}
                  className="btn btn-sm btn-copper"
                >
                  Verified Downloads &amp; Checksums
                </Link>
                <Link
                  href={`/docs/${flagship.slug}/quickstart`}
                  className="btn btn-sm btn-ghost"
                >
                  User Guide &amp; CLI Reference →
                </Link>
              </div>
            </div>

            <div className="dual-grid">
              <div className="surface-card">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <span className="card-eyebrow">Terminal CLI &amp; TUI</span>
                  <span className="badge badge-live">
                    v{flagship.latestVersion}
                  </span>
                </div>
                <h3 className="card-title">
                  Install `{flagship.npmPackage || "terminus-agent"}`
                </h3>
                <p className="card-copy">
                  198 passing tests · 26 OWASP + ASI01–10 rules · 8 BYOK
                  providers · 12 MCP presets · SARIF 2.1.0 CI export.
                </p>
                <div className="cmd-box">
                  <code>
                    npm install -g {flagship.npmPackage || "terminus-agent"} &amp;&amp;
                    terminus --doctor
                  </code>
                  <CopyButton
                    value={`npm install -g ${flagship.npmPackage || "terminus-agent"} && terminus --doctor`}
                  />
                </div>
                {tgzRelease ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: "10px",
                      marginTop: "auto",
                    }}
                  >
                    <a
                      href={`/api/downloads/${tgzRelease.id}`}
                      className="copper-link"
                    >
                      Download {tgzRelease.artifactName} (
                      {(tgzRelease.sizeBytes / 1024).toFixed(0)} KB) ↓
                    </a>
                    <span
                      className="mono"
                      style={{ fontSize: "11px", color: "var(--ink-muted)" }}
                    >
                      SHA-256: {tgzRelease.sha256.slice(0, 14)}…
                    </span>
                  </div>
                ) : null}
              </div>

              <div className="surface-card">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <span className="card-eyebrow">
                    VS Code &amp; Antigravity IDE
                  </span>
                  <span className="badge badge-live">.vsix</span>
                </div>
                <div
                  style={{ display: "flex", alignItems: "center", gap: "14px" }}
                >
                  <img
                    src="/brand/terminus-icon.png"
                    alt="TERMINUS IDE Icon"
                    width={42}
                    height={42}
                    style={{
                      borderRadius: "8px",
                      border: "1px solid var(--line-subtle)",
                      background: "#fff",
                      padding: "4px",
                    }}
                  />
                  <div>
                    <h3 className="card-title">TERMINUS IDE Extension</h3>
                    <div
                      className="mono"
                      style={{ fontSize: "11.5px", color: "var(--ink-muted)" }}
                    >
                      Cmd+Shift+T · Full Workspace &amp; Security Console
                    </div>
                  </div>
                </div>
                <p className="card-copy">
                  Brings the Terminal Frame Activity Bar, live approval stream,
                  Skills Quarantine SHA-256 inspector, and Red/Blue v2 sweep
                  controls straight into your editor.
                </p>
                {vsixRelease ? (
                  <>
                    <div className="cmd-box">
                      <code>
                        code --install-extension {vsixRelease.artifactName}
                      </code>
                      <CopyButton
                        value={`code --install-extension ${vsixRelease.artifactName}`}
                      />
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: "10px",
                        marginTop: "auto",
                      }}
                    >
                      <a
                        href={`/api/downloads/${vsixRelease.id}`}
                        className="copper-link"
                      >
                        Download {vsixRelease.artifactName} (
                        {(vsixRelease.sizeBytes / 1024).toFixed(0)} KB) ↓
                      </a>
                      <span
                        className="mono"
                        style={{ fontSize: "11px", color: "var(--ink-muted)" }}
                      >
                        SHA-256: {vsixRelease.sha256.slice(0, 14)}…
                      </span>
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Deep Espresso Policy Architecture Band */}
      <section className="dark-band">
        <DarkBandArcs />
        <div className="container policy-flow-grid">
          <div className="policy-flow-left">
            <h2 className="section-title">
              The model proposes.
              <br />
              <em>Your policy decides.</em>
            </h2>
            <p>
              Every action passes through deterministic rules—from allowlists
              and 20 hard-deny invariants to human approval and SHA-256 ledger
              recording.
            </p>
          </div>

          <div className="flow-diagram">
            <div className="flow-nodes">
              <div className="flow-node">
                <div className="flow-circle">
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <rect x="5" y="4" width="14" height="16" rx="2" />
                    <path d="M9 9h6M9 13h6M9 17h4" />
                  </svg>
                </div>
                <span className="flow-label">INTENT</span>
              </div>
              <div className="flow-arrow" aria-hidden="true" />
              <div className="flow-node">
                <div className="flow-circle">
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6l7-3z" />
                    <path d="M9 12l2 2 4-4" />
                  </svg>
                </div>
                <span className="flow-label">POLICY GATE</span>
              </div>
              <div className="flow-arrow" aria-hidden="true" />
              <div className="flow-node">
                <div className="flow-circle">
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <circle cx="12" cy="8" r="3.5" />
                    <path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6" />
                  </svg>
                </div>
                <span className="flow-label">APPROVAL</span>
              </div>
              <div className="flow-arrow" aria-hidden="true" />
              <div className="flow-node">
                <div className="flow-circle">
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
                  </svg>
                </div>
                <span className="flow-label">SHA-256 PROOF</span>
              </div>
            </div>

            <div className="flow-caption">
              Risk-tiered access for read · write · execute · verified by
              SHA-256 EvidenceLedger
            </div>
          </div>
        </div>
      </section>

      {/* Latest Engineering Build Logs */}
      <section className="section" style={{ borderBottom: "none" }}>
        <div className="container">
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "16px",
              marginBottom: "32px",
            }}
          >
            <div>
              <div className="section-eyebrow">Engineering Journal</div>
              <h2 className="section-title">
                Latest <em>Build Logs &amp; Notes</em>
              </h2>
            </div>
            <Link href="/blog" className="copper-link">
              All build logs &amp; essays →
            </Link>
          </div>

          <div className="doodle-grid-3">
            {latestPosts.map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.slug}`}
                className="surface-card surface-card-link"
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "8px",
                  }}
                >
                  <span className="badge">{post.category}</span>
                  <span
                    className="mono"
                    style={{ fontSize: "11.5px", color: "var(--ink-muted)" }}
                  >
                    {post.readingTimeMin} min read
                  </span>
                </div>
                <h3
                  className="serif"
                  style={{
                    margin: 0,
                    fontSize: "1.35rem",
                    fontWeight: 400,
                    lineHeight: 1.22,
                  }}
                >
                  {post.title}
                </h3>
                <p className="card-copy">{post.excerpt}</p>
                <div
                  className="mono"
                  style={{
                    marginTop: "auto",
                    paddingTop: "8px",
                    fontSize: "11.5px",
                    color: "var(--accent-copper)",
                  }}
                >
                  Read entry →
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="closing-cta">
        <DarkBandArcs />
        <div className="container" style={{ position: "relative", zIndex: 2 }}>
          <h2 className="section-title">Make execution intentional.</h2>
          <p>
            Start with TERMINUS in your terminal. Add your editor. Keep every
            boundary yours.
          </p>
          <div
            className="hero-cta-row"
            style={{ justifyContent: "center", marginBottom: 0 }}
          >
            <Link href="/products/terminus" className="btn btn-copper">
              Download CLI &amp; Extension
            </Link>
            <Link href="/about" className="btn btn-dark-ghost">
              About FandC &amp; Timeline
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
