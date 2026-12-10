import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { docPages, products } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { docPageInputSchema } from "@/lib/validators";

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = requireAdminApi(req);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = docPageInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }

  const db = getDb();
  const existing = db.select().from(docPages).where(eq(docPages.id, id)).get();
  if (!existing) {
    return NextResponse.json({ error: "Doc page not found" }, { status: 404 });
  }

  const product = db
    .select()
    .from(products)
    .where(eq(products.id, parsed.data.productId))
    .get();
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const conflict = db
    .select()
    .from(docPages)
    .where(
      and(
        eq(docPages.productId, parsed.data.productId),
        eq(docPages.version, parsed.data.version),
        eq(docPages.slug, parsed.data.slug),
        ne(docPages.id, id)
      )
    )
    .get();

  if (conflict) {
    return NextResponse.json(
      { error: `Slug "${parsed.data.slug}" already exists in v${parsed.data.version}.` },
      { status: 409 }
    );
  }

  db.update(docPages)
    .set({
      ...parsed.data,
      updatedAt: Date.now(),
    })
    .where(eq(docPages.id, id))
    .run();

  logAuditEvent({
    actorId: guard.admin.user.id,
    action: "DOC_UPDATE",
    targetType: "doc_page",
    targetId: id,
    ipAddress: guard.ipAddress,
    metadata: {
      productSlug: product.slug,
      version: parsed.data.version,
      slug: parsed.data.slug,
      status: parsed.data.status,
    },
  });

  revalidatePath("/docs");
  revalidatePath(`/docs/${product.slug}/${existing.slug}`);
  revalidatePath(`/docs/${product.slug}/${parsed.data.slug}`);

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
  const existing = db.select().from(docPages).where(eq(docPages.id, id)).get();
  if (!existing) {
    return NextResponse.json({ error: "Doc page not found" }, { status: 404 });
  }

  db.delete(docPages).where(eq(docPages.id, id)).run();

  logAuditEvent({
    actorId: guard.admin.user.id,
    action: "DOC_DELETE",
    targetType: "doc_page",
    targetId: id,
    ipAddress: guard.ipAddress,
    metadata: { slug: existing.slug, version: existing.version },
  });

  revalidatePath("/docs");

  return NextResponse.json({ ok: true });
}
