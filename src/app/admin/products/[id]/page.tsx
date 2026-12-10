import React from "react";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { productReleases, products } from "@/db/schema";
import { ProductEditorClient } from "./ProductEditorClient";

export default async function AdminProductEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (id === "new") {
    return (
      <ProductEditorClient
        isNew
        initialProduct={{
          id: "new",
          slug: "",
          name: "",
          tagline: "",
          summary: "",
          heroMarkdown: "## Architecture Overview\n\nDescribe the core system boundaries and installation commands.",
          status: "in_progress",
          latestVersion: "0.1.0",
          repoUrl: "",
          npmPackage: "",
          featured: false,
          sortOrder: 10,
        }}
        initialReleases={[]}
      />
    );
  }

  const db = getDb();
  const product = db.select().from(products).where(eq(products.id, id)).get();
  if (!product) {
    notFound();
  }

  const releases = db
    .select()
    .from(productReleases)
    .where(eq(productReleases.productId, product.id))
    .orderBy(desc(productReleases.publishedAt))
    .all();

  return (
    <ProductEditorClient
      isNew={false}
      initialProduct={product}
      initialReleases={releases}
    />
  );
}
