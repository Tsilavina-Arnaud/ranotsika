import { addDays, format, parseISO } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { DEFAULT_BOOKING_CUTOFF_HOUR, getBookingCutoffHour } from "@/lib/config";
import { dateKeyInServiceTimeZone, RUNTIME_TIMEZONE, serviceMidnightFromDateKey } from "@/lib/timezone";

export type BookingDay = {
  queueDate: Date;
  dateKey: string;
  isTomorrow: boolean;
  cutoffHour: number;
};

export function resolveBookingDay({ dateKey, localHour, cutoffHour = DEFAULT_BOOKING_CUTOFF_HOUR }: { dateKey: string; localHour: number; cutoffHour?: number }): BookingDay {
  const isTomorrow = localHour >= cutoffHour;
  const targetKey = isTomorrow ? format(addDays(parseISO(dateKey), 1), "yyyy-MM-dd") : dateKey;
  return { queueDate: serviceMidnightFromDateKey(targetKey), dateKey: targetKey, isTomorrow, cutoffHour };
}

export async function getBookingDay(now: Date = new Date()): Promise<BookingDay> {
  const [cutoffHour, dateKey, hourText] = [await getBookingCutoffHour(), dateKeyInServiceTimeZone(now), formatInTimeZone(now, RUNTIME_TIMEZONE, "H")];
  return resolveBookingDay({ dateKey, localHour: Number(hourText), cutoffHour });
}
