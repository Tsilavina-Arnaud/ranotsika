import { z } from "zod";

export const mgPhoneRegex = /^(03\d{8}|\+2613\d{8})$/;

export function normalizeMgPhone(phone: string) {
  return phone.startsWith("+261") ? `0${phone.slice(4)}` : phone.trim();
}

export const normalizedPhone = z
  .string()
  .trim()
  .transform((value) => normalizeMgPhone(value))
  .pipe(z.string().regex(mgPhoneRegex, "Laharan-telefaona tsy manara-penitra"));

export const loginSchema = z.object({
  phone: normalizedPhone,
  password: z.string().min(1, "Ilaina ny laharan-telefaona"),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Tsy feno ny anarana"),
    phone: normalizedPhone,
    password: z.string().min(8, "Farafahakeliny tarehintsoratra 8"),
    confirmPassword: z.string().min(8),
    fokontany: z.string().trim().min(2, "Ilaina ny fokontany"),
    region: z.string().trim().optional(),
    district: z.string().trim().optional(),
    commune: z.string().trim().optional(),
    neighborhood: z.string().trim().optional(),
    address: z.string().trim().optional(),
    acceptTerms: z.literal(true, { error: "Tsy maintsy ekena ny fepetra fampiasana" }),
  })
  .transform((value) => ({ ...value, phone: normalizeMgPhone(value.phone) }))
  .refine((value) => value.password === value.confirmPassword, {
    message: "Tsy mitovy ny tenimiafina",
    path: ["confirmPassword"],
  });

export const physicalEntrySchema = z.object({
  waterPointId: z.string().min(1),
  physicalName: z.string().trim().max(80).optional(),
  physicalPhone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .transform((value) => (value ? normalizeMgPhone(value) : null)),
  containersCount: z.coerce.number().int().min(1).max(50),
  notes: z.string().trim().max(200).optional(),
});

export const reservationSchema = z.object({
  waterPointId: z.string().min(1),
  containersCount: z.coerce.number().int().min(1).max(50),
  idempotencyKey: z.string().uuid().optional(),
});
