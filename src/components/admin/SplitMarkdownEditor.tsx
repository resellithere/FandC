"use client";

import React, { useEffect, useRef, useState } from "react";

export function SplitMarkdownEditor({
  value,
  onChange,
  onSaveShortcut,
  minHeight = 520,
}: {
  value: string;
  onChange: (next: string) => void;
  onSaveShortcut?: () => void;
  minHeight?: number;
}) {
  const [previewHtml, setPreviewHtml] = useState<string>("");
  const [rendering, setRendering] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    setRendering(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/admin/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ markdown: value }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { html?: string };
        if (!cancelled && typeof data.html === "string") {
          setPreviewHtml(data.html);
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [value]);

  useEffect(() => {
    if (!onSaveShortcut) return;
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        onSaveShortcut?.();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onSaveShortcut]);

  function insertSnippet(prefix: string, suffix = "") {
    const el = textareaRef.current;
    if (!el) {
      onChange(value + "\n" + prefix + suffix);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || "text";
    const next =
      value.slice(0, start) + prefix + selected + suffix + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + prefix.length + selected.length;
      el.setSelectionRange(cursor, cursor);
    });
  }

  return (
    <div className="studio-split">
      <div className="studio-pane" style={{ minHeight }}>
        <div className="studio-toolbar">
          <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => insertSnippet("\n## ", "\n")}
            >
              H2
            </button>
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => insertSnippet("\n### ", "\n")}
            >
              H3
            </button>
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => insertSnippet("**", "**")}
            >
              Bold
            </button>
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => insertSnippet("`", "`")}
            >
              Inline Code
            </button>
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => insertSnippet("\n```bash\n", "\n```\n")}
            >
              Code Block
            </button>
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => insertSnippet("\n> ", "\n")}
            >
              Callout
            </button>
            <button
              type="button"
              className="toolbar-btn"
              onClick={() =>
                insertSnippet(
                  "\n| Column | Value |\n| :--- | :--- |\n| ",
                  " | Info |\n"
                )
              }
            >
              Table
            </button>
            <button
              type="button"
              className="toolbar-btn"
              onClick={() => insertSnippet("[", "](https://)")}
            >
              Link
            </button>
          </div>
          <span
            className="mono"
            style={{ fontSize: "11px", color: "var(--ink-muted)" }}
          >
            Markdown · ⌘S Save
          </span>
        </div>

        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="studio-textarea"
          spellCheck={false}
          aria-label="Markdown source editor"
        />
      </div>

      <div className="studio-pane" style={{ minHeight }}>
        <div className="studio-toolbar">
          <span
            className="mono"
            style={{ fontSize: "11px", color: "var(--ink-secondary)" }}
          >
            Sanitized Live Preview (rehype-sanitize)
          </span>
          <span
            className="mono"
            style={{ fontSize: "11px", color: "var(--ink-muted)" }}
          >
            {rendering ? "Rendering..." : "Synced"}
          </span>
        </div>
        <div
          className="studio-preview prose"
          dangerouslySetInnerHTML={{ __html: previewHtml }}
        />
      </div>
    </div>
  );
}
