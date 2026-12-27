import { prisma } from "../src/lib/prisma";

const CODE_WITH_CONTEXT = /((?:kaody|code)\s*(?:fanamarinanao|fanamarana)?\s*:\s*)(\d{6})/gi;

function scrub(text: string): string {
  return text.replace(CODE_WITH_CONTEXT, "$1kaody voaforona eo amin'ny hetsika");
}

async function main() {
  const notifications = await prisma.notification.findMany({
    where: {
      OR: [{ messageMg: { contains: "kaody" } }, { titleMg: { contains: "kaody" } }],
    },
    select: { id: true, messageMg: true, titleMg: true },
  });

  let notificationUpdates = 0;
  for (const notification of notifications) {
    const messageMg = scrub(notification.messageMg);
    const titleMg = scrub(notification.titleMg);
    if (messageMg === notification.messageMg && titleMg === notification.titleMg) continue;
    await prisma.notification.update({
      where: { id: notification.id },
      data: { messageMg, titleMg },
    });
    notificationUpdates += 1;
  }

  const outboxes = await prisma.notificationOutbox.findMany({
    where: { payload: { not: {} } },
    select: { id: true, payload: true },
  });

  let outboxUpdates = 0;
  for (const job of outboxes) {
    const payload = job.payload as Record<string, unknown> | null;
    if (!payload || typeof payload !== "object") continue;
    const messageMg = typeof payload.messageMg === "string" ? scrub(payload.messageMg) : null;
    const titleMg = typeof payload.titleMg === "string" ? scrub(payload.titleMg) : null;
    if (messageMg === payload.messageMg && titleMg === payload.titleMg) continue;
    await prisma.notificationOutbox.update({
      where: { id: job.id },
      data: { payload: { ...payload, ...(messageMg ? { messageMg } : {}), ...(titleMg ? { titleMg } : {}) } as never },
    });
    outboxUpdates += 1;
  }

  console.log(`Migration OTP vaovao: ${notificationUpdates} notification ary ${outboxUpdates} outbox voaovao.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });