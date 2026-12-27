import { PrismaClient, SubscriptionPlanCode, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { env } from "../src/lib/env";

const prisma = new PrismaClient();

const DEMO_PASSWORDS = {
  admin: "Admin@12345",
  manager: "Manager@12345",
  user: "User@12345",
} as const;

function demoPassword(name: keyof typeof DEMO_PASSWORDS): string {
  const value = process.env[`DEMO_${name.toUpperCase()}_PASSWORD`];
  if (env.APP_ENV === "production" && !value) {
    throw new Error(`Missing DEMO_${name.toUpperCase()}_PASSWORD; refusing to seed known passwords in production.`);
  }
  return value ?? DEMO_PASSWORDS[name];
}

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
    { code: SubscriptionPlanCode.PLUS, nameMg: "RANOTSIKA 20", priceAriary: 2000, monthlyQuota: 20, descriptionMg: "20 famandrihana, tsy misy fetr'andro.", durationDays: null },
    { code: SubscriptionPlanCode.UNLIMITED, nameMg: "RANOTSIKA 30", priceAriary: 3000, monthlyQuota: 30, descriptionMg: "30 famandrihana, tsy misy fetr'andro.", durationDays: null },
  ];

  for (const plan of plans) {
    await prisma.subscriptionPlan.upsert({
      where: { code: plan.code },
      update: { ...plan, isActive: true },
      create: plan,
    });
  }

  const adminPhone = "0340000000";
  const adminPass = await bcrypt.hash(demoPassword("admin"), 12);
  const admin = await prisma.user.upsert({
    where: { phone: adminPhone },
    update: { fullName: "Super Admin RANOTSIKA", passwordHash: adminPass, role: UserRole.SUPER_ADMIN, isPhoneVerified: true, mustChangePassword: false, status: "ACTIVE" },
    create: {
      fullName: "Super Admin RANOTSIKA",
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
  const managerPass = await bcrypt.hash(demoPassword("manager"), 12);
  const manager = await prisma.user.upsert({
    where: { phone: managerPhone },
    update: { fullName: "Tompon'andraikitra", passwordHash: managerPass, role: UserRole.MANAGER, isPhoneVerified: true, status: "ACTIVE" },
    create: {
      fullName: "Tompon'andraikitra",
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
  const userPass = await bcrypt.hash(demoPassword("user"), 12);
  const user = await prisma.user.upsert({
    where: { phone: userPhone },
    update: { fullName: "Mpampiasa", passwordHash: userPass, role: UserRole.USER, isPhoneVerified: true, mustChangePassword: false, status: "ACTIVE" },
    create: {
      fullName: "Mpampiasa",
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

  const extraUsers = [
    { fullName: "Rakotomalala Hery", phone: "0321000001", fokontany: "Ambohidratrimo", neighborhood: "Ambanimaso" },
    { fullName: "Andrianina Miora", phone: "0321000002", fokontany: "Ambohidratrimo", neighborhood: "Centre" },
    { fullName: "Rasoazanany Noro", phone: "0321000003", fokontany: "Ambohidratrimo", neighborhood: "Tsaramasoandro" },
    { fullName: "Ratsimbazafy Tiana", phone: "0321000004", fokontany: "Ambohidratrimo", neighborhood: "Ambanimaso" },
    { fullName: "Raharimanana Lova", phone: "0321000005", fokontany: "Ambohidratrimo", neighborhood: "Centre" },
    { fullName: "Ravelomanana Fitiavana", phone: "0321000006", fokontany: "Analakely", neighborhood: "Centre" },
    { fullName: "Rakotonirina Soa", phone: "0321000007", fokontany: "Analakely", neighborhood: "Centre" },
    { fullName: "Ramaroson Mamy", phone: "0321000008", fokontany: "Analakely", neighborhood: "Ambohijatovo" },
    { fullName: "Andriamihaja Zara", phone: "0321000009", fokontany: "Ambohidratrimo", neighborhood: "Tsaramasoandro" },
    { fullName: "Randrianasolo Bema", phone: "0321000010", fokontany: "Analakely", neighborhood: "Ambohijatovo" },
  ];
  for (const item of extraUsers) {
    await prisma.user.upsert({
      where: { phone: item.phone },
      update: { fullName: item.fullName, passwordHash: userPass, role: UserRole.USER, status: "ACTIVE", isPhoneVerified: true, mustChangePassword: false, fokontany: item.fokontany, neighborhood: item.neighborhood },
      create: {
        fullName: item.fullName,
        phone: item.phone,
        passwordHash: userPass,
        role: UserRole.USER,
        status: "ACTIVE",
        isPhoneVerified: true,
        mustChangePassword: false,
        region: "Analamanga",
        district: item.fokontany === "Analakely" ? "Antananarivo Renivohitra" : "Ambohidratrimo",
        commune: item.fokontany === "Analakely" ? "Antananarivo" : "Ambohidratrimo",
        fokontany: item.fokontany,
        neighborhood: item.neighborhood,
      },
    });
  }

  const freePlan = await prisma.subscriptionPlan.findUnique({ where: { code: SubscriptionPlanCode.FREE } });
  if (freePlan) {
    const existing = await prisma.subscription.findFirst({ where: { userId: user.id, status: "ACTIVE" } });
    if (!existing) {
      const start = new Date();
      const end = new Date(start);
      end.setDate(end.getDate() + (freePlan.durationDays ?? 30));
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
      name: "Toerana rano Ambohidratrimo",
      description: "Toerana fakana rano ao Ambohidratrimo Centre.",
      kind: "WATER_POINT" as const,
      address: "Ambohidratrimo Centre",
      region: "Analamanga",
      district: "Ambohidratrimo",
      commune: "Ambohidratrimo",
      fokontany: "Ambohidratrimo",
      neighborhood: "Centre",
      latitude: -18.8325,
      longitude: 47.4362,
      maxContainersPerPerson: 4,
      openingHours: "05:00 - 18:00",
      openingDays: "Alatsinainy - Asabotsy",
    },
    {
      name: "Pompe Analakely",
      description: "Pompe rano ao Analakely, Antananarivo.",
      kind: "PUMP" as const,
      address: "Analakely, Antananarivo",
      region: "Analamanga",
      district: "Antananarivo Renivohitra",
      commune: "Antananarivo",
      fokontany: "Analakely",
      neighborhood: "Centre",
      latitude: -18.9102,
      longitude: 47.5256,
      maxContainersPerPerson: 3,
      openingHours: "06:00 - 17:00",
      openingDays: "Talata - Sabotsy",
    },
  ];

  const created = [];
  for (const data of waterPoints) {
    const point = await prisma.waterPoint.findFirst({ where: { name: data.name } });
    const saved = point
      ? await prisma.waterPoint.update({ where: { id: point.id }, data: { ...data, slug: point.slug ?? slugify(data.name), managerPhone: manager.phone } })
      : await prisma.waterPoint.create({ data: { ...data, slug: slugify(data.name), managerPhone: manager.phone, status: "ACTIVE" } });
    created.push(saved);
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

  console.log("Seed vita.");
  console.log({ admin: admin.phone, manager: manager.phone, user: user.phone, waterPoints: created.length });
}

main().catch((error) => { console.error(error); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });
