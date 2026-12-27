import { z } from "zod";

export const MAX_MESSAGE_LENGTH = 2000;

export function sanitizeMessageBody(input: string) {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n?/g, "\n")
    .trim();
}

export const createMessageSchema = z.object({
  body: z.string().min(1).max(MAX_MESSAGE_LENGTH).transform(sanitizeMessageBody).refine((v) => v.length > 0, "Tsy mety ny hafatra"),
  clientNonce: z.string().min(8).max(80).regex(/^[a-zA-Z0-9_-]+$/).optional(),
});

export const createConversationSchema = z.object({
  partnerId: z.string().min(1).max(64).optional(),
  type: z.enum(["DIRECT", "SUPPORT"]).default("DIRECT"),
  titleMg: z.string().trim().max(120).optional(),
});

export const announcementSchema = z.object({
  titleMg: z.string().trim().min(2).max(120),
  body: z.string().min(1).max(MAX_MESSAGE_LENGTH).transform(sanitizeMessageBody).refine((v) => v.length > 0, "Tsy mety ny hafatra"),
  audience: z.enum(["ALL_USERS", "MANAGERS", "WATER_POINT"]).default("ALL_USERS"),
  waterPointId: z.string().min(1).max(64).optional(),
});

export function normalizeNonce(nonce: unknown): string | undefined {
  if (typeof nonce !== "string") return undefined;
  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(nonce)) return undefined;
  return nonce;
}
