import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { mediaAssets, productReleases, products } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { newId, sha256Hex } from "@/lib/crypto";
import { buildPublicUploadUrl, getWritableUploadsDir } from "@/lib/storage";

const releaseMetaSchema = z.object({
  productId: z.string().trim().min(3).max(80),
  version: z.string().trim().min(1).max(40),
  channel: z.enum(["stable", "beta"]),
  changelogMarkdown: z.string().trim().min(3).max(40000),
});

function inferArtifactType(
  filename: string
): "vsix" | "tgz" | "script" | "binary" {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".vsix")) return "vsix";
  if (lower.endsWith(".tgz") || lower.endsWith(".tar.gz")) return "tgz";
  if (lower.endsWith(".sh")) return "script";
  return "binary";
}

export async function POST(req: Request) {
  const guard = requireAdminApi(req);
  if (!guard.ok) return guard.response;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart form data" }, { status: 400 });
  }

  const metaParsed = releaseMetaSchema.safeParse({
    productId: formData.get("productId"),
    version: formData.get("version"),
    channel: formData.get("channel") || "stable",
    changelogMarkdown: formData.get("changelogMarkdown"),
  });

  if (!metaParsed.success) {
    return NextResponse.json(
      { error: metaParsed.error.issues[0]?.message || "Invalid release metadata" },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { error: "Please attach a release binary (.vsix, .tgz, .sh, etc.)" },
      { status: 400 }
    );
  }

  if (file.size > 64 * 1024 * 1024) {
    return NextResponse.json(
      { error: "Artifact exceeds 64 MB upload limit" },
      { status: 413 }
    );
  }

  const db = getDb();
  const product = db
    .select()
    .from(products)
    .where(eq(products.id, metaParsed.data.productId))
    .get();

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const cleanOriginal = path
    .basename(file.name)
    .replace(/[^a-zA-Z0-9._-]/g, "_");
  if (!cleanOriginal || cleanOriginal.startsWith(".")) {
    return NextResponse.json({ error: "Invalid artifact filename" }, { status: 400 });
  }

  const uploadsDir = getWritableUploadsDir();

  const targetFilename = fs.existsSync(path.join(uploadsDir, cleanOriginal))
    ? `${Date.now()}-${cleanOriginal}`
    : cleanOriginal;

  const targetAbs = path.resolve(uploadsDir, targetFilename);
  if (!targetAbs.startsWith(uploadsDir + path.sep)) {
    return NextResponse.json({ error: "Invalid destination path" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const sha256 = sha256Hex(buffer);
  const sizeBytes = buffer.byteLength;
  fs.writeFileSync(targetAbs, buffer);

  const storagePath = buildPublicUploadUrl(targetFilename);
  const artifactType = inferArtifactType(cleanOriginal);
  const releaseId = newId("rel");
  const now = Date.now();

  db.insert(productReleases)
    .values({
      id: releaseId,
      productId: product.id,
      version: metaParsed.data.version,
      channel: metaParsed.data.channel,
      changelogMarkdown: metaParsed.data.changelogMarkdown,
      artifactName: cleanOriginal,
      artifactPath: storagePath,
      artifactType,
      sizeBytes,
      sha256,
      downloadCount: 0,
      publishedAt: now,
    })
    .run();

  db.insert(mediaAssets)
    .values({
      id: newId("med"),
      filename: cleanOriginal,
      storagePath,
      mimeType: file.type || "application/octet-stream",
      sizeBytes,
      sha256,
      uploadedAt: now,
    })
    .run();

  if (metaParsed.data.channel === "stable") {
    db.update(products)
      .set({ latestVersion: metaParsed.data.version, updatedAt: now })
      .where(eq(products.id, product.id))
      .run();
  }

  logAuditEvent({
    actorId: guard.admin.user.id,
    action: "RELEASE_UPLOAD",
    targetType: "release",
    targetId: releaseId,
    ipAddress: guard.ipAddress,
    metadata: {
      productSlug: product.slug,
      version: metaParsed.data.version,
      artifactName: cleanOriginal,
      sha256,
      sizeBytes,
    },
  });

  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath(`/products/${product.slug}`);
  revalidatePath("/changelog");

  return NextResponse.json({
    ok: true,
    release: {
      id: releaseId,
      version: metaParsed.data.version,
      artifactName: cleanOriginal,
      sizeBytes,
      sha256,
    },
  });
}

export async function DELETE(req: Request) {
  const guard = requireAdminApi(req);
  if (!guard.ok) return guard.response;

  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing release id" }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .select()
    .from(productReleases)
    .where(eq(productReleases.id, id))
    .get();
  if (!existing) {
    return NextResponse.json({ error: "Release not found" }, { status: 404 });
  }

  db.delete(productReleases).where(eq(productReleases.id, id)).run();

  logAuditEvent({
    actorId: guard.admin.user.id,
    action: "RELEASE_DELETE",
    targetType: "release",
    targetId: id,
    ipAddress: guard.ipAddress,
    metadata: { artifactName: existing.artifactName, version: existing.version },
  });

  revalidatePath("/products");
  revalidatePath("/changelog");

  return NextResponse.json({ ok: true });
}
