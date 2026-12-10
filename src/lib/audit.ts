import { getDb } from "@/db";
import { auditLogs } from "@/db/schema";
import { newId } from "./crypto";

export interface AuditInput {
  actorId: string | null;
  action: string;
  targetType: string;
  targetId: string;
  ipAddress: string;
  metadata?: Record<string, unknown>;
}

export function logAuditEvent(input: AuditInput): void {
  const db = getDb();
  db.insert(auditLogs)
    .values({
      id: newId("aud"),
      actorId: input.actorId,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      metadataJson: JSON.stringify(input.metadata ?? {}),
      ipAddress: input.ipAddress || "127.0.0.1",
      createdAt: Date.now(),
    })
    .run();
}
