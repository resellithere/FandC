import React from "react";
import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  auditLogs,
  docPages,
  mediaAssets,
  posts,
  productReleases,
  products,
} from "@/db/schema";

export default function AdminOverviewPage() {
  const db = getDb();

  const totalDownloadsRow = db
    .select({
      total: sql<number>`coalesce(sum(${productReleases.downloadCount}), 0)`,
      count: sql<number>`count(*)`,
    })
    .from(productReleases)
    .get();

  const publishedPosts = db
    .select({ count: sql<number>`count(*)` })
    .from(posts)
    .where(eq(posts.status, "published"))
    .get();

  const draftPosts = db
    .select({ count: sql<number>`count(*)` })
    .from(posts)
    .where(eq(posts.status, "draft"))
    .get();

  const docsCount = db
    .select({ count: sql<number>`count(*)` })
    .from(docPages)
    .get();

  const productsCount = db
    .select({ count: sql<number>`count(*)` })
    .from(products)
    .get();

  const mediaCount = db
    .select({ count: sql<number>`count(*)` })
    .from(mediaAssets)
    .get();

  const recentLogs = db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(12)
    .all();

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <div className="section-eyebrow" style={{ marginBottom: "6px" }}>
            FandC Control Center
          </div>
          <h1
            className="serif"
            style={{ margin: 0, fontSize: "2.1rem", fontWeight: 400 }}
          >
            Platform Overview
          </h1>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Link href="/admin/blog/new" className="btn btn-sm btn-primary">
            + New Build Log
          </Link>
          <Link
            href="/admin/products/prod_terminus"
            className="btn btn-sm btn-copper"
          >
            Upload Release
          </Link>
          <Link href="/admin/docs/new" className="btn btn-sm btn-ghost">
            + New Doc Page
          </Link>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">Verified Downloads</div>
          <div className="stat-value">{totalDownloadsRow?.total ?? 0}</div>
          <div className="stat-sub">
            {totalDownloadsRow?.count ?? 0} SHA-256 artifacts active
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Build Logs &amp; Essays</div>
          <div className="stat-value">{publishedPosts?.count ?? 0}</div>
          <div className="stat-sub">
            {draftPosts?.count ?? 0} drafts in queue
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Versioned Docs</div>
          <div className="stat-value">{docsCount?.count ?? 0}</div>
          <div className="stat-sub">Across FandC products</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Products &amp; Vault</div>
          <div className="stat-value">{productsCount?.count ?? 0}</div>
          <div className="stat-sub">
            {mediaCount?.count ?? 0} hashed files in media vault
          </div>
        </div>
      </div>

      <div className="surface-card">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <div>
            <span className="card-eyebrow">Append-Only Ledger</span>
            <h2 className="card-title" style={{ marginTop: "4px" }}>
              Recent Security &amp; CMS Audit Logs
            </h2>
          </div>
          <Link href="/admin/settings" className="copper-link">
            Full audit log →
          </Link>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table className="admin-table" style={{ margin: 0 }}>
            <thead>
              <tr>
                <th>Timestamp (UTC)</th>
                <th>Action</th>
                <th>Target</th>
                <th>IP</th>
                <th>Metadata</th>
              </tr>
            </thead>
            <tbody>
              {recentLogs.map((log) => (
                <tr key={log.id}>
                  <td className="mono" style={{ fontSize: "12px", whiteSpace: "nowrap" }}>
                    {new Date(log.createdAt).toISOString().replace("T", " ").slice(0, 19)}
                  </td>
                  <td>
                    <span className="badge">{log.action}</span>
                  </td>
                  <td className="mono" style={{ fontSize: "12px" }}>
                    {log.targetType}:{log.targetId}
                  </td>
                  <td className="mono" style={{ fontSize: "12px" }}>
                    {log.ipAddress}
                  </td>
                  <td
                    className="mono"
                    style={{
                      fontSize: "11.5px",
                      color: "var(--ink-secondary)",
                      maxWidth: "340px",
                      wordBreak: "break-all",
                    }}
                  >
                    {log.metadataJson}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
