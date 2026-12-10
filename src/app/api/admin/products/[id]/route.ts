import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { products } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { productInputSchema } from "@/lib/validators";

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = requireAdminApi(req);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }

  const db = getDb();
  const existing = db.select().from(products).where(eq(products.id, id)).get();
  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const conflict = db
    .select()
    .from(products)
    .where(and(eq(products.slug, parsed.data.slug), ne(products.id, id)))
    .get();
  if (conflict) {
    return NextResponse.json(
      { error: `Slug "${parsed.data.slug}" is already in use.` },
      { status: 409 }
    );
  }

  db.update(products)
    .set({
      ...parsed.data,
      updatedAt: Date.now(),
    })
    .where(eq(products.id, id))
    .run();

  logAuditEvent({
    actorId: guard.admin.user.id,
    action: "PRODUCT_UPDATE",
    targetType: "product",
    targetId: id,
    ipAddress: guard.ipAddress,
    metadata: {
      slug: parsed.data.slug,
      status: parsed.data.status,
      latestVersion: parsed.data.latestVersion,
    },
  });

  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath(`/products/${existing.slug}`);
  revalidatePath(`/products/${parsed.data.slug}`);
  revalidatePath("/docs");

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
  const existing = db.select().from(products).where(eq(products.id, id)).get();
  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  db.delete(products).where(eq(products.id, id)).run();

  logAuditEvent({
    actorId: guard.admin.user.id,
    action: "PRODUCT_DELETE",
    targetType: "product",
    targetId: id,
    ipAddress: guard.ipAddress,
    metadata: { slug: existing.slug },
  });

  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/changelog");
  revalidatePath("/docs");

  return NextResponse.json({ ok: true });
}
