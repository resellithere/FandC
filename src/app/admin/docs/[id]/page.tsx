import React from "react";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { docPages, products } from "@/db/schema";
import { DocEditorClient } from "./DocEditorClient";

export default async function AdminDocEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = getDb();

  const prods = db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      latestVersion: products.latestVersion,
    })
    .from(products)
    .orderBy(asc(products.sortOrder))
    .all();

  if (id === "new") {
    const defaultProd = prods[0];
    return (
      <DocEditorClient
        isNew
        products={prods}
        initialDoc={{
          id: "new",
          productId: defaultProd?.id ?? "",
          version: defaultProd?.latestVersion ?? "0.6.0",
          section: "Getting Started",
          slug: "",
          title: "",
          contentMarkdown:
            "## Overview\n\nDocument command syntax, invariants, and examples.\n",
          sortOrder: 70,
          status: "published",
        }}
      />
    );
  }

  const doc = db.select().from(docPages).where(eq(docPages.id, id)).get();
  if (!doc) {
    notFound();
  }

  return (
    <DocEditorClient
      isNew={false}
      products={prods}
      initialDoc={{
        id: doc.id,
        productId: doc.productId,
        version: doc.version,
        section: doc.section,
        slug: doc.slug,
        title: doc.title,
        contentMarkdown: doc.contentMarkdown,
        sortOrder: doc.sortOrder,
        status: doc.status,
      }}
    />
  );
}
