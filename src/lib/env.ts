import { z } from "zod";

const bool = z.enum(["true", "false"]).transform((v: "true" | "false") => v === "true");

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_ENV: z.enum(["development", "staging", "production"]).default("development"),
  DATABASE_URL: z.string().min(1).optional(),
  AUTH_SECRET: z.string().min(16).optional(),
  AUTH_COOKIE_NAME: z.string().default("ranotsika_session"),
  APP_TIMEZONE: z.string().default("Africa/Antananarivo"),
  REDIS_URL: z.string().optional(),
  NEXT_PUBLIC_REALTIME_URL: z.string().optional(),
  REALTIME_ONLY: bool.default(false),
  REALTIME_PORT: z.coerce.number().int().min(1).max(65535).default(4001),
  REALTIME_CORS_ORIGIN: z.string().optional(),
  PAYMENT_MODE: z.enum(["mock", "live"]).default("mock"),
  SMS_MODE: z.enum(["mock", "live"]).default("mock"),
  WHATSAPP_MODE: z.enum(["mock", "live"]).default("mock"),
  PUSH_MODE: z.enum(["mock", "live"]).default("mock"),
  PAYMENT_WEBHOOK_SECRET: z.string().min(16).optional(),
  WORKER_SECRET: z.string().min(16).optional(),
  OTP_DEV_EXPOSE: bool.default(false),
  SENTRY_DSN: z.string().optional(),
  TRUST_PROXY: bool.default(false),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const message = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
  throw new Error(`Invalid environment configuration: ${message}`);
}

export const env = parsed.data;

export function isProductionEnv() {
  return env.APP_ENV === "production" || env.NODE_ENV === "production";
}

function isProductionBuildPhase() {
  return process.env.NEXT_PHASE === "phase-production-build";
}

export function isProductionRuntime() {
  return env.APP_ENV === "production" || (env.NODE_ENV === "production" && !isProductionBuildPhase());
}

export function paymentWebhookSecret(): string {
  return env.PAYMENT_WEBHOOK_SECRET ?? (isProductionEnv() ? "" : "dev-webhook-local");
}

export function workerSecret(): string {
  return env.WORKER_SECRET ?? (isProductionEnv() ? "" : "dev-worker-local");
}

export function authSecret(): string {
  return env.AUTH_SECRET ?? (isProductionEnv() ? "" : "dev-auth-local");
}

function assertProductionSecrets() {
  if (!isProductionRuntime()) return;

  const missing: string[] = [];
  if (!env.AUTH_SECRET) missing.push("AUTH_SECRET");
  if (!env.PAYMENT_WEBHOOK_SECRET) missing.push("PAYMENT_WEBHOOK_SECRET");
  if (!env.WORKER_SECRET) missing.push("WORKER_SECRET");
  if (!env.DATABASE_URL) missing.push("DATABASE_URL");
  if (missing.length > 0) {
    throw new Error(`Missing required production secrets: ${missing.join(", ")}. Configuration refusée.`);
  }
  const mockProviders = [
    env.PAYMENT_MODE === "mock" ? "PAYMENT_MODE" : null,
    env.SMS_MODE === "mock" ? "SMS_MODE" : null,
    env.WHATSAPP_MODE === "mock" ? "WHATSAPP_MODE" : null,
    env.PUSH_MODE === "mock" ? "PUSH_MODE" : null,
  ].filter(Boolean);
  if (mockProviders.length > 0) {
    throw new Error(`Mock providers are not allowed in production: ${mockProviders.join(", ")}.`);
  }
}

assertProductionSecrets();

export function assertMockAllowed(mode: "mock" | "live", name: string) {
  if (mode === "mock" && isProductionRuntime()) {
    throw new Error(`${name} mock provider is not allowed in production`);
  }
}

export function assertSimulationAllowed() {
  if (isProductionRuntime()) {
    throw new Error("Simulation endpoints are disabled in production");
  }
}
