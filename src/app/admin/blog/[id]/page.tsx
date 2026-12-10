import React from "react";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { PostEditorClient } from "./PostEditorClient";

export default async function AdminBlogEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (id === "new") {
    return (
      <PostEditorClient
        isNew
        initialPost={{
          id: "new",
          slug: "",
          title: "",
          excerpt: "",
          contentMarkdown:
            "## Context\n\nWrite your engineering build log here.\n\n```bash\nterminus --doctor\n```\n",
          coverImage: "",
          category: "build-log",
          tagsInput: "fandc, terminus",
          status: "draft",
          pinned: false,
        }}
      />
    );
  }

  const db = getDb();
  const post = db.select().from(posts).where(eq(posts.id, id)).get();
  if (!post) {
    notFound();
  }

  let parsedTags: string[] = [];
  try {
    parsedTags = JSON.parse(post.tagsJson) as string[];
  } catch {
    parsedTags = [];
  }

  return (
    <PostEditorClient
      isNew={false}
      initialPost={{
        id: post.id,
        slug: post.slug,
        title: post.title,
        excerpt: post.excerpt,
        contentMarkdown: post.contentMarkdown,
        coverImage: post.coverImage,
        category: post.category,
        tagsInput: parsedTags.join(", "),
        status: post.status,
        pinned: post.pinned,
      }}
    />
  );
}
