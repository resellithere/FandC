"use client";

import React, { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SplitMarkdownEditor } from "@/components/admin/SplitMarkdownEditor";
import { CopyButton } from "@/components/layout/CopyButton";

interface ProductRecord {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  summary: string;
  heroMarkdown: string;
  status: "live" | "beta" | "in_progress";
  latestVersion: string;
  repoUrl: string;
  npmPackage: string;
  featured: boolean;
  sortOrder: number;
}

interface ReleaseRecord {
  id: string;
  version: string;
  channel: "stable" | "beta";
  changelogMarkdown: string;
  artifactName: string;
  artifactPath: string;
  artifactType: string;
  sizeBytes: number;
  sha256: string;
  downloadCount: number;
  publishedAt: number;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ProductEditorClient({
  initialProduct,
  initialReleases,
  isNew,
}: {
  initialProduct: ProductRecord;
  initialReleases: ReleaseRecord[];
  isNew: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = useState<ProductRecord>(initialProduct);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Release upload state
  const [relVersion, setRelVersion] = useState(initialProduct.latestVersion || "0.1.0");
  const [relChannel, setRelChannel] = useState<"stable" | "beta">("stable");
  const [relNotes, setRelNotes] = useState("");
  const [relFile, setRelFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleSave = useCallback(async () => {
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const endpoint = isNew
        ? "/api/admin/products"
        : `/api/admin/products/${form.id}`;
      const method = isNew ? "POST" : "PUT";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: form.slug,
          name: form.name,
          tagline: form.tagline,
          summary: form.summary,
          heroMarkdown: form.heroMarkdown,
          status: form.status,
          latestVersion: form.latestVersion,
          repoUrl: form.repoUrl,
          npmPackage: form.npmPackage,
          featured: form.featured,
          sortOrder: Number(form.sortOrder) || 0,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        id?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error || "Failed to save product");
        setSaving(false);
        return;
      }

      setNotice("Product saved and public pages revalidated.");
      setSaving(false);
      if (isNew && data.id) {
        router.push(`/admin/products/${data.id}`);
      } else {
        router.refresh();
      }
    } catch {
      setError("Network error while saving product.");
      setSaving(false);
    }
  }, [form, isNew, router]);

  async function handleUploadRelease(e: React.FormEvent) {
    e.preventDefault();
    if (!relFile) {
      setError("Select a .vsix, .tgz, .sh, or binary file first.");
      return;
    }
    setUploading(true);
    setError(null);
    setNotice(null);

    const fd = new FormData();
    fd.set("productId", form.id);
    fd.set("version", relVersion);
    fd.set("channel", relChannel);
    fd.set(
      "changelogMarkdown",
      relNotes.trim() || `Release ${relVersion} (${relFile.name})`
    );
    fd.set("file", relFile);

    try {
      const res = await fetch("/api/admin/releases", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        release?: { sha256: string; artifactName: string };
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Release upload failed");
        setUploading(false);
        return;
      }
      setNotice(
        `Uploaded ${data.release?.artifactName} · SHA-256: ${data.release?.sha256.slice(0, 16)}...`
      );
      setRelNotes("");
      setRelFile(null);
      setUploading(false);
      router.refresh();
    } catch {
      setError("Network error uploading release artifact.");
      setUploading(false);
    }
  }

