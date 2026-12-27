import { assertMockAllowed, env } from "@/lib/env";
import { prisma } from "@/lib/prisma";

export type NotificationChannel = "SMS" | "WHATSAPP" | "PUSH" | "INTERNAL";
export type SendResult = { ok: boolean; messageId?: string; error?: string; target?: string };

export interface NotificationProvider {
  channel: NotificationChannel;
  send(target: string, message: string, metadata?: unknown): Promise<SendResult>;
}

export class MockSmsProvider implements NotificationProvider {
  channel = "SMS" as const;
  async send(target: string, message: string, metadata?: unknown) {
    await prisma.auditLog.create({
      data: {
        actorId: null,
        action: "MOCK_SMS",
        entityType: "NotificationLog",
        details: { target, message, metadata } as never,
      },
    });
    return { ok: true, messageId: `sms_${Date.now()}`, target };
  }
}

export class MockWhatsAppProvider implements NotificationProvider {
  channel = "WHATSAPP" as const;
  async send(target: string, message: string, metadata?: unknown) {
    await prisma.auditLog.create({
      data: { actorId: null, action: "MOCK_WHATSAPP", entityType: "NotificationLog", details: { target, message, metadata } as never },
    });
    return { ok: true, messageId: `wa_${Date.now()}`, target };
  }
}

export class MockPushProvider implements NotificationProvider {
  channel = "PUSH" as const;
  async send(target: string, message: string, metadata?: unknown) {
    await prisma.auditLog.create({
      data: { actorId: null, action: "MOCK_PUSH", entityType: "NotificationLog", details: { target, message, metadata } as never },
    });
    return { ok: true, messageId: `push_${Date.now()}`, target };
  }
}

assertMockAllowed(env.SMS_MODE, "SMS_MODE");
assertMockAllowed(env.WHATSAPP_MODE, "WHATSAPP_MODE");
assertMockAllowed(env.PUSH_MODE, "PUSH_MODE");

export const providers: Record<NotificationChannel, NotificationProvider> = {
  SMS: env.SMS_MODE === "mock" ? new MockSmsProvider() : { channel: "SMS", async send() { return { ok: false, error: "SMS live provider unavailable" }; } },
  WHATSAPP: env.WHATSAPP_MODE === "mock" ? new MockWhatsAppProvider() : { channel: "WHATSAPP", async send() { return { ok: false, error: "WhatsApp live provider unavailable" }; } },
  PUSH: env.PUSH_MODE === "mock" ? new MockPushProvider() : { channel: "PUSH", async send() { return { ok: false, error: "Push live provider unavailable" }; } },
  INTERNAL: { channel: "INTERNAL", async send() { return { ok: true }; } },
};
