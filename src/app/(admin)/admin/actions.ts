"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { PaymentStatus, SubscriptionPlanCode, UserRole, AccountStatus, WaterPointStatus } from "@prisma/client";
import { z } from "zod";
import { audit, requireSuperAdmin } from "@/lib/admin";
import { hashPassword } from "@/lib/password";
import { mgPhoneRegex, normalizeMgPhone } from "@/lib/validation";
import { prisma } from "@/lib/prisma";

export type AdminActionState = { error?: string; success?: string };

const waterPointSchema = z.object({
  name: z.string().trim().min(2),
  description: z.string().trim().optional(),
  managerName: z.string().trim().min(2),
  managerPhone: z.string().trim().regex(mgPhoneRegex),
  managerPassword: z.string().min(8),
  address: z.string().trim().min(2),
  region: z.string().trim().min(1),
  district: z.string().trim().min(1),
  commune: z.string().trim().min(1),
  fokontany: z.string().trim().min(1),
  neighborhood: z.string().trim().min(1),
  latitude: z.string().trim().optional(),
  longitude: z.string().trim().optional(),
  maxContainersPerPerson: z.coerce.number().int().min(1).max(50),
  openingHours: z.string().trim().optional(),
  openingDays: z.string().trim().optional(),
  averageServiceMinutes: z.string().trim().optional(),
  gracePeriodMinutes: z.coerce.number().int().min(1).max(120),
});

const planCodes = ["FREE", "PLUS", "UNLIMITED"] as const;
const userRoles = ["USER", "MANAGER", "SUPER_ADMIN"] as const;
const accountStatuses = ["ACTIVE", "SUSPENDED"] as const;
const waterPointStatuses = ["ACTIVE", "TEMP_CLOSED", "SUSPENDED"] as const;

