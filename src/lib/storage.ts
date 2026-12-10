import fs from "node:fs";
import path from "node:path";

export function isVercelRuntime(): boolean {
  return process.env.VERCEL === "1" || Boolean(process.env.VERCEL_ENV);
}

export function getWritableUploadsDir(): string {
  const dir = isVercelRuntime()
    ? path.join("/tmp", "fandc-uploads")
    : path.resolve(process.cwd(), "public", "uploads");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function buildPublicUploadUrl(filename: string): string {
  return isVercelRuntime()
    ? `/api/uploads/${encodeURIComponent(filename)}`
    : `/uploads/${filename}`;
}

export function resolveArtifactOnDisk(artifactPath: string): string | null {
  const filename = path.basename(decodeURIComponent(artifactPath));
  if (!filename || filename === "." || filename === "..") {
    return null;
  }

  const candidates = [
    path.resolve(process.cwd(), "public", "uploads", filename),
    path.resolve("/tmp", "fandc-uploads", filename),
  ];

  for (const candidate of candidates) {
    const allowedRoot = candidate.startsWith("/tmp/")
      ? path.resolve("/tmp", "fandc-uploads")
      : path.resolve(process.cwd(), "public", "uploads");

    if (
      candidate.startsWith(allowedRoot + path.sep) &&
      fs.existsSync(candidate)
    ) {
      return candidate;
    }
  }

  return null;
}
