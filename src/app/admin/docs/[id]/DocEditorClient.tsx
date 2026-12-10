"use client";

import React, { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SplitMarkdownEditor } from "@/components/admin/SplitMarkdownEditor";

interface DocFormState {
  id: string;
  productId: string;
  version: string;
  section: string;
  slug: string;
  title: string;
  contentMarkdown: string;
  sortOrder: number;
  status: "draft" | "published";
}

interface ProductOption {
  id: string;
  slug: string;
  name: string;
  latestVersion: string;
}

export function DocEditorClient({
  initialDoc,
  products,
  isNew,
}: {
  initialDoc: DocFormState;
  products: ProductOption[];
  isNew: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = useState<DocFormState>(initialDoc);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = useCallback(
    async (overrideStatus?: "draft" | "published") => {
      setSaving(true);
      setError(null);
      setNotice(null);

      const targetStatus = overrideStatus ?? form.status;

      try {
        const endpoint = isNew
          ? "/api/admin/docs"
          : `/api/admin/docs/${form.id}`;
        const method = isNew ? "POST" : "PUT";

        const res = await fetch(endpoint, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: form.productId,
            version: form.version,
            section: form.section,
            slug: form.slug,
            title: form.title,
            contentMarkdown: form.contentMarkdown,
            sortOrder: Number(form.sortOrder) || 0,
            status: targetStatus,
          }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          id?: string;
          error?: string;
        };

        if (!res.ok || !data.ok) {
          setError(data.error || "Failed to save doc page");
          setSaving(false);
          return;
        }

        setForm((prev) => ({ ...prev, status: targetStatus }));
        setNotice("Documentation page saved and live docs revalidated.");
        setSaving(false);

        if (isNew && data.id) {
          router.push(`/admin/docs/${data.id}`);
        } else {
          router.refresh();
        }
      } catch {
        setError("Network error while saving doc page.");
        setSaving(false);
      }
    },
    [form, isNew, router]
  );

  async function handleDelete() {
    if (!window.confirm(`Delete doc page "${form.title}"?`)) return;
    const res = await fetch(`/api/admin/docs/${form.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      router.push("/admin/docs");
      router.refresh();
    }
  }

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <Link
            href="/admin/docs"
            className="mono"
            style={{ fontSize: "12px", color: "var(--ink-muted)" }}
          >
            ← Back to Documentation Tree
          </Link>
          <h1
            className="serif"
            style={{ margin: "6px 0 0", fontSize: "2rem", fontWeight: 400 }}
          >
            {isNew ? "New Documentation Page" : form.title || "Edit Doc Page"}
          </h1>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          {!isNew ? (
            <button
              type="button"
              onClick={handleDelete}
              className="btn btn-sm btn-danger"
            >
              Delete
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => handleSave("draft")}
            disabled={saving}
            className="btn btn-sm btn-ghost"
          >
            Save Draft
          </button>

          <button
            type="button"
            onClick={() => handleSave("published")}
            disabled={saving}
            className="btn btn-sm btn-primary"
          >
            {saving ? "Saving..." : "Publish Doc (⌘S)"}
          </button>
        </div>
      </div>

      {error ? <div className="error-banner">{error}</div> : null}
      {notice ? <div className="ok-banner">{notice}</div> : null}

      <div className="surface-card" style={{ marginBottom: "22px" }}>
        <div className="dual-grid">
          <div className="form-group">
            <label className="form-label">Product</label>
            <select
              className="input-field"
              value={form.productId}
              onChange={(e) => {
                const p = products.find((x) => x.id === e.target.value);
                setForm({
                  ...form,
                  productId: e.target.value,
                  version: p?.latestVersion || form.version,
                });
              }}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Product Version</label>
            <input
              type="text"
              className="input-field mono"
              value={form.version}
              onChange={(e) => setForm({ ...form, version: e.target.value })}
              placeholder="0.6.0"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Sidebar Section</label>
            <input
              type="text"
              list="doc-sections-datalist"
              className="input-field"
              value={form.section}
              onChange={(e) => setForm({ ...form, section: e.target.value })}
              placeholder="Getting Started"
            />
            <datalist id="doc-sections-datalist">
              <option value="Getting Started" />
              <option value="CLI Reference" />
              <option value="Security v2" />
              <option value="IDE Extension" />
            </datalist>
          </div>

          <div className="form-group">
            <label className="form-label">Sort Order</label>
            <input
              type="number"
              className="input-field mono"
              value={form.sortOrder}
              onChange={(e) =>
                setForm({ ...form, sortOrder: Number(e.target.value) || 0 })
              }
            />
          </div>

          <div className="form-group">
            <label className="form-label">Page Title</label>
            <input
              type="text"
              className="input-field"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Quickstart & BYOK Setup"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Slug (supports nested e.g. cli/flags)</label>
            <input
              type="text"
              className="input-field mono"
              value={form.slug}
              onChange={(e) =>
                setForm({
                  ...form,
                  slug: e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9-/]/g, "-"),
                })
              }
              placeholder="quickstart"
            />
          </div>
        </div>
      </div>

      <SplitMarkdownEditor
        value={form.contentMarkdown}
        onChange={(contentMarkdown) => setForm({ ...form, contentMarkdown })}
        onSaveShortcut={() => handleSave()}
        minHeight={540}
      />
    </div>
  );
}
