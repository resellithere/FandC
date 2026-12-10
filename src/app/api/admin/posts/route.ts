import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { newId } from "@/lib/crypto";
import { estimateReadingTime } from "@/lib/markdown";
import { postInputSchema } from "@/lib/validators";

export async function GET(req: Request) {
  const guard = requireAdminApi(req);
  if (!guard.ok) return guard.response;

  const db = getDb();
  const list = db.select().from(posts).orderBy(desc(posts.updatedAt)).all();
  return NextResponse.json({ posts: list });
}

export async function POST(req: Request) {
  const guard = requireAdminApi(req);
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = postInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }

  const db = getDb();
  const conflict = db
    .select()
    .from(posts)
    .where(eq(posts.slug, parsed.data.slug))
    .get();
  if (conflict) {
    return NextResponse.json(
      { error: `A post with slug "${parsed.data.slug}" already exists.` },
      { status: 409 }
    );
  }

  const id = newId("post");
  const now = Date.now();
  const readingTimeMin = estimateReadingTime(parsed.data.contentMarkdown);
  const publishedAt = parsed.data.status === "published" ? now : null;

  db.insert(posts)
    .values({
      id,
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
    .run();

  logAuditEvent({
    actorId: guard.admin.user.id,
    action: parsed.data.status === "published" ? "POST_PUBLISH" : "POST_CREATE",
    targetType: "post",
    targetId: id,
    ipAddress: guard.ipAddress,
    metadata: { slug: parsed.data.slug, status: parsed.data.status },
  });

  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath(`/blog/${parsed.data.slug}`);

  return NextResponse.json({ ok: true, id });
}
