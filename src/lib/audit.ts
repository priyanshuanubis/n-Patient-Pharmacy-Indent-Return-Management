import crypto from "crypto";
import { prisma } from "./prisma";

export function generateSignatureHash(payload: string): string {
  return crypto.createHash("sha256").update(payload).digest("hex").slice(0, 16).toUpperCase();
}

export async function recordAuditLog(params: {
  entityType: "Indent" | "ReturnRequest" | "Medication" | "System";
  entityId: string;
  action: string;
  actorName: string;
  actorRole: "Ward Nurse" | "Pharmacist" | "Pharmacy Admin" | "System";
  ipAddress?: string;
  signatureHash?: string;
  metadata?: Record<string, unknown>;
}) {
  const metadataJson = JSON.stringify(params.metadata ?? {});
  const hash =
    params.signatureHash ??
    generateSignatureHash(
      `${params.entityType}:${params.entityId}:${params.action}:${params.actorName}:${Date.now()}`
    );

  return prisma.auditLog.create({
    data: {
      entityType: params.entityType,
      entityId: params.entityId,
      action: params.action,
      actorName: params.actorName,
      actorRole: params.actorRole,
      ipAddress: params.ipAddress ?? "10.24.18.42",
      signatureHash: hash,
      metadataJson,
    },
  });
}
