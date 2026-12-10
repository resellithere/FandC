import React from "react";
import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { docPages, products } from "@/db/schema";
import { HeroWireframeBackdrop } from "@/components/layout/Doodles";

export const metadata = {
  title: "Documentation Hub",
  description:
    "Versioned product documentation, CLI references, security models, and user guides across all FandC tools.",
};

export default function DocsHubPage() {
  const db = getDb();
  const prods = db
    .select()
    .from(products)
    .orderBy(asc(products.sortOrder))
    .all();

  return (
    <>
      <section className="page-hero">
        <HeroWireframeBackdrop />
        <div className="container" style={{ position: "relative", zIndex: 2 }}>
          <div className="section-eyebrow">Technical Reference</div>
          <h1>Documentation Hub</h1>
          <p>
            Grounded specifications, CLI flags, REPL slash commands, security
            invariants, and step-by-step guides for FandC products.
          </p>
        </div>
      </section>

      <section className="section" style={{ borderBottom: "none" }}>
        <div className="container" style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          {prods.map((prod) => {
            const docs = db
              .select()
              .from(docPages)
              .where(
                and(
                  eq(docPages.productId, prod.id),
                  eq(docPages.version, prod.latestVersion),
                  eq(docPages.status, "published")
                )
              )
              .orderBy(asc(docPages.sortOrder))
              .all();

            const sections = new Map<string, typeof docs>();
            for (const d of docs) {
              const list = sections.get(d.section) ?? [];
              list.push(d);
              sections.set(d.section, list);
            }

            return (
              <div key={prod.id} className="surface-card">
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
                    <span className="card-eyebrow">
                      {prod.name} · v{prod.latestVersion}
                    </span>
                    <h2 className="card-title" style={{ marginTop: "4px", fontSize: "1.4rem" }}>
                      {prod.tagline}
                    </h2>
                  </div>
                  {docs[0] ? (
                    <Link
                      href={`/docs/${prod.slug}/${docs[0].slug}`}
                      className="btn btn-sm btn-primary"
                    >
                      Open {prod.name} Docs →
                    </Link>
                  ) : (
                    <span className={`badge badge-${prod.status}`}>
                      {prod.status.replace("_", " ")}
                    </span>
                  )}
                </div>

                {sections.size > 0 ? (
                  <div className="dual-grid" style={{ marginTop: "8px" }}>
                    {Array.from(sections.entries()).map(([secName, pages]) => (
                      <div
                        key={secName}
                        style={{
                          padding: "16px",
                          borderRadius: "var(--radius-sm)",
                          border: "1px solid var(--line-subtle)",
                          background: "var(--bg-paper)",
                        }}
                      >
                        <div className="form-label" style={{ marginBottom: "8px" }}>
                          {secName}
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                          {pages.map((pg) => (
                            <Link
                              key={pg.id}
                              href={`/docs/${prod.slug}/${pg.slug}`}
                              className="copper-link"
                            >
                              {pg.title} →
                            </Link>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="card-copy">
                    Documentation for {prod.name} will be published alongside its
                    initial beta release.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
