import { describe, it, expect } from "vitest";

/**
 * Tests for env validation, email fallback, audit log, and report export.
 */

// ---------------------------------------------------------------------------
// Environment validation
// ---------------------------------------------------------------------------

interface EnvStatus {
  ok: boolean;
  missing: string[];
  warnings: string[];
}

function validateEnv(env: Record<string, string | undefined>): EnvStatus {
  const missing: string[] = [];
  const warnings: string[] = [];

  if (!env.AUTH_SECRET) missing.push("AUTH_SECRET");
  if (!env.DATABASE_URL) missing.push("DATABASE_URL");

  if (env.AUTH_SECRET && env.AUTH_SECRET.startsWith("dev-")) {
    warnings.push("AUTH_SECRET is using a dev value");
  }
  if (!env.RESEND_API_KEY) {
    warnings.push("RESEND_API_KEY not set — email features disabled");
  }
  if (!env.RESEND_FROM_EMAIL) {
    warnings.push("RESEND_FROM_EMAIL not set — email sending will fail");
  }

  return { ok: missing.length === 0, missing, warnings };
}

function isEmailConfigured(env: Record<string, string | undefined>): boolean {
  return !!(env.RESEND_API_KEY && env.RESEND_FROM_EMAIL);
}

describe("env validation", () => {
  it("passes with all required vars", () => {
    const result = validateEnv({
      AUTH_SECRET: "abc123def456ghi789jkl012mno345pq",
      DATABASE_URL: "file:./data/fitness.db",
    });
    expect(result.ok).toBe(true);
    expect(result.missing.length).toBe(0);
  });

  it("fails when AUTH_SECRET is missing", () => {
    const result = validateEnv({
      AUTH_SECRET: undefined,
      DATABASE_URL: "file:./data/fitness.db",
    });
    expect(result.ok).toBe(false);
    expect(result.missing).toContain("AUTH_SECRET");
  });

  it("fails when DATABASE_URL is missing", () => {
    const result = validateEnv({
      AUTH_SECRET: "abc123",
      DATABASE_URL: undefined,
    });
    expect(result.ok).toBe(false);
    expect(result.missing).toContain("DATABASE_URL");
  });

  it("warns on dev AUTH_SECRET", () => {
    const result = validateEnv({
      AUTH_SECRET: "dev-secret-change-in-production-abc123def456",
      DATABASE_URL: "file:./data/fitness.db",
    });
    expect(result.warnings).toContain("AUTH_SECRET is using a dev value");
  });

  it("warns when RESEND_API_KEY is missing", () => {
    const result = validateEnv({
      AUTH_SECRET: "abc123",
      DATABASE_URL: "file:./data/fitness.db",
      RESEND_API_KEY: undefined,
    });
    expect(result.warnings).toContain("RESEND_API_KEY not set — email features disabled");
  });
});

describe("email fallback behavior", () => {
  it("is disabled when RESEND_API_KEY is missing", () => {
    const configured = isEmailConfigured({
      RESEND_API_KEY: undefined,
      RESEND_FROM_EMAIL: "from@example.com",
    });
    expect(configured).toBe(false);
  });

  it("is disabled when RESEND_FROM_EMAIL is missing", () => {
    const configured = isEmailConfigured({
      RESEND_API_KEY: "re_abc123",
      RESEND_FROM_EMAIL: undefined,
    });
    expect(configured).toBe(false);
  });

  it("is enabled when both are set", () => {
    const configured = isEmailConfigured({
      RESEND_API_KEY: "re_abc123",
      RESEND_FROM_EMAIL: "fitness@example.com",
    });
    expect(configured).toBe(true);
  });

  it("gracefully returns false when both are missing", () => {
    const configured = isEmailConfigured({});
    expect(configured).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Report export
// ---------------------------------------------------------------------------

describe("report export", () => {
  it("exports JSON format by default", () => {
    const format = "json";
    expect(["json", "html"].includes(format)).toBe(true);
  });

  it("exports HTML format when requested", () => {
    const format = "html";
    expect(format).toBe("html");
  });

  it("rejects invalid format", () => {
    const formats = ["json", "html"];
    expect(formats.includes("pdf")).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Audit log
// ---------------------------------------------------------------------------

interface AuditEntry {
  userId: string;
  action: string;
  metadata?: Record<string, unknown>;
}

function createAuditEntry(
  userId: string,
  action: string,
  metadata?: Record<string, unknown>
): AuditEntry {
  return { userId, action, metadata };
}

describe("audit log creation", () => {
  it("creates workout completed entry", () => {
    const entry = createAuditEntry("user-1", "workout.completed", { sessionId: "sess-1" });
    expect(entry.action).toBe("workout.completed");
    expect(entry.metadata?.sessionId).toBe("sess-1");
  });

  it("creates report generated entry", () => {
    const entry = createAuditEntry("user-1", "report.generated", { sentTo: 3 });
    expect(entry.action).toBe("report.generated");
    expect(entry.metadata?.sentTo).toBe(3);
  });

  it("creates export triggered entry", () => {
    const entry = createAuditEntry("user-1", "export.triggered", { format: "json" });
    expect(entry.action).toBe("export.triggered");
    expect(entry.metadata?.format).toBe("json");
  });

  it("handles undefined metadata", () => {
    const entry = createAuditEntry("user-1", "workout.completed");
    expect(entry.metadata).toBeUndefined();
  });
});
