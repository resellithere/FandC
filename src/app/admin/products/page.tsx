import React from "react";
import Link from "next/link";
import { asc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { productReleases, products } from "@/db/schema";

export default function AdminProductsPage() {
  const db = getDb();
  const list = db
    .select()
    .from(products)
    .orderBy(asc(products.sortOrder))
    .all();

  const statsMap = new Map<
    string,
    { releases: number; downloads: number }
  >();

  for (const p of list) {
    const agg = db
      .select({
        releases: sql<number>`count(*)`,
        downloads: sql<number>`coalesce(sum(${productReleases.downloadCount}), 0)`,
      })
      .from(productReleases)
      .where(eq(productReleases.productId, p.id))
      .get();
    statsMap.set(p.id, {
      releases: agg?.releases ?? 0,
      downloads: agg?.downloads ?? 0,
    });
  }

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <div className="section-eyebrow" style={{ marginBottom: "6px" }}>
            Catalog &amp; Binaries
          </div>
          <h1
            className="serif"
            style={{ margin: 0, fontSize: "2rem", fontWeight: 400 }}
          >
            Products &amp; Releases
          </h1>
        </div>
        <Link href="/admin/products/new" className="btn btn-sm btn-primary">
          + New FandC Product
        </Link>
      </div>

      <div className="dual-grid">
        {list.map((prod) => {
          const st = statsMap.get(prod.id) ?? { releases: 0, downloads: 0 };
          return (
            <div key={prod.id} className="surface-card">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                }}
              >
                <span className={`badge badge-${prod.status}`}>
                  {prod.status.replace("_", " ")}
                </span>
                <span className="mono" style={{ fontSize: "12px", color: "var(--ink-muted)" }}>
                  v{prod.latestVersion}
                </span>
              </div>

              <div>
                <h2 className="card-title">{prod.name}</h2>
                <p className="card-copy" style={{ marginTop: "6px" }}>
                  {prod.tagline}
                </p>
              </div>

              <div
                className="mono"
                style={{
                  fontSize: "12px",
                  color: "var(--ink-secondary)",
                  display: "flex",
                  gap: "16px",
                }}
              >
                <span>{st.releases} release artifacts</span>
                <span>{st.downloads} downloads</span>
              </div>

              <div
                style={{
                  display: "flex",
                  gap: "10px",
                  marginTop: "auto",
                  paddingTop: "8px",
                }}
              >
                <Link
                  href={`/admin/products/${prod.id}`}
                  className="btn btn-sm btn-primary"
                >
                  Manage &amp; Upload Binaries
                </Link>
                <Link
                  href={`/products/${prod.slug}`}
                  target="_blank"
                  className="btn btn-sm btn-ghost"
                >
                  Public Page ↗
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
