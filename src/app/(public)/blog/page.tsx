import React from "react";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { HeroWireframeBackdrop } from "@/components/layout/Doodles";
import { BlogFilterClient } from "./BlogFilterClient";

export const metadata = {
  title: "Build Logs & Engineering Notes",
  description:
    "Engineering build logs, security architecture deep dives, and founder essays from FandC (Founders & Coders).",
};

export default function BlogIndexPage() {
  const db = getDb();
  const rows = db
    .select()
    .from(posts)
    .where(eq(posts.status, "published"))
    .orderBy(desc(posts.pinned), desc(posts.publishedAt))
    .all();

  const formatted = rows.map((r) => {
    let tags: string[] = [];
    try {
      tags = JSON.parse(r.tagsJson) as string[];
    } catch {
      tags = [];
    }
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      excerpt: r.excerpt,
      category: r.category,
      tags,
      pinned: r.pinned,
      readingTimeMin: r.readingTimeMin,
      publishedAt: r.publishedAt,
    };
  });

  return (
    <>
      <section className="page-hero">
        <HeroWireframeBackdrop />
        <div className="container" style={{ position: "relative", zIndex: 2 }}>
          <div className="section-eyebrow">Engineering Journal</div>
          <h1>Build Logs &amp; Essays</h1>
          <p>
            Real architectural decisions, verification experiments, failing
            security probes, and release notes written as FandC ships.
          </p>
        </div>
      </section>

      <section className="section" style={{ borderBottom: "none" }}>
        <div className="container">
          <BlogFilterClient posts={formatted} />
        </div>
      </section>
    </>
  );
}
