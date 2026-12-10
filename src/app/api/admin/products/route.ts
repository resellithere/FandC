import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { products } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { newId } from "@/lib/crypto";
import { productInputSchema } from "@/lib/validators";

export async function GET(req: Request) {
  const guard = requireAdminApi(req);
  if (!guard.ok) return guard.response;

  const db = getDb();
  const list = db
    .select()
    .from(products)
    .orderBy(asc(products.sortOrder))
    .all();

  return NextResponse.json({ products: list });
}

export async function POST(req: Request) {
  const guard = requireAdminApi(req);
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }

  const db = getDb();
  const conflict = db
    .select()
    .from(products)
    .where(eq(products.slug, parsed.data.slug))
    .get();

  if (conflict) {
    return NextResponse.json(
      { error: `A product with slug "${parsed.data.slug}" already exists.` },
      { status: 409 }
    );
  }

  const id = newId("prod");
  const now = Date.now();

  db.insert(products)
    .values({
      id,
      ...parsed.data,
      updatedAt: now,
    })
    .run();

  logAuditEvent({
    actorId: guard.admin.user.id,
    action: "PRODUCT_CREATE",
    targetType: "product",
    targetId: id,
    ipAddress: guard.ipAddress,
    metadata: { slug: parsed.data.slug, status: parsed.data.status },
  });

  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath(`/products/${parsed.data.slug}`);

  return NextResponse.json({ ok: true, id });
}
