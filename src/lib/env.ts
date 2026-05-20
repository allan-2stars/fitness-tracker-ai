const REQUIRED = ["AUTH_SECRET", "DATABASE_URL"] as const;
const OPTIONAL = ["RESEND_API_KEY", "RESEND_FROM_EMAIL", "AUTH_GOOGLE_ID", "AUTH_APPLE_ID"] as const;

interface EnvStatus {
  ok: boolean;
  missing: string[];
  warnings: string[];
}

export function validateEnv(): EnvStatus {
  const missing: string[] = [];
  const warnings: string[] = [];

  for (const key of REQUIRED) {
    if (!process.env[key]) {
      missing.push(key);
    }
  }

  if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET === "dev-secret-change-in-production-abc123def456") {
    warnings.push("AUTH_SECRET is using a dev value — generate a real secret for production");
  }

  if (!process.env.RESEND_API_KEY) {
    warnings.push("RESEND_API_KEY not set — email features disabled");
  }
  if (!process.env.RESEND_FROM_EMAIL) {
    warnings.push("RESEND_FROM_EMAIL not set — email sending will fail");
  }

  return {
    ok: missing.length === 0,
    missing,
    warnings,
  };
}

export function isEmailConfigured(): boolean {
  return !!(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL);
}