function slugify(value: string) {
  const base = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${base || "toerana-rano"}-${randomUUID().slice(0, 8)}`;
}

function revalidateAdmin(slug?: string) {
  const paths = [
    "/admin",
    "/admin/toerana-rano",
    "/admin/mpampiasa",
    "/admin/famandrihana",
    "/admin/fandoavana",
    "/admin/kaonty",
    "/admin/journal",
    "/toerana-fakana-rano",
    "/app",
    "/app/kaontiko",
    "/app/fampandrenesana",
    "/app/famandrihanako",
  ];
  paths.forEach((path) => revalidatePath(path));
  if (slug) revalidatePath(`/toerana-fakana-rano/${slug}`);
}

async function requireAdmin() {
  const admin = await requireSuperAdmin();
  if (admin.mustChangePassword) throw new Error("Hanova ny tenimiafinao aloha.");
  return admin;
}

export async function createWaterPointAction(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const parsed = waterPointSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Tsy mety ny angona." };

  const data = parsed.data;
  const managerPhone = normalizeMgPhone(data.managerPhone);
  if (!mgPhoneRegex.test(managerPhone)) return { error: "Laharan-telefaonan'ny tompon'andraikitra tsy mety." };

  const latitude = data.latitude ? Number(data.latitude) : null;
  const longitude = data.longitude ? Number(data.longitude) : null;
  const averageServiceMinutes = data.averageServiceMinutes ? Number(data.averageServiceMinutes) : null;
  if ((latitude !== null && !Number.isFinite(latitude)) || (longitude !== null && !Number.isFinite(longitude))) {
    return { error: "Tsy mety ny toerana amin'ny sarintany." };
  }
  if (averageServiceMinutes !== null && !Number.isFinite(averageServiceMinutes)) {
    return { error: "Tsy mety ny salan'isa ora fanompoana." };
  }

  try {
    const slug = slugify(data.name);
    await prisma.$transaction(async (tx) => {
      let manager = await tx.user.findUnique({ where: { phone: managerPhone } });
      if (!manager) {
        manager = await tx.user.create({
          data: {
            fullName: data.managerName,
            phone: managerPhone,
            passwordHash: await hashPassword(data.managerPassword),
            role: UserRole.MANAGER,
            status: AccountStatus.ACTIVE,
            isPhoneVerified: true,
            mustChangePassword: true,
            region: data.region,
            district: data.district,
            commune: data.commune,
            fokontany: data.fokontany,
            neighborhood: data.neighborhood,
          },
        });
      } else if (manager.role === UserRole.USER) {
        manager = await tx.user.update({
          where: { id: manager.id },
          data: { role: UserRole.MANAGER, status: AccountStatus.ACTIVE, mustChangePassword: true },
        });
      } else if (manager.role === UserRole.SUPER_ADMIN) {
        throw new Error("ADMIN_PHONE");
      }

      const point = await tx.waterPoint.create({
        data: {
          name: data.name,
          slug,
          description: data.description || null,
          managerPhone,
          address: data.address,
          region: data.region,
          district: data.district,
          commune: data.commune,
          fokontany: data.fokontany,
          neighborhood: data.neighborhood,
          latitude,
          longitude,
          maxContainersPerPerson: data.maxContainersPerPerson,
          openingHours: data.openingHours || null,
          openingDays: data.openingDays || null,
          averageServiceMinutes,
          gracePeriodMinutes: data.gracePeriodMinutes,
          status: WaterPointStatus.ACTIVE,
        },
      });

      await tx.waterPointManager.upsert({
        where: { userId_waterPointId: { userId: manager.id, waterPointId: point.id } },
        update: {},
        create: { userId: manager.id, waterPointId: point.id },
      });
      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: "CREATE_WATER_POINT",
          entityType: "WaterPoint",
          entityId: point.id,
          details: { name: point.name, slug, managerPhone } as never,
        },
      });
    });

    revalidateAdmin(slug);
    return { success: "Toerana rano voaforona." };
  } catch (error: unknown) {
    if (error instanceof Error && error.message === "ADMIN_PHONE") return { error: "Ity laharana ity dia an'ny mpitantana ambony." };
    return { error: "Tsy afaka namorona toerana rano." };
  }
}

export async function setWaterPointStatusAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") || "");
  const rawStatus = String(formData.get("status") || "");
  if (!id || !waterPointStatuses.includes(rawStatus as (typeof waterPointStatuses)[number])) return;

  const point = await prisma.waterPoint.update({
    where: { id },
    data: { status: rawStatus as WaterPointStatus },
    select: { slug: true },
  });
  await audit(admin.id, "UPDATE_WATER_POINT_STATUS", "WaterPoint", id, { status: rawStatus });
  revalidateAdmin(point.slug ?? undefined);
}

export async function assignManagerAction(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const waterPointId = String(formData.get("waterPointId") || "");
  const fullName = String(formData.get("managerName") || "").trim();
  const phone = normalizeMgPhone(String(formData.get("managerPhone") || ""));
  if (!waterPointId || fullName.length < 2) return { error: "Feno ny anarana sy ny toerana." };
  if (!mgPhoneRegex.test(phone)) return { error: "Laharan-telefaona tsy mety." };

  const point = await prisma.waterPoint.findUnique({ where: { id: waterPointId }, select: { name: true, slug: true, region: true, district: true, commune: true, fokontany: true, neighborhood: true } });
  if (!point) return { error: "Tsy hita ny toerana rano." };

  try {
    await prisma.$transaction(async (tx) => {
      let manager = await tx.user.findUnique({ where: { phone } });
      if (!manager) {
        manager = await tx.user.create({
          data: {
            fullName,
            phone,
            passwordHash: await hashPassword(randomUUID()),
            role: UserRole.MANAGER,
            status: AccountStatus.ACTIVE,
            isPhoneVerified: true,
            mustChangePassword: true,
            region: point.region,
            district: point.district,
            commune: point.commune,
            fokontany: point.fokontany,
            neighborhood: point.neighborhood,
          },
        });
      } else if (manager.role === UserRole.USER) {
        manager = await tx.user.update({
          where: { id: manager.id },
          data: { role: UserRole.MANAGER, status: AccountStatus.ACTIVE, mustChangePassword: true },
        });
      } else if (manager.role === UserRole.SUPER_ADMIN) {
        throw new Error("ADMIN_PHONE");
      }

      await tx.waterPointManager.upsert({
        where: { userId_waterPointId: { userId: manager.id, waterPointId } },
        update: {},
        create: { userId: manager.id, waterPointId },
      });
      await tx.notification.create({
        data: {
          userId: manager.id,
          type: "SYSTEM",
          titleMg: "Voatendry hitantana toerana",
          messageMg: `Voatendry hitantana ny ${point.name} ianao. Ovay ny tenimiafinao alohan'ny hidirana.`,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: "ASSIGN_MANAGER",
          entityType: "WaterPoint",
          entityId: waterPointId,
          details: { managerId: manager.id, managerPhone: phone } as never,
        },
      });
    });
    revalidateAdmin(point.slug ?? undefined);
    return { success: "Tompon'andraikitra voatendry." };
  } catch (error: unknown) {
    if (error instanceof Error && error.message === "ADMIN_PHONE") return { error: "Ity laharana ity dia an'ny mpitantana ambony." };
    return { error: "Tsy afaka nanendry tompon'andraikitra." };
  }
}

