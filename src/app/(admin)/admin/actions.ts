"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { Prisma, PaymentStatus, SubscriptionPlanCode, UserRole, AccountStatus, WaterPointStatus } from "@prisma/client";
import { z } from "zod";
import { audit, requireSuperAdmin } from "@/lib/admin";
import { hashPassword } from "@/lib/password";
import { mgPhoneRegex, normalizeMgPhone } from "@/lib/validation";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { serviceDayStart } from "@/lib/format";
import { ACTIVE_ENTRY_STATUSES } from "@/lib/queue";
import { BOOKING_CUTOFF_SETTING_KEY } from "@/lib/config";
import { dispatchLatestNotifications } from "@/lib/realtime/notifications";
import { geocodeWaterPointAddress } from "@/lib/geocoding";
import { backfillWaterPointCoordinates } from "@/features/water-points/geocode-backfill";

export type AdminActionState = { error?: string; success?: string; temporaryPassword?: string };

const waterPointSchema = z.object({
  name: z.string().trim().min(2),
  description: z.string().trim().optional(),
  kind: z.enum(["WATER_POINT", "PUMP"]).default("WATER_POINT"),
  managerName: z.string().trim().min(2),
  managerPhone: z.string().trim().min(1),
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

const editWaterPointSchema = z.object({
  name: z.string().trim().min(2),
  description: z.string().trim().optional(),
  kind: z.enum(["WATER_POINT", "PUMP"]),
  status: z.enum(["ACTIVE", "TEMP_CLOSED", "SUSPENDED"]),
  managerPhone: z.string().trim().optional(),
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

const createUserSchema = z.object({
  fullName: z.string().trim().min(2),
  phone: z.string().trim().min(1),
  password: z.string().min(8),
  role: z.enum(["USER", "MANAGER", "SUPER_ADMIN"]),
  region: z.string().trim().optional(),
  district: z.string().trim().optional(),
  commune: z.string().trim().optional(),
  fokontany: z.string().trim().optional(),
  neighborhood: z.string().trim().optional(),
});

const editUserSchema = z.object({
  fullName: z.string().trim().min(2),
  phone: z.string().trim().min(1),
  role: z.enum(["USER", "MANAGER", "SUPER_ADMIN"]),
  status: z.enum(["ACTIVE", "SUSPENDED"]),
  isPhoneVerified: z.union([z.literal("on"), z.literal("true"), z.literal("false"), z.literal("")]).optional(),
  password: z.string().optional(),
  region: z.string().trim().optional(),
  district: z.string().trim().optional(),
  commune: z.string().trim().optional(),
  fokontany: z.string().trim().optional(),
  neighborhood: z.string().trim().optional(),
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
    "/app/famandrihana-vaovao",
    "/app/toerana-fakana-rano",
  ];
  paths.forEach((path) => revalidatePath(path));
  if (slug) revalidatePath(`/toerana-fakana-rano/${slug}`);
}

function generateTemporaryPassword() {
  return `${randomUUID().replace(/-/g, "").slice(0, 14)}.A7!`;
}

async function createManagerWithTemporaryPassword(tx: Prisma.TransactionClient, managerPhone: string, managerName: string, point: { region: string; district: string; commune: string; fokontany: string; neighborhood: string }) {
  const temporaryPassword = generateTemporaryPassword();
  const manager = await tx.user.create({
    data: {
      fullName: managerName,
      phone: managerPhone,
      passwordHash: await hashPassword(temporaryPassword),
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
  return { manager, temporaryPassword };
}

async function requireAdmin() {
  const admin = await requireSuperAdmin();
  if (admin.mustChangePassword) throw new Error("Hanova ny tenimiafinao aloha.");
  return admin;
}

async function resolveWaterPointCoordinates(input: {
  name: string;
  address: string;
  fokontany: string;
  neighborhood: string;
  commune: string;
  district: string;
  region: string;
  latitudeRaw?: string;
  longitudeRaw?: string;
  fallback?: { latitude: number | null; longitude: number | null };
  skipAuto?: boolean;
}): Promise<{ latitude: number | null; longitude: number | null; error?: undefined } | { latitude?: undefined; longitude?: undefined; error: string }> {
  const latRaw = (input.latitudeRaw || "").trim();
  const lngRaw = (input.longitudeRaw || "").trim();
  if (latRaw && lngRaw) {
    const latitude = Number(latRaw);
    const longitude = Number(lngRaw);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
      return { error: "Tsy mety ny toerana amin'ny sarintany." };
    }
    return { latitude, longitude };
  }

  if (!input.skipAuto) {
    const auto = await geocodeWaterPointAddress(input, { maxAttempts: 3 }).catch(() => null);
    if (auto) return { latitude: auto.latitude, longitude: auto.longitude };
  }

  return { latitude: input.fallback?.latitude ?? null, longitude: input.fallback?.longitude ?? null };
}

export async function createWaterPointAction(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const parsed = waterPointSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Tsy mety ny angona." };

  const data = parsed.data;
  const managerPhone = normalizeMgPhone(data.managerPhone);
  if (!mgPhoneRegex.test(managerPhone)) return { error: "Laharan-telefaonan'ny tompon'andraikitra tsy mety." };

  const coords = await resolveWaterPointCoordinates({
    name: data.name,
    address: data.address,
    fokontany: data.fokontany,
    neighborhood: data.neighborhood,
    commune: data.commune,
    district: data.district,
    region: data.region,
    latitudeRaw: data.latitude,
    longitudeRaw: data.longitude,
  });
  if (coords.error) return { error: coords.error };
  const { latitude, longitude } = coords;

  const averageServiceMinutes = data.averageServiceMinutes ? Number(data.averageServiceMinutes) : null;
  if (averageServiceMinutes !== null && !Number.isFinite(averageServiceMinutes)) {
    return { error: "Tsy mety ny salan'isa ora fanompoana." };
  }

  const confirmPromotion = formData.get("confirmPromotion") === "on";

  try {
    const slug = slugify(data.name);
    let temporaryPassword: string | undefined;
    await prisma.$transaction(async (tx) => {
      let manager = await tx.user.findUnique({ where: { phone: managerPhone } });
      if (manager?.deletedAt) throw new Error("DELETED_PHONE");
      if (!manager) {
        const created = await createManagerWithTemporaryPassword(tx, managerPhone, data.managerName, data);
        manager = created.manager;
        temporaryPassword = created.temporaryPassword;
      } else if (manager.role === UserRole.USER) {
        if (!confirmPromotion) throw new Error("CONFIRM_PROMOTION");
        manager = await tx.user.update({
          where: { id: manager.id },
          data: { role: UserRole.MANAGER, status: AccountStatus.ACTIVE, mustChangePassword: false },
        });
      } else if (manager.role === UserRole.SUPER_ADMIN) {
        throw new Error("ADMIN_PHONE");
      }

      const point = await tx.waterPoint.create({
        data: {
          name: data.name,
          slug,
          description: data.description || null,
          kind: data.kind,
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
    if (latitude == null || longitude == null) {
      after(() => backfillWaterPointCoordinates({ limit: 1 }));
    }
    return { success: "Toerana rano voaforona.", temporaryPassword };
  } catch (error: unknown) {
    if (error instanceof Error && error.message === "CONFIRM_PROMOTION") return { error: "Ity laharana ity dia an'ny mpampiasa. Tsoina ny sary fampitandremana mba hanampiana azy ho tompon'andraikitra." };
    if (error instanceof Error && error.message === "ADMIN_PHONE") return { error: "Ity laharana ity dia an'ny mpitantana ambony." };
    if (error instanceof Error && error.message === "DELETED_PHONE") return { error: "Ity laharana ity dia an'ny kaonty voafafa." };
    return { error: "Tsy afaka namorona toerana rano." };
  }
}

export async function setWaterPointStatusAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") || "");
  const rawStatus = String(formData.get("status") || "");
  if (!id || !waterPointStatuses.includes(rawStatus as (typeof waterPointStatuses)[number])) return;

  const point = await prisma.waterPoint.update({
    where: { id, deletedAt: null },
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

  const point = await prisma.waterPoint.findFirst({ where: { id: waterPointId, deletedAt: null }, select: { name: true, slug: true, region: true, district: true, commune: true, fokontany: true, neighborhood: true } });
  if (!point) return { error: "Tsy hita ny toerana rano." };

  try {
    const startedAt = new Date();
    let managerId = "";
    await prisma.$transaction(async (tx) => {
      let manager = await tx.user.findUnique({ where: { phone } });
      if (manager?.deletedAt) throw new Error("DELETED_PHONE");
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
      managerId = manager.id;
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
    await dispatchLatestNotifications(managerId, startedAt);
    revalidateAdmin(point.slug ?? undefined);
    return { success: "Tompon'andraikitra voatendry." };
  } catch (error: unknown) {
    if (error instanceof Error && error.message === "ADMIN_PHONE") return { error: "Ity laharana ity dia an'ny mpitantana ambony." };
    if (error instanceof Error && error.message === "DELETED_PHONE") return { error: "Ity laharana ity dia an'ny kaonty voafafa." };
    return { error: "Tsy afaka nanendry tompon'andraikitra." };
  }
}

export async function resetManagerPasswordAction(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId") || "");
  const target = await prisma.user.findFirst({ where: { id: userId, deletedAt: null }, select: { id: true, role: true } });
  if (!target || target.role !== UserRole.MANAGER) return { error: "Tsy hita ny tompon'andraikitra." };

  const temporaryPassword = generateTemporaryPassword();
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(temporaryPassword), mustChangePassword: true },
  });
  await audit(admin.id, "MANAGER_PASSWORD_RESET", "User", userId, { managerId: userId });
  revalidateAdmin();
  return { success: "Tenimiafina vonjimaika voaforona.", temporaryPassword };
}

export async function setUserAccessAction(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId") || "");
  const role = String(formData.get("role") || "");
  const status = String(formData.get("status") || "");
  const confirm = formData.get("confirm") === "on";
  if (!userRoles.includes(role as (typeof userRoles)[number])) return { error: "Andraikitra tsy mety." };
  if (!accountStatuses.includes(status as (typeof accountStatuses)[number])) return { error: "Sata tsy mety." };
  if (userId === admin.id) return { error: "Tsy azo ovana ny kaontin'ny tenanao." };

  const target = await prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
  if (!target) return { error: "Tsy hita ny mpampiasa." };

  const isPromotion = role !== target.role && (role === "MANAGER" || role === "SUPER_ADMIN") && target.role === "USER";
  const isSuspension = status === "SUSPENDED";
  if ((isPromotion || isSuspension) && !confirm) {
    return { error: "Tsy azo atao izao tsy tapitra. Tsoina ny sary fampitandremana mba tantera sy mba mameno ny sata." };
  }

  if (isSuspension) {
    const activeSuperAdmins = await prisma.user.count({
      where: { role: "SUPER_ADMIN", status: "ACTIVE", deletedAt: null, NOT: { id: userId } },
    });
    if (target.role === "SUPER_ADMIN" && target.status === "ACTIVE" && activeSuperAdmins === 0) {
      return { error: "Tsy azo sasitaka ny tompon'andraikitra ambony mavitrika iray. Voalohany." };
    }
  }

  const revoked = isSuspension
    ? await prisma.session.deleteMany({ where: { userId } })
    : { count: 0 };

  await prisma.user.update({
    where: { id: userId },
    data: { role: role as UserRole, status: status as AccountStatus },
  });
  await audit(admin.id, "UPDATE_USER_ACCESS", "User", userId, { from: { role: target.role, status: target.status }, to: { role, status }, revokedSessions: revoked.count, confirmed: confirm });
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
    prisma.user.findFirst({ where: { id: userId, deletedAt: null } }),
  ]);
  if (!plan || !user) return { error: "Tsy hita ny drafitra na ny mpampiasa." };

  const startsAt = new Date();
  const endsAt = plan.durationDays == null ? null : new Date(startsAt.getTime() + plan.durationDays * months * 86_400_000);
  const quota = plan.monthlyQuota != null ? plan.monthlyQuota * months : null;

  await prisma.$transaction(async (tx) => {
    await tx.subscription.updateMany({ where: { userId, status: "ACTIVE" }, data: { status: "CANCELED" } });
    const subscription = await tx.subscription.create({
      data: {
        userId,
        planId: plan.id,
        status: "ACTIVE",
        startsAt,
        endsAt,
        remainingReservations: quota,
        assignedById: admin.id,
        notes: endsAt ? `Nomen'ny mpitantana ambony (${months} volana)` : "Nomen'ny mpitantana ambony (mandra-pahalany ny isa)",
      },
    });
    await tx.notification.create({
      data: {
        userId,
        type: "SYSTEM",
        titleMg: "Famandrihana vaovao",
        messageMg: endsAt
          ? `Nomena anao ny ${plan.nameMg}. Miasa hatramin'ny ${endsAt.toLocaleDateString("fr-MG")}.`
          : `Nomena anao ny ${plan.nameMg}. Miasa mandra-pahalany ny isa famandrihana.`,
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

  await dispatchLatestNotifications(userId, startsAt);
  revalidateAdmin();
  return { success: "Famandrihana voatendry." };
}

export async function reviewPaymentAction(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const rl = await enforceRateLimit(`admin-review:${admin.id}`, RATE_LIMITS.adminSensitive);
  if (!rl.ok) return { error: "Maro loatra ny hetsika. Andramo indray afaka fotoana fohy." };

  const paymentId = String(formData.get("paymentId") || "");
  const decision = String(formData.get("decision") || "");
  const reviewNote = String(formData.get("reviewNote") || "").trim();
  if (!["CONFIRMED", "REJECTED"].includes(decision)) return { error: "Fanapahan-kevitra tsy mety." };
  if (reviewNote.length < 5) return { error: "Ilaina ny sesona/fanamafisana ary voasoratra amin'ny fandoavana." };

  const payment = await prisma.payment.findUnique({ where: { id: paymentId }, include: { plan: true, user: true } });
  if (!payment) return { error: "Tsy hita ny fandoavana." };
  const reviewable: PaymentStatus[] = [PaymentStatus.PENDING, PaymentStatus.VERIFYING, PaymentStatus.PENDING_REVIEW];
  if (!reviewable.includes(payment.status)) {
    return { error: "Efa voamarina ity fandoavana ity." };
  }

  const startedAt = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: paymentId },
      data: {
        status: decision === "CONFIRMED" ? PaymentStatus.SUCCESS : PaymentStatus.FAILED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
        reviewNote,
      },
    });

    if (decision === "CONFIRMED") {
      const startsAt = new Date();
      const endsAt = payment.plan.durationDays == null ? null : new Date(startsAt.getTime() + payment.plan.durationDays * 86_400_000);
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
          messageMg: `Tsy voamarina ny fandoavana. Sesona: ${reviewNote}`,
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
        details: { decision, amountAriary: payment.amountAriary, reviewNote, waterPointId: payment.waterPointId } as never,
      },
    });
  });

  await dispatchLatestNotifications(payment.userId, startedAt);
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

export async function updateBookingCutoffHourAction(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const parsed = Number(formData.get("cutoffHour"));
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 23) return { error: "Ampidiro ora manan-kery eo anelanelan’ny 0 sy 23." };

  await prisma.platformSetting.upsert({
    where: { key: BOOKING_CUTOFF_SETTING_KEY },
    update: { value: { hour: parsed } as never },
    create: { key: BOOKING_CUTOFF_SETTING_KEY, value: { hour: parsed } as never },
  });
  await audit(admin.id, "UPDATE_BOOKING_CUTOFF_HOUR", "PlatformSetting", BOOKING_CUTOFF_SETTING_KEY, { hour: parsed });
  revalidateAdmin();
  return { success: `Voatahiry: ${String(parsed).padStart(2, "0")}:00.` };
}

export async function updateWaterPointAction(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") || "");
  const parsed = editWaterPointSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Tsy mety ny angona." };

  const data = parsed.data;
  const existing = await prisma.waterPoint.findFirst({
    where: { id, deletedAt: null },
    select: {
      id: true,
      slug: true,
      managerPhone: true,
      name: true,
      address: true,
      fokontany: true,
      neighborhood: true,
      commune: true,
      district: true,
      region: true,
      latitude: true,
      longitude: true,
    },
  });
  if (!existing) return { error: "Tsy hita ny toerana rano." };

  const managerPhone = data.managerPhone ? normalizeMgPhone(data.managerPhone) : null;
  if (managerPhone && !mgPhoneRegex.test(managerPhone)) return { error: "Laharan-telefaonan'ny tompon'andraikitra tsy mety." };

  const hasManualCoords = Boolean(data.latitude?.trim() && data.longitude?.trim());
  const locationChanged =
    existing.name !== data.name ||
    existing.address !== data.address ||
    existing.fokontany !== data.fokontany ||
    existing.neighborhood !== data.neighborhood ||
    existing.commune !== data.commune ||
    existing.district !== data.district;
  const missingExistingCoords = existing.latitude == null || existing.longitude == null;

  const coords = await resolveWaterPointCoordinates({
    name: data.name,
    address: data.address,
    fokontany: data.fokontany,
    neighborhood: data.neighborhood,
    commune: data.commune,
    district: data.district,
    region: data.region,
    latitudeRaw: data.latitude,
    longitudeRaw: data.longitude,
    fallback: existing,
    skipAuto: !hasManualCoords && !missingExistingCoords && !locationChanged,
  });
  if (coords.error) return { error: coords.error };
  const { latitude, longitude } = coords;

  const averageServiceMinutes = data.averageServiceMinutes ? Number(data.averageServiceMinutes) : null;
  if (averageServiceMinutes !== null && !Number.isFinite(averageServiceMinutes)) {
    return { error: "Tsy mety ny salan'isa ora fanompoana." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.waterPoint.update({
        where: { id },
        data: {
          name: data.name,
          description: data.description || null,
          kind: data.kind,
          status: data.status,
          managerPhone: managerPhone ?? existing.managerPhone,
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
        },
      });

      if (managerPhone) {
        const manager = await tx.user.findUnique({ where: { phone: managerPhone } });
        if (manager && manager.role !== UserRole.SUPER_ADMIN) {
          await tx.waterPointManager.upsert({
            where: { userId_waterPointId: { userId: manager.id, waterPointId: id } },
            update: {},
            create: { userId: manager.id, waterPointId: id },
          });
        }
      }

      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: "UPDATE_WATER_POINT",
          entityType: "WaterPoint",
          entityId: id,
          details: { name: data.name, status: data.status, managerPhone } as never,
        },
      });
    });

    revalidateAdmin(existing.slug ?? undefined);
    if (latitude == null || longitude == null) {
      after(() => backfillWaterPointCoordinates({ limit: 1 }));
    }
    return { success: "Nohavaozina ny toerana rano." };
  } catch {
    return { error: "Tsy afaka nanavao ny toerana rano." };
  }
}

export async function deleteWaterPointAction(id: string, _: AdminActionState, _formData: FormData): Promise<AdminActionState> {
  void _; void _formData;
  const admin = await requireAdmin();
  const today = await serviceDayStart();
  const [point, activeEntries] = await Promise.all([
    prisma.waterPoint.findFirst({ where: { id, deletedAt: null }, select: { id: true, name: true, slug: true } }),
    prisma.queueEntry.count({
      where: { waterPointId: id, status: { in: ACTIVE_ENTRY_STATUSES }, queue: { queueDate: today } },
    }),
  ]);
  if (!point) return { error: "Tsy hita ny toerana rano." };
  if (activeEntries > 0) return { error: "Mbola misy laharana mavitrika anio ity toerana ity. Atsaharo aloha ny filaharana." };

  await prisma.waterPoint.update({
    where: { id },
    data: { deletedAt: new Date(), status: WaterPointStatus.SUSPENDED },
  });
  await audit(admin.id, "DELETE_WATER_POINT", "WaterPoint", id, { name: point.name });
  revalidateAdmin(point.slug ?? undefined);
  return { success: "Voafafa ny toerana rano." };
}

export async function createUserAction(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const parsed = createUserSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Tsy mety ny angona." };
  const data = parsed.data;
  const phone = normalizeMgPhone(data.phone);
  if (!mgPhoneRegex.test(phone)) return { error: "Laharan-telefaona tsy mety." };
  if (formData.get("confirmSuperAdmin") !== "on" && data.role === "SUPER_ADMIN") {
    return { error: "Tsoina ny fanamafisana mba hanampiana mpitantana ambony." };
  }

  const existing = await prisma.user.findFirst({ where: { phone, deletedAt: null }, select: { id: true } });
  if (existing) return { error: "Efa misy kaonty amin'ity laharan-telefaona ity." };

  const user = await prisma.user.create({
    data: {
      fullName: data.fullName,
      phone,
      passwordHash: await hashPassword(data.password),
      role: data.role as UserRole,
      status: AccountStatus.ACTIVE,
      isPhoneVerified: true,
      mustChangePassword: true,
      region: data.region || null,
      district: data.district || null,
      commune: data.commune || null,
      fokontany: data.fokontany || null,
      neighborhood: data.neighborhood || null,
    },
    select: { id: true },
  });
  await audit(admin.id, "CREATE_USER", "User", user.id, { fullName: data.fullName, phone, role: data.role });
  revalidateAdmin();
  return { success: "Voaforona ny kaonty." };
}

export async function updateUserAction(_: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId") || "");
  const parsed = editUserSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Tsy mety ny angona." };
  const data = parsed.data;
  const phone = normalizeMgPhone(data.phone);
  if (!mgPhoneRegex.test(phone)) return { error: "Laharan-telefaona tsy mety." };

  const target = await prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
  if (!target) return { error: "Tsy hita ny mpampiasa." };

  const roleChanged = data.role !== target.role;
  const statusChanged = data.status !== target.status;
  const isSelf = userId === admin.id;
  if (isSelf && (roleChanged || statusChanged)) return { error: "Tsy azo ovana ny andraikitra na ny sata ny kaontin'ny tenanao." };

  const isPromotion = roleChanged && (data.role === "MANAGER" || data.role === "SUPER_ADMIN") && target.role === "USER";
  const isSuspension = data.status === "SUSPENDED";
  const isDemotion = roleChanged && target.role === "SUPER_ADMIN" && data.role !== "SUPER_ADMIN";
  const needsConfirm = isPromotion || isSuspension || isDemotion || (roleChanged && data.role === "SUPER_ADMIN");
  if (needsConfirm && formData.get("confirm") !== "on") {
    return { error: "Tsoina ny boaty fanamafisana mba hanova ity kaonty ity." };
  }

  if (target.role === "SUPER_ADMIN" && (isSuspension || isDemotion)) {
    const activeSuperAdmins = await prisma.user.count({
      where: { role: "SUPER_ADMIN", status: "ACTIVE", deletedAt: null, NOT: { id: userId } },
    });
    if (activeSuperAdmins === 0) return { error: "Tsy azo sasitaka ny mpitantana ambony mavitrika farany." };
  }

  const phoneConflict = await prisma.user.findFirst({ where: { phone, deletedAt: null, NOT: { id: userId } }, select: { id: true } });
  if (phoneConflict) return { error: "Efa ampiasain'ny kaonty hafa ity laharan-telefaona ity." };

  const newPassword = data.password?.trim();
  if (newPassword && newPassword.length < 8) return { error: "Farafahakeliny 8 tarehin-tsoratra ny tenimiafina." };

  const updateData: Prisma.UserUpdateInput = {
    fullName: data.fullName,
    phone,
    role: data.role as UserRole,
    status: data.status as AccountStatus,
    region: data.region || null,
    district: data.district || null,
    commune: data.commune || null,
    fokontany: data.fokontany || null,
    neighborhood: data.neighborhood || null,
  };
  if (data.isPhoneVerified === "on" || data.isPhoneVerified === "true") updateData.isPhoneVerified = true;
  if (data.isPhoneVerified === "false" || data.isPhoneVerified === "") updateData.isPhoneVerified = false;
  if (newPassword) {
    updateData.passwordHash = await hashPassword(newPassword);
    updateData.mustChangePassword = true;
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: userId }, data: updateData });
    if (isSuspension || newPassword) await tx.session.deleteMany({ where: { userId } });
    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: "UPDATE_USER",
        entityType: "User",
        entityId: userId,
        details: { from: { role: target.role, status: target.status }, to: { role: data.role, status: data.status }, passwordChanged: Boolean(newPassword), confirmed: needsConfirm } as never,
      },
    });
  });

  revalidateAdmin();
  return { success: "Nohavaozina ny kaonty." };
}

