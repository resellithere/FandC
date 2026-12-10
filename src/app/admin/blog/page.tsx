import React from "react";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { posts } from "@/db/schema";

export default function AdminBlogListPage() {
  const db = getDb();
  const list = db
    .select()
    .from(posts)
    .orderBy(desc(posts.pinned), desc(posts.updatedAt))
    .all();

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <div className="section-eyebrow" style={{ marginBottom: "6px" }}>
            Editorial CMS
          </div>
          <h1
            className="serif"
            style={{ margin: 0, fontSize: "2rem", fontWeight: 400 }}
          >
            Blog &amp; Engineering Build Logs
          </h1>
        </div>
        <Link href="/admin/blog/new" className="btn btn-sm btn-primary">
          + New Build Log
        </Link>
      </div>

      <div className="surface-card">
        <div style={{ overflowX: "auto" }}>
          <table className="admin-table" style={{ margin: 0 }}>
            <thead>
              <tr>
                <th>Title &amp; Slug</th>
                <th>Category</th>
                <th>Status</th>
                <th>Read Time</th>
                <th>Updated</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((post) => (
                <tr key={post.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>
                      {post.pinned ? "📌 " : ""}
                      {post.title}
                    </div>
                    <div
                      className="mono"
                      style={{ fontSize: "11.5px", color: "var(--ink-muted)" }}
                    >
                      /blog/{post.slug}
                    </div>
                  </td>
                  <td>
                    <span className="badge">{post.category}</span>
                  </td>
                  <td>
                    <span className={`badge badge-${post.status}`}>
                      {post.status}
                    </span>
                  </td>
                  <td className="mono" style={{ fontSize: "12px" }}>
                    {post.readingTimeMin} min
                  </td>
                  <td className="mono" style={{ fontSize: "12px" }}>
                    {new Date(post.updatedAt).toISOString().slice(0, 10)}
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <Link
                        href={`/admin/blog/${post.id}`}
                        className="toolbar-btn"
                      >
                        Edit
                      </Link>
                      {post.status === "published" ? (
                        <Link
                          href={`/blog/${post.slug}`}
                          target="_blank"
                          className="toolbar-btn"
                        >
                          View ↗
                        </Link>
                      ) : null}
                    </div>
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
