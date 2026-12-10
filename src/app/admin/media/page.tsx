import React from "react";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { mediaAssets } from "@/db/schema";
import { MediaManagerClient } from "./MediaManagerClient";

export default function AdminMediaPage() {
  const db = getDb();
  const assets = db
    .select()
    .from(mediaAssets)
    .orderBy(desc(mediaAssets.uploadedAt))
    .all();

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <div className="section-eyebrow" style={{ marginBottom: "6px" }}>
            Artifacts &amp; Assets
          </div>
          <h1
            className="serif"
            style={{ margin: 0, fontSize: "2rem", fontWeight: 400 }}
          >
            Media &amp; Binary Vault
          </h1>
        </div>
      </div>

      <MediaManagerClient assets={assets} />
    </div>
  );
}
