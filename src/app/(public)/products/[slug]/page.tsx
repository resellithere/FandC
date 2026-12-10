import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { docPages, productReleases, products } from "@/db/schema";
import { renderSanitizedMarkdown } from "@/lib/markdown";
import { HeroWireframeBackdrop } from "@/components/layout/Doodles";
import { CopyButton } from "@/components/layout/CopyButton";
import { WorkspacePreviewWindow } from "@/components/public/WorkspacePreviewWindow";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = getDb();
  const product = db
    .select()
    .from(products)
    .where(eq(products.slug, slug))
    .get();
  if (!product) return { title: "Product Not Found" };
  return {
    title: `${product.name} v${product.latestVersion} — Downloads & Architecture`,
    description: product.summary,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = getDb();

  const product = db
    .select()
    .from(products)
    .where(eq(products.slug, slug))
    .get();
  if (!product) {
    notFound();
  }

  const releases = db
    .select()
    .from(productReleases)
    .where(eq(productReleases.productId, product.id))
    .orderBy(desc(productReleases.publishedAt))
    .all();

  const docs = db
    .select()
    .from(docPages)
    .where(eq(docPages.productId, product.id))
    .orderBy(asc(docPages.sortOrder))
    .all();

  const heroHtml = await renderSanitizedMarkdown(product.heroMarkdown);
  const releaseNotesHtml = await Promise.all(
    releases.map(async (r) => ({
      ...r,
      html: await renderSanitizedMarkdown(r.changelogMarkdown),
    }))
  );

  return (
    <>
      <section className="hero">
        <HeroWireframeBackdrop />
        <div className="container" style={{ position: "relative", zIndex: 2 }}>
          <div className={product.slug === "terminus" ? "hero-split" : ""}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
                <span className={`badge badge-${product.status}`}>
                  {product.status.replace("_", " ")}
                </span>
                <span className="mono" style={{ fontSize: "12px", color: "var(--accent-copper)" }}>
                  v{product.latestVersion}
                </span>
              </div>

              <h1 className="hero-title">
                {product.name}
                <br />
                <em>{product.tagline}</em>
              </h1>

              <p className="hero-sub" style={{ maxWidth: "560px" }}>
                {product.summary}
              </p>

              {product.npmPackage ? (
                <div className="cmd-box" style={{ maxWidth: "490px", marginBottom: "18px" }}>
                  <code>
                    npm install -g {product.npmPackage} &amp;&amp; terminus --doctor
                  </code>
                  <CopyButton
                    value={`npm install -g ${product.npmPackage} && terminus --doctor`}
                  />
                </div>
              ) : null}

              <div className="hero-cta-row">
                {releases.length > 0 ? (
                  <a href="#downloads" className="btn btn-copper">
                    Verified Downloads ({releases.length}) ↓
                  </a>
                ) : null}
                {docs[0] ? (
                  <Link
                    href={`/docs/${product.slug}/${docs[0].slug}`}
                    className="btn btn-ghost"
                  >
                    Read v{product.latestVersion} Docs →
                  </Link>
                ) : null}
                {product.repoUrl ? (
                  <a
                    href={product.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-ghost"
                  >
                    GitHub ↗
                  </a>
                ) : null}
              </div>
            </div>

            {product.slug === "terminus" ? <WorkspacePreviewWindow /> : null}
          </div>
        </div>
      </section>

      {/* Verified SHA-256 Release Artifacts */}
      <section id="downloads" className="section">
        <div className="container">
          <div style={{ marginBottom: "30px" }}>
            <div className="section-eyebrow">
              Cryptographically Verified Distribution
            </div>
            <h2 className="section-title">
              Download {product.name} <em>Release Artifacts</em>
            </h2>
            <p className="section-desc" style={{ marginTop: "8px", maxWidth: "680px" }}>
              Every binary download below is integrity-verified against its
              recorded SHA-256 digest on disk before streaming.
            </p>
          </div>

          {releaseNotesHtml.length > 0 ? (
            <div className="dual-grid">
              {releaseNotesHtml.map((rel) => (
                <article key={rel.id} className="surface-card">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "10px",
                    }}
                  >
                    <span className="card-eyebrow">
                      {rel.artifactType.toUpperCase()} · v{rel.version}
                    </span>
                    <span className={`badge badge-${rel.channel}`}>
                      {rel.channel} · {rel.downloadCount} downloads
                    </span>
                  </div>

                  <h3 className="card-title">{rel.artifactName}</h3>

                  <div
                    className="prose"
                    style={{ fontSize: "13.8px" }}
                    dangerouslySetInnerHTML={{ __html: rel.html }}
                  />

                  {rel.artifactType === "vsix" ? (
                    <div className="cmd-box">
                      <code>code --install-extension {rel.artifactName}</code>
                      <CopyButton
                        value={`code --install-extension ${rel.artifactName}`}
                      />
                    </div>
                  ) : null}

                  {rel.artifactType === "tgz" ? (
                    <div className="cmd-box">
                      <code>npm install -g ./{rel.artifactName}</code>
                      <CopyButton value={`npm install -g ./${rel.artifactName}`} />
                    </div>
                  ) : null}

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      flexWrap: "wrap",
                      marginTop: "auto",
                      paddingTop: "8px",
                    }}
                  >
                    <a
                      href={`/api/downloads/${rel.id}`}
                      className="btn btn-sm btn-copper"
                    >
                      Download {rel.artifactName} ({formatBytes(rel.sizeBytes)})
                    </a>
                    <CopyButton
                      value={rel.sha256}
                      label="Copy SHA-256"
                      className="btn btn-sm btn-ghost mono"
                    />
                  </div>

                  <div className="checksum-line">
                    <strong>SHA-256:</strong> {rel.sha256}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="surface-card">
              <p className="card-copy">
                {product.name} is currently <strong>{product.status.replace("_", " ")}</strong>.
                Public binary artifacts will appear here automatically as soon as
                the first release is uploaded from the Control Center.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Architecture Deep Dive */}
      <section className="section" style={{ borderBottom: "none" }}>
        <div className="container docs-shell">
          <aside className="docs-aside">
            <div className="section-eyebrow" style={{ marginBottom: 0 }}>
              Documentation Tree
            </div>
            <nav className="docs-nav">
              {docs
                .filter((d) => d.status === "published")
                .map((d) => (
                  <Link key={d.id} href={`/docs/${product.slug}/${d.slug}`}>
                    {d.title}
                  </Link>
                ))}
              <Link href="/changelog">Unified Changelog →</Link>
            </nav>
          </aside>

          <div
            className="prose"
            dangerouslySetInnerHTML={{ __html: heroHtml }}
          />
        </div>
      </section>
    </>
  );
}