export async function deleteUserAction(id: string, _: AdminActionState, _formData: FormData): Promise<AdminActionState> {
  void _; void _formData;
  const admin = await requireAdmin();
  if (id === admin.id) return { error: "Tsy azo fafana ny kaontin'ny tenanao." };

  const today = await serviceDayStart();
  const [target, activeEntries] = await Promise.all([
    prisma.user.findFirst({ where: { id, deletedAt: null }, select: { id: true, fullName: true, role: true, status: true } }),
    prisma.queueEntry.count({
      where: { userId: id, status: { in: ACTIVE_ENTRY_STATUSES }, queue: { queueDate: today } },
    }),
  ]);
  if (!target) return { error: "Tsy hita ny mpampiasa." };
  if (activeEntries > 0) return { error: "Mbola misy laharana mavitrika anio ity mpampiasa ity. Atsaharo aloha ny laharany." };
  if (target.role === "SUPER_ADMIN" && target.status === "ACTIVE") {
    const activeSuperAdmins = await prisma.user.count({
      where: { role: "SUPER_ADMIN", status: "ACTIVE", deletedAt: null, NOT: { id } },
    });
    if (activeSuperAdmins === 0) return { error: "Tsy azo fafana ny mpitantana ambony mavitrika farany." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id }, data: { deletedAt: new Date(), status: AccountStatus.SUSPENDED } });
    await tx.session.deleteMany({ where: { userId: id } });
    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: "DELETE_USER",
        entityType: "User",
        entityId: id,
        details: { fullName: target.fullName, role: target.role } as never,
      },
    });
  });

  revalidateAdmin();
  return { success: "Voafafa ny kaonty." };
}
