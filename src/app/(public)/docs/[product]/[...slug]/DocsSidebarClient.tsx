"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface SidebarDocItem {
  id: string;
  section: string;
  slug: string;
  title: string;
  searchSnippet: string;
}

interface ProductLinkOption {
  slug: string;
  name: string;
  firstDocSlug: string;
}

export function DocsSidebarClient({
  currentProductSlug,
  currentVersion,
  currentDocSlug,
  availableVersions,
  productOptions,
  docs,
}: {
  currentProductSlug: string;
  currentVersion: string;
  currentDocSlug: string;
  availableVersions: string[];
  productOptions: ProductLinkOption[];
  docs: SidebarDocItem[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.section.toLowerCase().includes(q) ||
        d.searchSnippet.toLowerCase().includes(q)
    );
  }, [docs, search]);

  const grouped = useMemo(() => {
    const map = new Map<string, SidebarDocItem[]>();
    for (const d of filteredDocs) {
      const arr = map.get(d.section) ?? [];
      arr.push(d);
      map.set(d.section, arr);
    }
    return Array.from(map.entries());
  }, [filteredDocs]);

  function handleVersionChange(nextVersion: string) {
    router.push(
      `/docs/${currentProductSlug}/${currentDocSlug}?v=${encodeURIComponent(nextVersion)}`
    );
  }

  function handleProductChange(nextProductSlug: string) {
    const opt = productOptions.find((p) => p.slug === nextProductSlug);
    if (opt) {
      router.push(`/docs/${opt.slug}/${opt.firstDocSlug}`);
    }
  }

  return (
    <aside className="docs-aside">
      <div style={{ display: "flex", gap: "8px" }}>
        {productOptions.length > 1 ? (
          <select
            aria-label="Select product"
            className="docs-search"
            value={currentProductSlug}
            onChange={(e) => handleProductChange(e.target.value)}
            style={{ flex: 1 }}
          >
            {productOptions.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
        ) : null}

        <select
          aria-label="Select documentation version"
          className="docs-search"
          value={currentVersion}
          onChange={(e) => handleVersionChange(e.target.value)}
          style={{ width: productOptions.length > 1 ? "104px" : "100%" }}
        >
          {availableVersions.map((ver) => (
            <option key={ver} value={ver}>
              v{ver}
            </option>
          ))}
        </select>
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Instant search docs..."
        className="docs-search"
        aria-label="Instant search documentation"
      />

      <nav className="docs-nav" aria-label="Documentation sections">
        {grouped.map(([section, items]) => (
          <React.Fragment key={section}>
            <div className="docs-nav-section">{section}</div>
            {items.map((item) => {
              const active = item.slug === currentDocSlug;
              return (
                <Link
                  key={item.id}
                  href={`/docs/${currentProductSlug}/${item.slug}?v=${encodeURIComponent(currentVersion)}`}
                  className={active ? "is-active" : ""}
                >
                  {item.title}
                </Link>
              );
            })}
          </React.Fragment>
        ))}

        {grouped.length === 0 ? (
          <div
            className="mono"
            style={{
              fontSize: "12px",
              color: "var(--ink-muted)",
              padding: "8px 10px",
            }}
          >
            No matching pages in v{currentVersion}.
          </div>
        ) : null}
      </nav>
    </aside>
  );
}
