import React from "react";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { productReleases, products } from "@/db/schema";
import { renderSanitizedMarkdown } from "@/lib/markdown";
import { HeroWireframeBackdrop } from "@/components/layout/Doodles";
import { CopyButton } from "@/components/layout/CopyButton";

export const metadata = {
  title: "Changelog & Verified Releases",
  description:
    "Unified release stream and SHA-256 artifact checksums across all FandC products.",
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default async function ChangelogPage() {
  const db = getDb();
  const rows = db
    .select({
      release: productReleases,
      productName: products.name,
      productSlug: products.slug,
    })
    .from(productReleases)
    .innerJoin(products, eq(productReleases.productId, products.id))
    .orderBy(desc(productReleases.publishedAt))
    .all();

  const rendered = await Promise.all(
    rows.map(async (row) => ({
      ...row,
      html: await renderSanitizedMarkdown(row.release.changelogMarkdown),
    }))
  );

  return (
    <>
      <section className="page-hero">
        <HeroWireframeBackdrop />
        <div className="container" style={{ position: "relative", zIndex: 2 }}>
          <div className="section-eyebrow">Unified Release Stream</div>
          <h1>Changelog</h1>
          <p>
            Every shipped artifact across FandC products, complete with SHA-256
            digests and direct integrity-checked downloads.
          </p>
        </div>
      </section>

      <section className="section" style={{ borderBottom: "none" }}>
        <div className="container" style={{ maxWidth: "880px" }}>
          <div className="timeline-list">
            {rendered.map(({ release, productName, productSlug, html }) => (
              <div key={release.id} className="timeline-item">
                <div className="timeline-date">
                  {new Date(release.publishedAt).toISOString().slice(0, 10)} ·{" "}
                  {productName} v{release.version} ({release.channel})
                </div>

                <div className="surface-card" style={{ marginTop: "8px" }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: "10px",
                    }}
                  >
                    <Link
                      href={`/products/${productSlug}`}
                      className="card-title"
                      style={{ fontSize: "1.15rem" }}
                    >
                      {release.artifactName}
                    </Link>
                    <span className={`badge badge-${release.channel}`}>
                      {release.artifactType.toUpperCase()} ·{" "}
                      {formatBytes(release.sizeBytes)}
                    </span>
                  </div>

                  <div
                    className="prose"
                    style={{ fontSize: "14px" }}
                    dangerouslySetInnerHTML={{ __html: html }}
                  />

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      flexWrap: "wrap",
                    }}
                  >
                    <a
                      href={`/api/downloads/${release.id}`}
                      className="btn btn-sm btn-copper"
                    >
                      Download Artifact ({release.downloadCount}) ↓
                    </a>
                    <CopyButton
                      value={release.sha256}
                      label="Copy SHA-256"
                      className="btn btn-sm btn-ghost mono"
                    />
                  </div>

                  <div className="checksum-line">
                    <strong>SHA-256:</strong> {release.sha256}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
