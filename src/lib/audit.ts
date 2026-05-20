import { prisma } from "@/lib/prisma";

export type AuditAction = "workout.completed" | "report.generated" | "export.triggered";

export async function logAudit(userId: string, action: AuditAction, metadata?: Record<string, unknown>): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        metadata: metadata ? JSON.stringify(metadata) : null,
      },
    });
  } catch (error) {
    console.error("Audit log failed (non-fatal):", error);
  }
}
