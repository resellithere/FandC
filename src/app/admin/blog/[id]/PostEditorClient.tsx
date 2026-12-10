"use client";

import React, { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SplitMarkdownEditor } from "@/components/admin/SplitMarkdownEditor";

interface PostFormState {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  contentMarkdown: string;
  coverImage: string;
  category: "build-log" | "security" | "release" | "manifesto";
  tagsInput: string;
  status: "draft" | "published";
  pinned: boolean;
}

export function PostEditorClient({
  initialPost,
  isNew,
}: {
  initialPost: PostFormState;
  isNew: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = useState<PostFormState>(initialPost);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const savePost = useCallback(
    async (overrideStatus?: "draft" | "published") => {
      setSaving(true);
      setError(null);
      setNotice(null);

      const targetStatus = overrideStatus ?? form.status;
      const tags = form.tagsInput
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      try {
        const endpoint = isNew
          ? "/api/admin/posts"
          : `/api/admin/posts/${form.id}`;
        const method = isNew ? "POST" : "PUT";

        const res = await fetch(endpoint, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug: form.slug,
            title: form.title,
            excerpt: form.excerpt,
            contentMarkdown: form.contentMarkdown,
            coverImage: form.coverImage,
            category: form.category,
            tags,
            status: targetStatus,
            pinned: form.pinned,
          }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          id?: string;
          error?: string;
        };

        if (!res.ok || !data.ok) {
          setError(data.error || "Failed to save post");
          setSaving(false);
          return;
        }

        setForm((prev) => ({ ...prev, status: targetStatus }));
        setNotice(
          targetStatus === "published"
            ? "Published live to /blog and homepage."
            : "Saved as draft."
        );
        setSaving(false);

        if (isNew && data.id) {
          router.push(`/admin/blog/${data.id}`);
        } else {
          router.refresh();
        }
      } catch {
        setError("Network error while saving post.");
        setSaving(false);
      }
    },
    [form, isNew, router]
  );

  async function handleDelete() {
    if (!window.confirm(`Delete "${form.title}" permanently?`)) return;
    const res = await fetch(`/api/admin/posts/${form.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      router.push("/admin/blog");
      router.refresh();
    }
  }

  function handleTitleChange(title: string) {
    setForm((prev) => {
      const autoSlug =
        isNew && (!prev.slug || prev.slug === slugify(prev.title))
          ? slugify(title)
          : prev.slug;
      return { ...prev, title, slug: autoSlug };
    });
  }

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <Link
            href="/admin/blog"
            className="mono"
            style={{ fontSize: "12px", color: "var(--ink-muted)" }}
          >
            ← Back to Blog / Build Logs
          </Link>
          <h1
            className="serif"
            style={{ margin: "6px 0 0", fontSize: "2rem", fontWeight: 400 }}
          >
            {isNew ? "New Build Log" : form.title || "Edit Post"}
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
            onClick={() => savePost("draft")}
            disabled={saving}
            className="btn btn-sm btn-ghost"
          >
            Save Draft
          </button>

          <button
            type="button"
            onClick={() => savePost("published")}
            disabled={saving}
            className="btn btn-sm btn-copper"
          >
            {saving
              ? "Saving..."
              : form.status === "published"
                ? "Update Published (⌘S)"
                : "Publish Live"}
          </button>
        </div>
      </div>

      {error ? <div className="error-banner">{error}</div> : null}
      {notice ? <div className="ok-banner">{notice}</div> : null}

      <div className="surface-card" style={{ marginBottom: "22px" }}>
        <div className="dual-grid">
          <div className="form-group">
            <label className="form-label">Headline</label>
            <input
              type="text"
              className="input-field"
              value={form.title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="The start, with no ending"
            />
          </div>

          <div className="form-group">
            <label className="form-label">URL Slug (/blog/[slug])</label>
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
              placeholder="the-start-with-no-ending"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Category</label>
            <select
              className="input-field"
              value={form.category}
              onChange={(e) =>
                setForm({
                  ...form,
                  category: e.target.value as PostFormState["category"],
                })
              }
            >
              <option value="build-log">build-log</option>
              <option value="security">security</option>
              <option value="release">release</option>
              <option value="manifesto">manifesto</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Tags (comma-separated)</label>
            <input
              type="text"
              className="input-field mono"
              value={form.tagsInput}
              onChange={(e) => setForm({ ...form, tagsInput: e.target.value })}
              placeholder="fandc, terminus, security, sha256"
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Excerpt / Summary</label>
          <textarea
            rows={2}
            className="input-field"
            value={form.excerpt}
            onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
            placeholder="Concise summary displayed on cards and meta tags..."
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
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
              checked={form.pinned}
              onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
            />
            <span>Pin to top of /blog &amp; FandC Homepage</span>
          </label>

          <span className={`badge badge-${form.status}`}>
            Current status: {form.status}
          </span>
        </div>
      </div>

      <SplitMarkdownEditor
        value={form.contentMarkdown}
        onChange={(contentMarkdown) => setForm({ ...form, contentMarkdown })}
        onSaveShortcut={() => savePost()}
        minHeight={560}
      />
    </div>
  );
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}
