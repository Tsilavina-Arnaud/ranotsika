import { redisCommand } from "@/lib/redis";

const ONLINE_PREFIX = "ranotsika:presence:online:";
const LAST_SEEN_PREFIX = "ranotsika:presence:lastseen:";
const ONLINE_TTL_SECONDS = 90;
const LAST_SEEN_TTL_SECONDS = 60 * 60 * 24 * 30;

export async function markUserOnline(userId: string) {
  await redisCommand((client) => client.set(`${ONLINE_PREFIX}${userId}`, "1", { EX: ONLINE_TTL_SECONDS }));
}

export async function markUserOffline(userId: string) {
  const now = new Date().toISOString();
  await redisCommand(async (client) => {
    await client.del(`${ONLINE_PREFIX}${userId}`);
    await client.set(`${LAST_SEEN_PREFIX}${userId}`, now, { EX: LAST_SEEN_TTL_SECONDS });
  });
  return now;
}

export async function getPresenceMap(userIds: string[]) {
  const unique = [...new Set(userIds)].filter(Boolean);
  if (unique.length === 0) return {};
  const values = await redisCommand((client) => client.mGet(unique.map((id) => `${ONLINE_PREFIX}${id}`)));
  const map: Record<string, boolean> = {};
  unique.forEach((id, index) => {
    map[id] = values?.[index] != null;
  });
  return map;
}

export async function getLastSeenMap(userIds: string[]) {
  const unique = [...new Set(userIds)].filter(Boolean);
  if (unique.length === 0) return {};
  const values = await redisCommand((client) => client.mGet(unique.map((id) => `${LAST_SEEN_PREFIX}${id}`)));
  const map: Record<string, string | null> = {};
  unique.forEach((id, index) => {
    map[id] = values?.[index] ?? null;
  });
  return map;
}