export async function setUserAccessAction(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId") || "");
  const role = String(formData.get("role") || "");
  const status = String(formData.get("status") || "");
  if (!userRoles.includes(role as (typeof userRoles)[number])) return { error: "Andraikitra tsy mety." };
  if (!accountStatuses.includes(status as (typeof accountStatuses)[number])) return { error: "Sata tsy mety." };
  if (userId === admin.id) return { error: "Tsy azo ovana ny kaontin'ny tenanao." };

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) return { error: "Tsy hita ny mpampiasa." };

  await prisma.user.update({
    where: { id: userId },
    data: { role: role as UserRole, status: status as AccountStatus },
  });
  await audit(admin.id, "UPDATE_USER_ACCESS", "User", userId, { from: { role: target.role, status: target.status }, to: { role, status } });
  revalidateAdmin();
  return { success: "Nohavaozina ny kaonty." };
}

export async function assignSubscriptionAction(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId") || "");
  const planCode = String(formData.get("planCode") || "");
  const months = Math.max(1, Math.min(24, Number(formData.get("months") || 1)));
  if (!planCodes.includes(planCode as (typeof planCodes)[number])) return { error: "Drafitra tsy mety." };

  const [plan, user] = await Promise.all([
    prisma.subscriptionPlan.findUnique({ where: { code: planCode as SubscriptionPlanCode } }),
    prisma.user.findUnique({ where: { id: userId } }),
  ]);
  if (!plan || !user) return { error: "Tsy hita ny drafitra na ny mpampiasa." };

  const startsAt = new Date();
  const endsAt = new Date(startsAt);
  endsAt.setDate(endsAt.getDate() + plan.durationDays * months);

  await prisma.$transaction(async (tx) => {
    await tx.subscription.updateMany({ where: { userId, status: "ACTIVE" }, data: { status: "CANCELED" } });
    const subscription = await tx.subscription.create({
      data: {
        userId,
        planId: plan.id,
        status: "ACTIVE",
        startsAt,
        endsAt,
        remainingReservations: plan.monthlyQuota ?? null,
        assignedById: admin.id,
        notes: `Nomen'ny mpitantana ambony (${months} volana)`,
      },
    });
    await tx.notification.create({
      data: {
        userId,
        type: "SYSTEM",
        titleMg: "Famandrihana vaovao",
        messageMg: `Nomena anao ny ${plan.nameMg}. Miasa hatramin'ny ${endsAt.toLocaleDateString("fr-MG")}.`,
        metadata: { subscriptionId: subscription.id, planCode },
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: "ASSIGN_SUBSCRIPTION",
        entityType: "Subscription",
        entityId: subscription.id,
        details: { userId, planCode, months } as never,
      },
    });
  });

  revalidateAdmin();
  return { success: "Famandrihana voatendry." };
}

