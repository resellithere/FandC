import React from "react";
import Link from "next/link";
import { asc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { docPages, productReleases, products } from "@/db/schema";
import { HeroWireframeBackdrop, LedgerNodesDoodle, TerminusMark } from "@/components/layout/Doodles";
import { CopyButton } from "@/components/layout/CopyButton";

export const metadata = {
  title: "Products",
  description:
    "Developer systems and local-first tools built by FandC (Founders & Coders), led by TERMINUS v0.6.0.",
};

export default function ProductsCatalogPage() {
  const db = getDb();
  const list = db
    .select()
    .from(products)
    .orderBy(asc(products.sortOrder))
    .all();

  return (
    <>
      <section className="page-hero">
        <HeroWireframeBackdrop />
        <div className="container" style={{ position: "relative", zIndex: 2 }}>
          <div className="section-eyebrow">FandC Product Studio</div>
          <h1>Systems built with explicit boundaries.</h1>
          <p>
            Every FandC release ships local-first, documented from real CLI/IDE
            contracts, and accompanied by verifiable SHA-256 digests.
          </p>
        </div>
      </section>

      <section className="section" style={{ borderBottom: "none" }}>
        <div className="container">
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            {list.map((prod) => {
              const relAgg = db
                .select({
                  count: sql<number>`count(*)`,
                  downloads: sql<number>`coalesce(sum(${productReleases.downloadCount}), 0)`,
                })
                .from(productReleases)
                .where(eq(productReleases.productId, prod.id))
                .get();

              const firstDoc = db
                .select()
                .from(docPages)
                .where(eq(docPages.productId, prod.id))
                .orderBy(asc(docPages.sortOrder))
                .get();

              return (
                <article key={prod.id} className="surface-card">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: "12px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      {prod.slug === "terminus" ? (
                        <TerminusMark />
                      ) : (
                        <LedgerNodesDoodle />
                      )}
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <h2 className="card-title" style={{ fontSize: "1.45rem" }}>
                            {prod.name}
                          </h2>
                          <span className={`badge badge-${prod.status}`}>
                            {prod.status.replace("_", " ")}
                          </span>
                          <span className="mono" style={{ fontSize: "12px", color: "var(--ink-muted)" }}>
                            v{prod.latestVersion}
                          </span>
                        </div>
                        <div
                          className="serif"
                          style={{
                            fontStyle: "italic",
                            color: "var(--ink-secondary)",
                            fontSize: "1.05rem",
                          }}
                        >
                          {prod.tagline}
                        </div>
                      </div>
                    </div>

                    <div className="mono" style={{ fontSize: "12px", color: "var(--ink-muted)" }}>
                      {relAgg?.count ?? 0} verified artifacts ·{" "}
                      {relAgg?.downloads ?? 0} downloads
                    </div>
                  </div>

                  <p className="card-copy" style={{ maxWidth: "820px" }}>
                    {prod.summary}
                  </p>

                  {prod.npmPackage ? (
                    <div className="cmd-box" style={{ maxWidth: "520px" }}>
                      <code>npm install -g {prod.npmPackage}</code>
                      <CopyButton value={`npm install -g ${prod.npmPackage}`} />
                    </div>
                  ) : null}

                  <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", paddingTop: "6px" }}>
                    <Link
                      href={`/products/${prod.slug}`}
                      className="btn btn-sm btn-primary"
                    >
                      Product &amp; Verified Downloads →
                    </Link>
                    {firstDoc ? (
                      <Link
                        href={`/docs/${prod.slug}/${firstDoc.slug}`}
                        className="btn btn-sm btn-ghost"
                      >
                        Documentation
                      </Link>
                    ) : null}
                    {prod.repoUrl ? (
                      <a
                        href={prod.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-sm btn-ghost"
                      >
                        GitHub Source ↗
                      </a>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
