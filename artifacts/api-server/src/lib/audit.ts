import { db, auditLogsTable } from "@workspace/db";
import { Request } from "express";

export async function createAuditLog(
  req: Request,
  action: string,
  resource: string,
  resourceId?: string | number,
  details?: string
): Promise<void> {
  try {
    await db.insert(auditLogsTable).values({
      userId: req.user?.id ?? null,
      userName: req.user?.fullName ?? null,
      userRole: req.user?.role ?? null,
      action,
      resource,
      resourceId: resourceId != null ? String(resourceId) : null,
      details: details ?? null,
      ipAddress: req.ip ?? null,
    });
  } catch {
    // silently fail — audit log should not block main operations
  }
}
