import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { docPages, products } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { newId } from "@/lib/crypto";
import { docPageInputSchema, docReorderSchema } from "@/lib/validators";

export async function GET(req: Request) {
  const guard = requireAdminApi(req);
  if (!guard.ok) return guard.response;

  const db = getDb();
  const list = db
    .select()
    .from(docPages)
    .orderBy(asc(docPages.sortOrder))
    .all();

  return NextResponse.json({ docs: list });
}

export async function POST(req: Request) {
  const guard = requireAdminApi(req);
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = docPageInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }

  const db = getDb();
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
        eq(docPages.slug, parsed.data.slug)
      )
    )
    .get();

  if (conflict) {
    return NextResponse.json(
      {
        error: `Doc page "${parsed.data.slug}" already exists for ${product.name} v${parsed.data.version}.`,
      },
      { status: 409 }
    );
  }

  const id = newId("doc");
  const now = Date.now();

  db.insert(docPages)
    .values({
      id,
      ...parsed.data,
      updatedAt: now,
    })
    .run();

  logAuditEvent({
    actorId: guard.admin.user.id,
    action: "DOC_CREATE",
    targetType: "doc_page",
    targetId: id,
    ipAddress: guard.ipAddress,
    metadata: {
      productSlug: product.slug,
      version: parsed.data.version,
      slug: parsed.data.slug,
    },
  });

  revalidatePath("/docs");
  revalidatePath(`/docs/${product.slug}/${parsed.data.slug}`);

  return NextResponse.json({ ok: true, id });
}

export async function PATCH(req: Request) {
  const guard = requireAdminApi(req);
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = docReorderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid reorder payload" },
      { status: 400 }
    );
  }

  const db = getDb();
  const now = Date.now();
  for (const item of parsed.data.items) {
    db.update(docPages)
      .set({
        sortOrder: item.sortOrder,
        ...(item.section ? { section: item.section } : {}),
        updatedAt: now,
      })
      .where(eq(docPages.id, item.id))
      .run();
  }

  logAuditEvent({
    actorId: guard.admin.user.id,
    action: "DOC_REORDER",
    targetType: "doc_page",
    targetId: "batch",
    ipAddress: guard.ipAddress,
    metadata: { count: parsed.data.items.length },
  });

  revalidatePath("/docs");

  return NextResponse.json({ ok: true });
}
