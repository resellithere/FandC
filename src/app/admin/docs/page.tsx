import React from "react";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { getDb } from "@/db";
import { docPages, products } from "@/db/schema";
import { DocsTreeClient } from "./DocsTreeClient";

export default function AdminDocsPage() {
  const db = getDb();
  const prods = db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      latestVersion: products.latestVersion,
    })
    .from(products)
    .orderBy(asc(products.sortOrder))
    .all();

  const docs = db
    .select({
      id: docPages.id,
      productId: docPages.productId,
      version: docPages.version,
      section: docPages.section,
      slug: docPages.slug,
      title: docPages.title,
      sortOrder: docPages.sortOrder,
      status: docPages.status,
      updatedAt: docPages.updatedAt,
    })
    .from(docPages)
    .orderBy(asc(docPages.sortOrder))
    .all();

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <div className="section-eyebrow" style={{ marginBottom: "6px" }}>
            Technical Reference CMS
          </div>
          <h1
            className="serif"
            style={{ margin: 0, fontSize: "2rem", fontWeight: 400 }}
          >
            Versioned Documentation
          </h1>
        </div>
        <Link href="/admin/docs/new" className="btn btn-sm btn-primary">
          + New Doc Page
        </Link>
      </div>

      <DocsTreeClient products={prods} docs={docs} />
    </div>
  );
}