  async function handleDeleteRelease(releaseId: string) {
    if (!window.confirm("Remove this release artifact record?")) return;
    const res = await fetch(`/api/admin/releases?id=${encodeURIComponent(releaseId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      router.refresh();
    }
  }

  async function handleDeleteProduct() {
    if (!window.confirm(`Delete product "${form.name}" and its releases?`)) return;
    const res = await fetch(`/api/admin/products/${form.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      router.push("/admin/products");
      router.refresh();
    }
  }

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <Link
            href="/admin/products"
            className="mono"
            style={{ fontSize: "12px", color: "var(--ink-muted)" }}
          >
            ← Back to Products
          </Link>
          <h1
            className="serif"
            style={{ margin: "6px 0 0", fontSize: "2rem", fontWeight: 400 }}
          >
            {isNew ? "Create FandC Product" : `Edit ${form.name}`}
          </h1>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          {!isNew ? (
            <button
              type="button"
              onClick={handleDeleteProduct}
              className="btn btn-sm btn-danger"
            >
              Delete
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="btn btn-sm btn-primary"
          >
            {saving ? "Saving..." : "Save Product (⌘S)"}
          </button>
        </div>
      </div>

      {error ? <div className="error-banner">{error}</div> : null}
      {notice ? <div className="ok-banner">{notice}</div> : null}

      <div className="surface-card" style={{ marginBottom: "24px" }}>
        <div className="dual-grid">
          <div className="form-group">
            <label className="form-label">Product Name</label>
            <input
              type="text"
              className="input-field"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="TERMINUS"
            />
          </div>

          <div className="form-group">
            <label className="form-label">URL Slug (/products/[slug])</label>
            <input
              type="text"
              className="input-field mono"
              value={form.slug}
              onChange={(e) =>
                setForm({
                  ...form,
                  slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
                })
              }
              placeholder="terminus"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="input-field"
              value={form.status}
              onChange={(e) =>
                setForm({
                  ...form,
                  status: e.target.value as ProductRecord["status"],
                })
              }
            >
              <option value="live">live</option>
              <option value="beta">beta</option>
              <option value="in_progress">in_progress</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Latest Version</label>
            <input
              type="text"
              className="input-field mono"
              value={form.latestVersion}
              onChange={(e) =>
                setForm({ ...form, latestVersion: e.target.value })
              }
              placeholder="0.6.0"
            />
          </div>

          <div className="form-group">
            <label className="form-label">GitHub Repository URL</label>
            <input
              type="url"
              className="input-field mono"
              value={form.repoUrl}
              onChange={(e) => setForm({ ...form, repoUrl: e.target.value })}
              placeholder="https://github.com/SairajMN/TERMINUS"
            />
          </div>

          <div className="form-group">
            <label className="form-label">npm / CLI Package Name</label>
            <input
              type="text"
              className="input-field mono"
              value={form.npmPackage}
              onChange={(e) => setForm({ ...form, npmPackage: e.target.value })}
              placeholder="terminus-agent"
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Tagline</label>
          <input
            type="text"
            className="input-field"
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            placeholder="The agentic workflow. Under your control."
          />
        </div>

        <div className="form-group">
          <label className="form-label">Summary</label>
          <textarea
            className="input-field"
            rows={3}
            value={form.summary}
            onChange={(e) => setForm({ ...form, summary: e.target.value })}
          />
        </div>

        <div style={{ display: "flex", gap: "20px", alignItems: "center" }}>
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "13.5px",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm({ ...form, featured: e.target.checked })}
            />
            <span>Feature on FandC Studio Homepage</span>
          </label>

          <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
            <span className="form-label">Sort Order:</span>
            <input
              type="number"
              className="input-field mono"
              style={{ width: "90px", minHeight: "36px", padding: "6px 10px" }}
              value={form.sortOrder}
              onChange={(e) =>
                setForm({ ...form, sortOrder: Number(e.target.value) || 0 })
              }
            />
          </div>
        </div>
      </div>

      <div style={{ marginBottom: "32px" }}>
        <div className="form-label" style={{ marginBottom: "8px" }}>
          Product Architecture &amp; Technical Overview (Markdown)
        </div>
        <SplitMarkdownEditor
          value={form.heroMarkdown}
          onChange={(heroMarkdown) => setForm({ ...form, heroMarkdown })}
          onSaveShortcut={handleSave}
          minHeight={420}
        />
      </div>

      {!isNew ? (
        <div className="surface-card">
          <div>
            <span className="card-eyebrow">SHA-256 Verified Distribution</span>
            <h2 className="card-title" style={{ marginTop: "4px" }}>
              Attach Release Binary (.vsix · .tgz · .sh)
            </h2>
          </div>

          <form
            onSubmit={handleUploadRelease}
            style={{
              padding: "18px",
              borderRadius: "var(--radius-sm)",
              border: "1px dashed var(--line-strong)",
              background: "var(--bg-paper)",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
            }}
          >
            <div className="dual-grid">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Release Version</label>
                <input
                  type="text"
                  required
                  className="input-field mono"
                  value={relVersion}
                  onChange={(e) => setRelVersion(e.target.value)}
                  placeholder="0.6.0"
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Channel</label>
                <select
                  className="input-field"
                  value={relChannel}
                  onChange={(e) =>
                    setRelChannel(e.target.value as "stable" | "beta")
                  }
                >
                  <option value="stable">stable</option>
                  <option value="beta">beta</option>
                </select>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                Binary File (.vsix, .tgz, .sh — SHA-256 &amp; byte size computed automatically)
              </label>
              <input
                type="file"
                required
                onChange={(e) => setRelFile(e.target.files?.[0] ?? null)}
                className="input-field"
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Release Notes (Markdown)</label>
              <textarea
                rows={3}
                className="input-field mono"
                value={relNotes}
                onChange={(e) => setRelNotes(e.target.value)}
                placeholder="### Highlights\n- Closed-loop Blue Team re-verification..."
              />
            </div>

            <div>
              <button
                type="submit"
                disabled={uploading}
                className="btn btn-copper"
              >
                {uploading
                  ? "Hashing & Publishing..."
                  : "Upload & Compute SHA-256"}
              </button>
            </div>
          </form>

          <div style={{ overflowX: "auto" }}>
            <table className="admin-table" style={{ margin: 0 }}>
              <thead>
                <tr>
                  <th>Artifact</th>
                  <th>Version</th>
                  <th>Size</th>
                  <th>SHA-256 Digest</th>
                  <th>Downloads</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {initialReleases.map((rel) => (
                  <tr key={rel.id}>
                    <td className="mono" style={{ fontSize: "12.5px" }}>
                      {rel.artifactName}
                    </td>
                    <td>
                      <span className={`badge badge-${rel.channel}`}>
                        v{rel.version} · {rel.channel}
                      </span>
                    </td>
                    <td className="mono" style={{ fontSize: "12px" }}>
                      {formatBytes(rel.sizeBytes)}
                    </td>
                    <td className="mono" style={{ fontSize: "11px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span>{rel.sha256.slice(0, 20)}…</span>
                        <CopyButton
                          value={rel.sha256}
                          label="Copy Hash"
                          className="toolbar-btn"
                        />
                      </div>
                    </td>
                    <td className="mono" style={{ fontSize: "12.5px" }}>
                      {rel.downloadCount}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <a
                          href={`/api/downloads/${rel.id}`}
                          className="toolbar-btn"
                        >
                          Download
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDeleteRelease(rel.id)}
                          className="toolbar-btn"
                          style={{ color: "var(--term-rust)" }}
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {initialReleases.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ color: "var(--ink-muted)" }}>
                      No release binaries uploaded yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
