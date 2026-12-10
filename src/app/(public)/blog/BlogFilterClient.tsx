"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";

interface PublicPostSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  tags: string[];
  pinned: boolean;
  readingTimeMin: number;
  publishedAt: number | null;
}

export function BlogFilterClient({ posts }: { posts: PublicPostSummary[] }) {
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState<string>("all");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const allTags = useMemo(() => {
    const s = new Set<string>();
    for (const p of posts) {
      for (const t of p.tags) s.add(t);
    }
    return Array.from(s).sort();
  }, [posts]);

  const categories = ["all", "build-log", "security", "release", "manifesto"];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      if (activeCategory !== "all" && p.category !== activeCategory) {
        return false;
      }
      if (activeTag !== "all" && !p.tags.includes(activeTag)) {
        return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [posts, query, activeCategory, activeTag]);

  return (
    <div>
      <div
        className="surface-card"
        style={{ marginBottom: "28px", padding: "18px 20px" }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search build logs, essays, or tags..."
            className="docs-search"
            style={{ maxWidth: "340px" }}
            aria-label="Search blog posts"
          />

          <div className="chip-row">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`chip${activeCategory === cat ? " is-active" : ""}`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {allTags.length > 0 ? (
          <div className="chip-row" style={{ paddingTop: "4px" }}>
            <button
              type="button"
              onClick={() => setActiveTag("all")}
              className={`chip${activeTag === "all" ? " is-active" : ""}`}
            >
              #all-tags
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag(tag)}
                className={`chip${activeTag === tag ? " is-active" : ""}`}
              >
                #{tag}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
        {filtered.map((post) => (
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
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                {post.pinned ? (
                  <span className="badge badge-in_progress">Pinned</span>
                ) : null}
                <span className="badge">{post.category}</span>
              </div>

              <div
                className="mono"
                style={{ fontSize: "12px", color: "var(--ink-muted)" }}
              >
                {post.publishedAt
                  ? new Date(post.publishedAt).toISOString().slice(0, 10)
                  : "Draft"}{" "}
                · {post.readingTimeMin} min read
              </div>
            </div>

            <h2
              className="serif"
              style={{
                margin: 0,
                fontSize: "1.65rem",
                fontWeight: 400,
                letterSpacing: "-0.02em",
                lineHeight: 1.2,
              }}
            >
              {post.title}
            </h2>

            <p className="card-copy" style={{ maxWidth: "780px" }}>
              {post.excerpt}
            </p>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <div className="chip-row">
                {post.tags.map((t) => (
                  <span
                    key={t}
                    className="mono"
                    style={{ fontSize: "11.5px", color: "var(--ink-muted)" }}
                  >
                    #{t}
                  </span>
                ))}
              </div>
              <span className="copper-link">Read full log →</span>
            </div>
          </Link>
        ))}

        {filtered.length === 0 ? (
          <div className="surface-card">
            <p className="card-copy">
              No build logs matched your current search or tag filter.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
