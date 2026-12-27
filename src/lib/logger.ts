import { env } from "@/lib/env";

export function log(level: "info" | "warn" | "error", message: string, context?: unknown) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    env: env.APP_ENV,
    message,
    ...(context ? { context } : {}),
  };
  const line = JSON.stringify(entry);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}
