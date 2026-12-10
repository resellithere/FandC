import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { mediaAssets } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { newId, sha256Hex } from "@/lib/crypto";
import { buildPublicUploadUrl, getWritableUploadsDir } from "@/lib/storage";

const ALLOWED_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".avif",
  ".vsix",
  ".tgz",
  ".gz",
  ".sh",
  ".md",
  ".txt",
  ".json",
  ".sarif",
  ".pdf",
  ".zip",
]);

export async function GET(req: Request) {
  const guard = requireAdminApi(req);
  if (!guard.ok) return guard.response;

  const db = getDb();
  const assets = db
    .select()
    .from(mediaAssets)
    .orderBy(desc(mediaAssets.uploadedAt))
    .all();

  return NextResponse.json({ assets });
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

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "No file selected" }, { status: 400 });
  }

  if (file.size > 64 * 1024 * 1024) {
    return NextResponse.json({ error: "File exceeds 64 MB limit" }, { status: 413 });
  }

  const cleanOriginal = path
    .basename(file.name)
    .replace(/[^a-zA-Z0-9._-]/g, "_");
  const ext = path.extname(cleanOriginal).toLowerCase();

  // Block SVG/HTML uploads to prevent stored XSS via directly-opened uploaded files
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return NextResponse.json(
      {
        error: `Extension "${ext || "none"}" is not permitted. Allowed: ${Array.from(ALLOWED_EXTENSIONS).join(", ")}`,
      },
      { status: 400 }
    );
  }

  const uploadsDir = getWritableUploadsDir();

  const targetFilename = fs.existsSync(path.join(uploadsDir, cleanOriginal))
    ? `${Date.now()}-${cleanOriginal}`
    : cleanOriginal;

  const targetAbs = path.resolve(uploadsDir, targetFilename);
  if (!targetAbs.startsWith(uploadsDir + path.sep)) {
    return NextResponse.json({ error: "Invalid upload path" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const sha256 = sha256Hex(buffer);
  const sizeBytes = buffer.byteLength;
  fs.writeFileSync(targetAbs, buffer);

  const storagePath = buildPublicUploadUrl(targetFilename);
  const id = newId("med");
  const now = Date.now();

  const db = getDb();
  db.insert(mediaAssets)
    .values({
      id,
      filename: cleanOriginal,
      storagePath,
      mimeType: file.type || "application/octet-stream",
      sizeBytes,
      sha256,
      uploadedAt: now,
    })
    .run();

  logAuditEvent({
    actorId: guard.admin.user.id,
    action: "MEDIA_UPLOAD",
    targetType: "media",
    targetId: id,
    ipAddress: guard.ipAddress,
    metadata: { filename: cleanOriginal, sizeBytes, sha256 },
  });

  return NextResponse.json({
    ok: true,
    asset: {
      id,
      filename: cleanOriginal,
      storagePath,
      sizeBytes,
      sha256,
      uploadedAt: now,
    },
  });
}

export async function DELETE(req: Request) {
  const guard = requireAdminApi(req);
  if (!guard.ok) return guard.response;

  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing media asset id" }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .select()
    .from(mediaAssets)
    .where(eq(mediaAssets.id, id))
    .get();
  if (!existing) {
    return NextResponse.json({ error: "Asset not found" }, { status: 404 });
  }

  db.delete(mediaAssets).where(eq(mediaAssets.id, id)).run();

  logAuditEvent({
    actorId: guard.admin.user.id,
    action: "MEDIA_DELETE",
    targetType: "media",
    targetId: id,
    ipAddress: guard.ipAddress,
    metadata: { filename: existing.filename },
  });

  return NextResponse.json({ ok: true });
}
