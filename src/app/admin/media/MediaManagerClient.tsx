"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CopyButton } from "@/components/layout/CopyButton";

interface AssetRecord {
  id: string;
  filename: string;
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  uploadedAt: number;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MediaManagerClient({ assets }: { assets: AssetRecord[] }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError(null);
    setNotice(null);

    const fd = new FormData();
    fd.set("file", file);

    try {
      const res = await fetch("/api/admin/media", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        asset?: AssetRecord;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Upload failed");
        setUploading(false);
        return;
      }
      setNotice(
        `Uploaded ${data.asset?.filename} · SHA-256: ${data.asset?.sha256.slice(0, 18)}…`
      );
      setFile(null);
      setUploading(false);
      router.refresh();
    } catch {
      setError("Network error uploading file.");
      setUploading(false);
    }
  }

  async function handleDelete(id: string, filename: string) {
    if (!window.confirm(`Remove "${filename}" from media registry?`)) return;
    const res = await fetch(`/api/admin/media?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      router.refresh();
    }
  }

  return (
    <div>
      {error ? <div className="error-banner">{error}</div> : null}
      {notice ? <div className="ok-banner">{notice}</div> : null}

      <form
        onSubmit={handleUpload}
        className="surface-card"
        style={{ marginBottom: "24px" }}
      >
        <div>
          <span className="card-eyebrow">SHA-256 Vault</span>
          <h2 className="card-title" style={{ marginTop: "4px" }}>
            Upload Binary, Report, or Image Asset
          </h2>
          <p className="card-copy" style={{ marginTop: "4px" }}>
            Permitted types: <code>.vsix</code>, <code>.tgz</code>,{" "}
            <code>.sh</code>, <code>.sarif</code>, <code>.md</code>,{" "}
            <code>.png</code>, <code>.jpg</code>, <code>.webp</code>,{" "}
            <code>.pdf</code> (SVG/HTML blocked to prevent stored XSS).
          </p>
        </div>

        <div
          style={{
            display: "flex",
            gap: "12px",
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <input
            type="file"
            required
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="input-field"
            style={{ maxWidth: "420px" }}
          />
          <button
            type="submit"
            disabled={uploading || !file}
            className="btn btn-copper"
          >
            {uploading ? "Computing SHA-256..." : "Upload Asset"}
          </button>
        </div>
      </form>

      <div className="surface-card">
        <div style={{ overflowX: "auto" }}>
          <table className="admin-table" style={{ margin: 0 }}>
            <thead>
              <tr>
                <th>Filename &amp; Path</th>
                <th>Size</th>
                <th>SHA-256 Checksum</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {assets.map((asset) => (
                <tr key={asset.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{asset.filename}</div>
                    <div
                      className="mono"
                      style={{ fontSize: "11.5px", color: "var(--ink-muted)" }}
                    >
                      {asset.storagePath}
                    </div>
                  </td>
                  <td className="mono" style={{ fontSize: "12px", whiteSpace: "nowrap" }}>
                    {formatBytes(asset.sizeBytes)}
                  </td>
                  <td
                    className="mono"
                    style={{
                      fontSize: "11px",
                      color: "var(--ink-secondary)",
                      wordBreak: "break-all",
                    }}
                  >
                    {asset.sha256}
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      <CopyButton
                        value={asset.storagePath}
                        label="Copy URL"
                        className="toolbar-btn"
                      />
                      <CopyButton
                        value={asset.sha256}
                        label="Copy SHA-256"
                        className="toolbar-btn"
                      />
                      <button
                        type="button"
                        onClick={() => handleDelete(asset.id, asset.filename)}
                        className="toolbar-btn"
                        style={{ color: "var(--term-rust)" }}
                      >
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
