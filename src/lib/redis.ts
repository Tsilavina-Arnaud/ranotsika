import { createClient, type RedisClientType } from "redis";
import { env } from "@/lib/env";
import { log } from "@/lib/logger";

const CONNECT_TIMEOUT_MS = 1000;
const COMMAND_TIMEOUT_MS = 1500;
const globalForRedis = globalThis as unknown as { redis?: RedisClientType; redisConnect?: Promise<RedisClientType | null> };

export function hasRedis() {
  return Boolean(env.REDIS_URL);
}

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<T>((resolve) => {
    timer = setTimeout(() => resolve(fallback), ms);
    if (typeof timer === "object" && "unref" in timer) timer.unref();
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

export async function getRedis(): Promise<RedisClientType | null> {
  if (!env.REDIS_URL) return null;
  if (globalForRedis.redis?.isOpen) return globalForRedis.redis;
  if (globalForRedis.redisConnect) return globalForRedis.redisConnect;

  const client = createClient({
    url: env.REDIS_URL,
    socket: {
      connectTimeout: CONNECT_TIMEOUT_MS,
      reconnectStrategy: (retries) => (retries >= 1 ? new Error("Redis unavailable") : 50),
    },
  });
  client.on("error", (error) => {
    if (error.message && env.NODE_ENV !== "test") {
      log("warn", "redis_client_error", { message: error.message.slice(0, 200) });
    }
  });

  globalForRedis.redisConnect = withTimeout<RedisClientType | null>(
    client.connect().then(() => {
      globalForRedis.redis = client as RedisClientType;
      return globalForRedis.redis;
    }),
    CONNECT_TIMEOUT_MS * 2,
    null,
  )
    .catch((error) => {
      log("error", "redis_connection_failed", { message: error instanceof Error ? error.message.slice(0, 200) : "unknown" });
      return null;
    })
    .then(async (connected) => {
      if (connected) return connected;
      await client.disconnect().catch(() => {});
      return null;
    })
    .finally(() => {
      globalForRedis.redisConnect = undefined;
    });

  return globalForRedis.redisConnect;
}

export async function redisCommand<T>(fn: (client: RedisClientType) => Promise<T>): Promise<T | null> {
  const client = await getRedis();
  if (!client) return null;
  try {
    return await withTimeout<T | null>(fn(client), COMMAND_TIMEOUT_MS, null);
  } catch (error) {
    log("error", "redis_command_failed", { message: error instanceof Error ? error.message.slice(0, 200) : "unknown" });
    return null;
  }
}

export async function deleteRateLimitKeys(prefixes: string[], maxKeys = 100): Promise<number> {
  const matched = await redisCommand(async (client) => {
    const keys: string[] = [];
    for await (const key of client.scanIterator({ MATCH: "rl:*", COUNT: 100 })) {
      if (prefixes.some((prefix) => key.startsWith(prefix))) keys.push(key);
      if (keys.length >= maxKeys) break;
    }
    return keys;
  });
  if (!matched || matched.length === 0) return 0;
  return (await redisCommand((client) => client.del(matched))) ?? 0;
}
