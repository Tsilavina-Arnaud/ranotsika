import { io } from "next/cache";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { prisma } from "@/lib/prisma";

export const APP_TIMEZONE = "Africa/Antananarivo";

const MONTHS_MG = ["Jano", "Feb", "Mar", "Apr", "Mey", "Jona", "Jola", "Aog", "Sep", "Okt", "Nov", "Des"] as const;

const RUNTIME_TIMEZONE = (() => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: APP_TIMEZONE });
    return APP_TIMEZONE;
  } catch {
    return "Indian/Antananarivo";
  }
})();

export function formatAriary(n: number | null | undefined) {
  return `${(n ?? 0).toLocaleString("fr-MG").replace(/\u202f|\u00a0/g, " ")} Ar`;
}

function formatDatePartsMG(d: Date | string) {
  const [day, month, year] = formatInTimeZone(new Date(d), RUNTIME_TIMEZONE, "dd MM yyyy").split(" ");
  const monthLabel = MONTHS_MG[Number(month) - 1] ?? month;
  return `${day} ${monthLabel} ${year}`;
}

export function formatDateMG(d: Date | string | null | undefined) {
  if (!d) return "-";
  return formatDatePartsMG(d);
}

export function formatDateTimeMG(d: Date | string | null | undefined) {
  if (!d) return "-";
  return `${formatDatePartsMG(d)} • ${formatInTimeZone(new Date(d), RUNTIME_TIMEZONE, "HH:mm")}`;
}

export function formatTimeMG(d: Date | string | null | undefined) {
  if (!d) return "-";
  return formatInTimeZone(new Date(d), RUNTIME_TIMEZONE, "HH:mm");
}

export async function serviceDateKey(date?: Date) {
  if (date) return formatInTimeZone(date, RUNTIME_TIMEZONE, "yyyy-MM-dd");
  await io();
  const rows = await prisma.$queryRaw<{ day: string }[]>`
    SELECT to_char(now() AT TIME ZONE 'UTC' + interval '3 hours', 'YYYY-MM-DD') AS day
  `;
  return rows[0].day;
}

export async function serviceDayStart(date?: Date) {
  const key = await serviceDateKey(date);
  return fromZonedTime(`${key}T00:00:00`, RUNTIME_TIMEZONE);
}

export function displayTicketNumber(n: number) {
  return String(n).padStart(3, "0");
}
