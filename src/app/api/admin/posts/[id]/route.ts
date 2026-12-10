import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { estimateReadingTime } from "@/lib/markdown";
import { postInputSchema } from "@/lib/validators";

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = requireAdminApi(req);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = postInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }

  const db = getDb();
  const existing = db.select().from(posts).where(eq(posts.id, id)).get();
  if (!existing) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  const conflict = db
    .select()
    .from(posts)
    .where(and(eq(posts.slug, parsed.data.slug), ne(posts.id, id)))
    .get();
  if (conflict) {
    return NextResponse.json(
      { error: `Slug "${parsed.data.slug}" is already used by another post.` },
      { status: 409 }
    );
  }

  const now = Date.now();
  const readingTimeMin = estimateReadingTime(parsed.data.contentMarkdown);
  const publishedAt =
    parsed.data.status === "published"
      ? existing.publishedAt ?? now
      : existing.publishedAt;

  db.update(posts)
    .set({
      slug: parsed.data.slug,
      title: parsed.data.title,
      excerpt: parsed.data.excerpt,
      contentMarkdown: parsed.data.contentMarkdown,
      coverImage: parsed.data.coverImage,
      category: parsed.data.category,
      tagsJson: JSON.stringify(parsed.data.tags),
      status: parsed.data.status,
      pinned: parsed.data.pinned,
      readingTimeMin,
      publishedAt,
      updatedAt: now,
    })
    .where(eq(posts.id, id))
    .run();

  logAuditEvent({
    actorId: guard.admin.user.id,
    action:
      parsed.data.status === "published" && existing.status !== "published"
        ? "POST_PUBLISH"
        : "POST_UPDATE",
    targetType: "post",
    targetId: id,
    ipAddress: guard.ipAddress,
    metadata: {
      slug: parsed.data.slug,
      status: parsed.data.status,
      pinned: parsed.data.pinned,
    },
  });

  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath(`/blog/${existing.slug}`);
  revalidatePath(`/blog/${parsed.data.slug}`);

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = requireAdminApi(req);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const db = getDb();
  const existing = db.select().from(posts).where(eq(posts.id, id)).get();
  if (!existing) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  db.delete(posts).where(eq(posts.id, id)).run();

  logAuditEvent({
    actorId: guard.admin.user.id,
    action: "POST_DELETE",
    targetType: "post",
    targetId: id,
    ipAddress: guard.ipAddress,
    metadata: { slug: existing.slug, title: existing.title },
  });

  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath(`/blog/${existing.slug}`);

  return NextResponse.json({ ok: true });
}
