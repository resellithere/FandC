import React from "react";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs } from "@/db/schema";
import { getSiteSettings } from "@/lib/settings";
import { SettingsClient } from "./SettingsClient";

export default function AdminSettingsPage() {
  const settings = getSiteSettings();
  const db = getDb();
  const logs = db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(60)
    .all();

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <div className="section-eyebrow" style={{ marginBottom: "6px" }}>
            Governance &amp; Security
          </div>
          <h1
            className="serif"
            style={{ margin: 0, fontSize: "2rem", fontWeight: 400 }}
          >
            Settings &amp; Security Audit Ledger
          </h1>
        </div>
      </div>

      <SettingsClient initialSettings={settings} />

      <div className="surface-card">
        <div>
          <span className="card-eyebrow">Immutable Security Trail</span>
          <h2 className="card-title" style={{ marginTop: "4px" }}>
            Audit Logs ({logs.length} most recent events)
          </h2>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table className="admin-table" style={{ margin: 0 }}>
            <thead>
              <tr>
                <th>Time (UTC)</th>
                <th>Action</th>
                <th>Actor</th>
                <th>Target</th>
                <th>IP Address</th>
                <th>Metadata</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="mono" style={{ fontSize: "12px", whiteSpace: "nowrap" }}>
                    {new Date(log.createdAt)
                      .toISOString()
                      .replace("T", " ")
                      .slice(0, 19)}
                  </td>
                  <td>
                    <span className="badge">{log.action}</span>
                  </td>
                  <td className="mono" style={{ fontSize: "12px" }}>
                    {log.actorId || "unauthenticated"}
                  </td>
                  <td className="mono" style={{ fontSize: "12px" }}>
                    {log.targetType}:{log.targetId}
                  </td>
                  <td className="mono" style={{ fontSize: "12px" }}>
                    {log.ipAddress}
                  </td>
                  <td
                    className="mono"
                    style={{
                      fontSize: "11px",
                      color: "var(--ink-secondary)",
                      wordBreak: "break-all",
                    }}
                  >
                    {log.metadataJson}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