export async function reviewPaymentAction(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const paymentId = String(formData.get("paymentId") || "");
  const decision = String(formData.get("decision") || "");
  if (!["CONFIRMED", "REJECTED"].includes(decision)) return { error: "Fanapahan-kevitra tsy mety." };

  const payment = await prisma.payment.findUnique({ where: { id: paymentId }, include: { plan: true, user: true } });
  if (!payment) return { error: "Tsy hita ny fandoavana." };
  if (payment.status !== PaymentStatus.PENDING && payment.status !== PaymentStatus.VERIFYING) {
    return { error: "Efa voamarina ity fandoavana ity." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: paymentId },
      data: {
        status: decision === "CONFIRMED" ? PaymentStatus.CONFIRMED : PaymentStatus.REJECTED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
        reviewNote: decision === "CONFIRMED" ? "Nankatoavin'ny mpitantana ambony" : "Nolavin'ny mpitantana ambony",
      },
    });

    if (decision === "CONFIRMED") {
      const startsAt = new Date();
      const endsAt = new Date(startsAt);
      endsAt.setDate(endsAt.getDate() + payment.plan.durationDays);
      await tx.subscription.updateMany({ where: { userId: payment.userId, status: "ACTIVE" }, data: { status: "CANCELED" } });
      const subscription = await tx.subscription.create({
        data: {
          userId: payment.userId,
          planId: payment.planId,
          status: "ACTIVE",
          startsAt,
          endsAt,
          remainingReservations: payment.plan.monthlyQuota ?? null,
          assignedById: admin.id,
          notes: `Fandoavana ${payment.externalReference || payment.id}`,
        },
      });
      await tx.payment.update({ where: { id: paymentId }, data: { subscriptionId: subscription.id } });
      await tx.notification.create({
        data: {
          userId: payment.userId,
          type: "PAYMENT_CONFIRMED",
          titleMg: "Voamarina ny fandoavana",
          messageMg: `Miasa ny ${payment.plan.nameMg}. Nohavaozina ny famandrihanao.`,
          metadata: { paymentId, subscriptionId: subscription.id },
        },
      });
    } else {
      await tx.notification.create({
        data: {
          userId: payment.userId,
          type: "PAYMENT_REJECTED",
          titleMg: "Nolavina ny fandoavana",
          messageMg: "Tsy voamarina ny porofo nalefanao. Azafady andramo indray.",
          metadata: { paymentId },
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: "REVIEW_PAYMENT",
        entityType: "Payment",
        entityId: paymentId,
        details: { decision, amountAriary: payment.amountAriary } as never,
      },
    });
  });

  revalidateAdmin();
  return { success: decision === "CONFIRMED" ? "Fandoavana voamarina." : "Fandoavana nolavina." };
}

function cleanPaymentNumber(value: string) {
  const digits = value.replace(/[\s-]/g, "");
  const normalized = normalizeMgPhone(digits);
  return mgPhoneRegex.test(normalized) ? normalized : null;
}

export async function updatePaymentNumbersAction(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const mvola = cleanPaymentNumber(String(formData.get("MVOLA") || ""));
  const airtel = cleanPaymentNumber(String(formData.get("AIRTEL_MONEY") || ""));
  const orangeRaw = String(formData.get("ORANGE_MONEY") || "").trim();
  const orange = orangeRaw ? cleanPaymentNumber(orangeRaw) : null;

  if (!mvola || !airtel || (orangeRaw && !orange)) return { error: "Laharan-telefaona tsy mety." };

  await prisma.platformSetting.upsert({
    where: { key: "manual_payment_numbers" },
    update: { value: { MVOLA: mvola, AIRTEL_MONEY: airtel, ORANGE_MONEY: orange } as never },
    create: { key: "manual_payment_numbers", value: { MVOLA: mvola, AIRTEL_MONEY: airtel, ORANGE_MONEY: orange } as never },
  });
  await audit(admin.id, "UPDATE_PAYMENT_NUMBERS", "PlatformSetting", "manual_payment_numbers", { MVOLA: mvola, AIRTEL_MONEY: airtel, ORANGE_MONEY: orange });
  revalidateAdmin();
  return { success: "Laharan'ny fandoavana nohavaozina." };
}

export async function updatePlatformTextAction(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const key = String(formData.get("key") || "");
  const text = String(formData.get("text") || "").trim();
  if (key !== "demo_notice") return { error: "Fikirakirana tsy azo ovana." };
  if (text.length > 500) return { error: "Lava loatra ny hafatra." };

  await prisma.platformSetting.upsert({
    where: { key },
    update: { value: { text } as never },
    create: { key, value: { text } as never },
  });
  await audit(admin.id, "UPDATE_PLATFORM_TEXT", "PlatformSetting", key, { text });
  revalidateAdmin();
  return { success: "Hafatra nohavaozina." };
}
