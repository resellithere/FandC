import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { docPages, products } from "@/db/schema";
import { extractToc, renderSanitizedMarkdown } from "@/lib/markdown";
import { DocsSidebarClient } from "./DocsSidebarClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ product: string; slug: string[] }>;
}) {
  const { product: productSlug, slug } = await params;
  const joinedSlug = slug.join("/");
  const db = getDb();
  const prod = db
    .select()
    .from(products)
    .where(eq(products.slug, productSlug))
    .get();
  if (!prod) return { title: "Docs Not Found" };

  const page = db
    .select()
    .from(docPages)
    .where(
      and(
        eq(docPages.productId, prod.id),
        eq(docPages.slug, joinedSlug),
        eq(docPages.status, "published")
      )
    )
    .get();

  return {
    title: page
      ? `${page.title} — ${prod.name} Docs`
      : `${prod.name} Documentation`,
  };
}

export default async function ProductDocPage({
  params,
  searchParams,
}: {
  params: Promise<{ product: string; slug: string[] }>;
  searchParams: Promise<{ v?: string }>;
}) {
  const { product: productSlug, slug } = await params;
  const { v: requestedVersion } = await searchParams;
  const joinedSlug = slug.join("/");

  const db = getDb();
  const prod = db
    .select()
    .from(products)
    .where(eq(products.slug, productSlug))
    .get();
  if (!prod) {
    notFound();
  }

  const allProductDocs = db
    .select()
    .from(docPages)
    .where(
      and(eq(docPages.productId, prod.id), eq(docPages.status, "published"))
    )
    .orderBy(asc(docPages.sortOrder))
    .all();

  if (allProductDocs.length === 0) {
    notFound();
  }

  const versionSet = new Set<string>();
  for (const d of allProductDocs) versionSet.add(d.version);
  const availableVersions = Array.from(versionSet).sort((a, b) =>
    b.localeCompare(a)
  );

  const activeVersion =
    requestedVersion && versionSet.has(requestedVersion)
      ? requestedVersion
      : versionSet.has(prod.latestVersion)
        ? prod.latestVersion
        : availableVersions[0]!;

  const versionDocs = allProductDocs.filter((d) => d.version === activeVersion);
  const currentIndex = versionDocs.findIndex((d) => d.slug === joinedSlug);

  if (currentIndex === -1) {
    const fallback = versionDocs[0];
    if (fallback && requestedVersion) {
      redirect(
        `/docs/${prod.slug}/${fallback.slug}?v=${encodeURIComponent(activeVersion)}`
      );
    }
    notFound();
  }

  const currentDoc = versionDocs[currentIndex]!;
  const prevDoc = currentIndex > 0 ? versionDocs[currentIndex - 1] : null;
  const nextDoc =
    currentIndex < versionDocs.length - 1
      ? versionDocs[currentIndex + 1]
      : null;

  const html = await renderSanitizedMarkdown(currentDoc.contentMarkdown);
  const toc = extractToc(currentDoc.contentMarkdown);

  // Build product switcher options for products that have at least 1 published doc
  const allProducts = db
    .select()
    .from(products)
    .orderBy(asc(products.sortOrder))
    .all();
  const productOptions: Array<{
    slug: string;
    name: string;
    firstDocSlug: string;
  }> = [];

  for (const p of allProducts) {
    const first = db
      .select()
      .from(docPages)
      .where(and(eq(docPages.productId, p.id), eq(docPages.status, "published")))
      .orderBy(asc(docPages.sortOrder))
      .get();
    if (first) {
      productOptions.push({
        slug: p.slug,
        name: p.name,
        firstDocSlug: first.slug,
      });
    }
  }

  return (
    <>
      <section className="page-hero" style={{ padding: "44px 0 34px" }}>
        <div className="container">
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
              <div className="section-eyebrow" style={{ marginBottom: "8px" }}>
                {prod.name} · v{activeVersion} · {currentDoc.section}
              </div>
              <h1 style={{ margin: 0 }}>{currentDoc.title}</h1>
            </div>

            <Link
              href={`/products/${prod.slug}#downloads`}
              className="btn btn-sm btn-ghost"
            >
              Download {prod.name} v{prod.latestVersion} ↓
            </Link>
          </div>
        </div>
      </section>

      <section className="section" style={{ borderBottom: "none" }}>
        <div className="container docs-shell">
          <DocsSidebarClient
            currentProductSlug={prod.slug}
            currentVersion={activeVersion}
            currentDocSlug={currentDoc.slug}
            availableVersions={availableVersions}
            productOptions={productOptions}
            docs={versionDocs.map((d) => ({
              id: d.id,
              section: d.section,
              slug: d.slug,
              title: d.title,
              searchSnippet: d.contentMarkdown,
            }))}
          />

          <div>
            {toc.length > 1 ? (
              <div
                className="surface-card"
                style={{
                  padding: "14px 18px",
                  marginBottom: "24px",
                  gap: "8px",
                }}
              >
                <span className="card-eyebrow">On This Page</span>
                <div className="chip-row">
                  {toc.map((item) => (
                    <a key={item.id} href={`#${item.id}`} className="chip">
                      {item.text}
                    </a>
                  ))}
                </div>
              </div>
            ) : null}

            <article
              className="prose"
              dangerouslySetInnerHTML={{ __html: html }}
            />

            <div
              style={{
                marginTop: "48px",
                paddingTop: "24px",
                borderTop: "1px solid var(--line-subtle)",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "16px",
              }}
            >
              {prevDoc ? (
                <Link
                  href={`/docs/${prod.slug}/${prevDoc.slug}?v=${encodeURIComponent(activeVersion)}`}
                  className="surface-card surface-card-link"
                  style={{ padding: "16px" }}
                >
                  <span className="card-eyebrow">← Previous</span>
                  <div style={{ fontWeight: 600 }}>{prevDoc.title}</div>
                </Link>
              ) : (
                <div />
              )}

              {nextDoc ? (
                <Link
                  href={`/docs/${prod.slug}/${nextDoc.slug}?v=${encodeURIComponent(activeVersion)}`}
                  className="surface-card surface-card-link"
                  style={{ padding: "16px" }}
                >
                  <span className="card-eyebrow">Next →</span>
                  <div style={{ fontWeight: 600 }}>{nextDoc.title}</div>
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
