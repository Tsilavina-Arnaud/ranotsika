import { PrismaClient, SubscriptionPlanCode, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "toerana";
}

async function main() {
  const plans = [
    { code: SubscriptionPlanCode.FREE, nameMg: "Maimaim-poana", priceAriary: 0, monthlyQuota: 5, descriptionMg: "5 famandrihana isam-bolana.", durationDays: 30 },
    { code: SubscriptionPlanCode.PLUS, nameMg: "RANOTSIKA PLUS", priceAriary: 5000, monthlyQuota: 20, descriptionMg: "20 famandrihana isam-bolana.", durationDays: 30 },
    { code: SubscriptionPlanCode.UNLIMITED, nameMg: "RANOTSIKA UNLIMITED", priceAriary: 7000, monthlyQuota: null, descriptionMg: "Famandrihana tsy voafetra isam-bolana.", durationDays: 30 },
  ];

  for (const plan of plans) {
    await prisma.subscriptionPlan.upsert({
      where: { code: plan.code },
      update: { ...plan, isActive: true },
      create: plan,
    });
  }

  const adminPhone = "0340000000";
  const adminPass = await bcrypt.hash("Admin@12345", 12);
  const admin = await prisma.user.upsert({
    where: { phone: adminPhone },
    update: { fullName: "Super Admin RANOTSIKA (Demo)", role: UserRole.SUPER_ADMIN, isPhoneVerified: true, mustChangePassword: false, status: "ACTIVE" },
    create: {
      fullName: "Super Admin RANOTSIKA (Demo)",
      phone: adminPhone,
      passwordHash: adminPass,
      role: UserRole.SUPER_ADMIN,
      isPhoneVerified: true,
      region: "Analamanga",
      district: "Antananarivo Renivohitra",
      commune: "Antananarivo",
      fokontany: "Analakely",
      neighborhood: "Centre",
    },
  });

  const managerPhone = "0330000000";
  const managerPass = await bcrypt.hash("Manager@12345", 12);
  const manager = await prisma.user.upsert({
    where: { phone: managerPhone },
    update: { fullName: "Tompon'andraikitra (Demo)", role: UserRole.MANAGER, isPhoneVerified: true, status: "ACTIVE" },
    create: {
      fullName: "Tompon'andraikitra (Demo)",
      phone: managerPhone,
      passwordHash: managerPass,
      role: UserRole.MANAGER,
      isPhoneVerified: true,
      mustChangePassword: true,
      region: "Analamanga",
      district: "Ambohidratrimo",
      commune: "Ambohidratrimo",
      fokontany: "Ambohidratrimo",
      neighborhood: "Centre",
    },
  });

  const userPhone = "0320000000";
  const userPass = await bcrypt.hash("User@12345", 12);
  const user = await prisma.user.upsert({
    where: { phone: userPhone },
    update: { fullName: "Mpampiasa (Demo)", role: UserRole.USER, isPhoneVerified: true, mustChangePassword: false, status: "ACTIVE" },
    create: {
      fullName: "Mpampiasa (Demo)",
      phone: userPhone,
      passwordHash: userPass,
      role: UserRole.USER,
      isPhoneVerified: true,
      region: "Analamanga",
      district: "Ambohidratrimo",
      commune: "Ambohidratrimo",
      fokontany: "Ambohidratrimo",
      neighborhood: "Ambanimaso",
    },
  });

  const freePlan = await prisma.subscriptionPlan.findUnique({ where: { code: SubscriptionPlanCode.FREE } });
  if (freePlan) {
    const existing = await prisma.subscription.findFirst({ where: { userId: user.id, status: "ACTIVE" } });
    if (!existing) {
      const start = new Date();
      const end = new Date(start);
      end.setDate(end.getDate() + freePlan.durationDays);
      await prisma.subscription.create({
        data: {
          userId: user.id,
          planId: freePlan.id,
          status: "ACTIVE",
          startsAt: start,
          endsAt: end,
          remainingReservations: freePlan.monthlyQuota ?? 5,
        },
      });
    }
  }

  const waterPoints = [
    {
      name: "Toerana rano Ambohidratrimo (Demo)",
      description: "Toerana ohatra ho an'ny fitsapana. Tsy toerana tena izy.",
      address: "Ambohidratrimo Centre",
      region: "Analamanga",
      district: "Ambohidratrimo",
      commune: "Ambohidratrimo",
      fokontany: "Ambohidratrimo",
      neighborhood: "Centre",
      maxContainersPerPerson: 4,
      openingHours: "05:00 - 18:00",
      openingDays: "Alatsinainy - Asabotsy",
    },
    {
      name: "Toerana rano Analakely (Demo)",
      description: "Toerana ohatra faharoa ho an'ny fitsapana. Tsy toerana tena izy.",
      address: "Analakely, Antananarivo",
      region: "Analamanga",
      district: "Antananarivo Renivohitra",
      commune: "Antananarivo",
      fokontany: "Analakely",
      neighborhood: "Centre",
      maxContainersPerPerson: 3,
      openingHours: "06:00 - 17:00",
      openingDays: "Talata - Sabotsy",
    },
  ];

  const created = [];
  for (const data of waterPoints) {
    const point = await prisma.waterPoint.findFirst({ where: { name: data.name } });
    created.push(point ?? await prisma.waterPoint.create({ data: { ...data, slug: slugify(data.name), managerPhone: manager.phone, status: "ACTIVE" } }));
    if (point && !point.slug) await prisma.waterPoint.update({ where: { id: point.id }, data: { slug: slugify(point.name), managerPhone: manager.phone } });
    await prisma.waterPointManager.upsert({
      where: { userId_waterPointId: { userId: manager.id, waterPointId: created[created.length - 1].id } },
      update: {},
      create: { userId: manager.id, waterPointId: created[created.length - 1].id },
    });
  }

  await prisma.platformSetting.upsert({
    where: { key: "manual_payment_numbers" },
    update: {},
    create: { key: "manual_payment_numbers", value: { MVOLA: "038 80 979 59", AIRTEL_MONEY: "033 75 300 82", ORANGE_MONEY: null } },
  });

  await prisma.platformSetting.upsert({
    where: { key: "demo_notice" },
    update: { value: { text: "Angona ohatra ho an'ny fitsapana ihany. Tsy misy toerana na mpitantana tena izy voasoratra eto." } },
    create: { key: "demo_notice", value: { text: "Angona ohatra ho an'ny fitsapana ihany. Tsy misy toerana na mpitantana tena izy voasoratra eto." } },
  });

  console.log("Seed vita (demo).");
  console.log({ admin: admin.phone, manager: manager.phone, user: user.phone, waterPoints: created.length });
}

main().catch((error) => { console.error(error); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });
