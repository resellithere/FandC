import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { extractToc, renderSanitizedMarkdown } from "@/lib/markdown";
import { getSiteSettings } from "@/lib/settings";
import { CopyButton } from "@/components/layout/CopyButton";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = getDb();
  const post = db
    .select()
    .from(posts)
    .where(and(eq(posts.slug, slug), eq(posts.status, "published")))
    .get();
  if (!post) return { title: "Post Not Found" };
  return {
    title: post.title,
    description: post.excerpt,
  };
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = getDb();
  const settings = getSiteSettings();

  const publishedList = db
    .select()
    .from(posts)
    .where(eq(posts.status, "published"))
    .orderBy(desc(posts.publishedAt))
    .all();

  const index = publishedList.findIndex((p) => p.slug === slug);
  const post = index >= 0 ? publishedList[index] : undefined;
  if (!post) {
    notFound();
  }

  const prevPost = index < publishedList.length - 1 ? publishedList[index + 1] : null;
  const nextPost = index > 0 ? publishedList[index - 1] : null;

  const html = await renderSanitizedMarkdown(post.contentMarkdown);
  const toc = extractToc(post.contentMarkdown);

  let tags: string[] = [];
  try {
    tags = JSON.parse(post.tagsJson) as string[];
  } catch {
    tags = [];
  }

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <div style={{ marginBottom: "14px" }}>
            <Link
              href="/blog"
              className="mono"
              style={{ fontSize: "12px", color: "var(--ink-muted)" }}
            >
              ← All Build Logs
            </Link>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              flexWrap: "wrap",
              marginBottom: "14px",
            }}
          >
            <span className="badge">{post.category}</span>
            <span
              className="mono"
              style={{ fontSize: "12px", color: "var(--ink-muted)" }}
            >
              {post.publishedAt
                ? new Date(post.publishedAt).toISOString().slice(0, 10)
                : ""}{" "}
              · {post.readingTimeMin} min read · By {settings.founder.name}
            </span>
          </div>

          <h1 style={{ maxWidth: "820px" }}>{post.title}</h1>
          <p>{post.excerpt}</p>

          {tags.length > 0 ? (
            <div className="chip-row" style={{ marginTop: "18px" }}>
              {tags.map((tag) => (
                <span key={tag} className="badge">
                  #{tag}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section className="section" style={{ borderBottom: "none" }}>
        <div className="container article-shell">
          <div>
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
              {prevPost ? (
                <Link
                  href={`/blog/${prevPost.slug}`}
                  className="surface-card surface-card-link"
                  style={{ padding: "18px" }}
                >
                  <span className="card-eyebrow">← Older Entry</span>
                  <div style={{ fontWeight: 600, fontSize: "15px" }}>
                    {prevPost.title}
                  </div>
                </Link>
              ) : (
                <div />
              )}

              {nextPost ? (
                <Link
                  href={`/blog/${nextPost.slug}`}
                  className="surface-card surface-card-link"
                  style={{ padding: "18px" }}
                >
                  <span className="card-eyebrow">Newer Entry →</span>
                  <div style={{ fontWeight: 600, fontSize: "15px" }}>
                    {nextPost.title}
                  </div>
                </Link>
              ) : null}
            </div>
          </div>

          <aside className="docs-aside">
            {toc.length > 0 ? (
              <>
                <div className="section-eyebrow" style={{ marginBottom: 0 }}>
                  On This Page
                </div>
                <nav className="docs-nav">
                  {toc.map((item) => (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      style={{
                        paddingLeft: item.level === 3 ? "20px" : "10px",
                        fontSize: item.level === 3 ? "12.5px" : "13.5px",
                      }}
                    >
                      {item.text}
                    </a>
                  ))}
                </nav>
              </>
            ) : null}

            <div
              style={{
                paddingTop: "12px",
                borderTop: "1px solid var(--line-subtle)",
              }}
            >
              <CopyButton
                value={`/blog/${post.slug}`}
                label="Copy Permalink Path"
                className="btn btn-sm btn-ghost"
              />
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
