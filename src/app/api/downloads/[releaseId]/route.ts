import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { productReleases } from "@/db/schema";
import { sha256Hex } from "@/lib/crypto";
import { resolveArtifactOnDisk } from "@/lib/storage";

export async function GET(
  req: Request,
  context: { params: Promise<{ releaseId: string }> }
) {
  const { releaseId } = await context.params;
  if (!releaseId || releaseId.length > 80) {
    return NextResponse.json({ error: "Invalid release ID" }, { status: 400 });
  }

  const db = getDb();
  const release = db
    .select()
    .from(productReleases)
    .where(eq(productReleases.id, releaseId))
    .get();

  if (!release) {
    return NextResponse.json({ error: "Release not found" }, { status: 404 });
  }

  const resolvedPath = resolveArtifactOnDisk(release.artifactPath);

  if (!resolvedPath) {
    // Fallback on Vercel CDN if static /uploads/* was excluded from Lambda disk
    if (release.artifactPath.startsWith("/uploads/")) {
      db.update(productReleases)
        .set({
          downloadCount: sql`${productReleases.downloadCount} + 1`,
        })
        .where(eq(productReleases.id, release.id))
        .run();
      return NextResponse.redirect(new URL(release.artifactPath, req.url), 302);
    }
    return NextResponse.json(
      { error: "Artifact binary missing on disk" },
      { status: 404 }
    );
  }

  const buffer = fs.readFileSync(resolvedPath);
  const actualSha256 = sha256Hex(buffer);
  if (actualSha256 !== release.sha256) {
    return NextResponse.json(
      { error: "Artifact SHA-256 integrity mismatch; download blocked" },
      { status: 500 }
    );
  }

  db.update(productReleases)
    .set({
      downloadCount: sql`${productReleases.downloadCount} + 1`,
    })
    .where(eq(productReleases.id, release.id))
    .run();

  const safeFilename = path
    .basename(release.artifactName)
    .replace(/[^a-zA-Z0-9._-]/g, "_");

  const mimeMap: Record<string, string> = {
    vsix: "application/octet-stream",
    tgz: "application/gzip",
    script: "text/x-shellscript",
    binary: "application/octet-stream",
  };

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": mimeMap[release.artifactType] || "application/octet-stream",
      "Content-Length": String(buffer.byteLength),
      "Content-Disposition": `attachment; filename="${safeFilename}"`,
      "X-Checksum-Sha256": actualSha256,
      "Cache-Control": "private, no-store",
    },
  });
}
