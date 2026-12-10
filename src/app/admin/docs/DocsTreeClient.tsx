"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface DocItem {
  id: string;
  productId: string;
  version: string;
  section: string;
  slug: string;
  title: string;
  sortOrder: number;
  status: "draft" | "published";
  updatedAt: number;
}

interface ProductSummary {
  id: string;
  slug: string;
  name: string;
  latestVersion: string;
}

export function DocsTreeClient({
  products,
  docs,
}: {
  products: ProductSummary[];
  docs: DocItem[];
}) {
  const router = useRouter();
  const [selectedProduct, setSelectedProduct] = useState<string>(
    products[0]?.id ?? ""
  );
  const [reordering, setReordering] = useState(false);

  const productObj = products.find((p) => p.id === selectedProduct);
  const filtered = docs
    .filter((d) => !selectedProduct || d.productId === selectedProduct)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  async function moveDoc(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= filtered.length) return;
    const current = filtered[index];
    const swap = filtered[targetIndex];
    if (!current || !swap) return;

    setReordering(true);
    const nextCurrentOrder =
      swap.sortOrder === current.sortOrder
        ? current.sortOrder + direction * 5
        : swap.sortOrder;
    const nextSwapOrder = current.sortOrder;

    await fetch("/api/admin/docs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [
          { id: current.id, sortOrder: nextCurrentOrder },
          { id: swap.id, sortOrder: nextSwapOrder },
        ],
      }),
    }).catch(() => null);

    setReordering(false);
    router.refresh();
  }

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "18px",
        }}
      >
        <div className="chip-row">
          {products.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedProduct(p.id)}
              className={`chip${selectedProduct === p.id ? " is-active" : ""}`}
            >
              {p.name} (v{p.latestVersion})
            </button>
          ))}
        </div>
        <span className="mono" style={{ fontSize: "12px", color: "var(--ink-muted)" }}>
          {filtered.length} pages
        </span>
      </div>

      <div className="surface-card">
        <div style={{ overflowX: "auto" }}>
          <table className="admin-table" style={{ margin: 0 }}>
            <thead>
              <tr>
                <th>Order</th>
                <th>Version</th>
                <th>Section</th>
                <th>Title &amp; Route</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((doc, idx) => (
                <tr key={doc.id}>
                  <td className="mono" style={{ fontSize: "12px", whiteSpace: "nowrap" }}>
                    <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                      <span>#{doc.sortOrder}</span>
                      <button
                        type="button"
                        disabled={reordering || idx === 0}
                        onClick={() => moveDoc(idx, -1)}
                        className="toolbar-btn"
                        title="Move up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={reordering || idx === filtered.length - 1}
                        onClick={() => moveDoc(idx, 1)}
                        className="toolbar-btn"
                        title="Move down"
                      >
                        ↓
                      </button>
                    </div>
                  </td>
                  <td className="mono" style={{ fontSize: "12px" }}>
                    v{doc.version}
                  </td>
                  <td>
                    <span className="badge">{doc.section}</span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{doc.title}</div>
                    <div
                      className="mono"
                      style={{ fontSize: "11.5px", color: "var(--ink-muted)" }}
                    >
                      /docs/{productObj?.slug ?? "product"}/{doc.slug}?v={doc.version}
                    </div>
                  </td>
                  <td>
                    <span className={`badge badge-${doc.status}`}>
                      {doc.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <Link
                        href={`/admin/docs/${doc.id}`}
                        className="toolbar-btn"
                      >
                        Edit
                      </Link>
                      {doc.status === "published" && productObj ? (
                        <Link
                          href={`/docs/${productObj.slug}/${doc.slug}?v=${encodeURIComponent(doc.version)}`}
                          target="_blank"
                          className="toolbar-btn"
                        >
                          View ↗
                        </Link>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ color: "var(--ink-muted)" }}>
                    No documentation pages for this product yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
