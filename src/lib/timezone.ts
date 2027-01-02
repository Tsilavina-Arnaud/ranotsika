import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

export const APP_TIMEZONE = "Africa/Antananarivo";

export const RUNTIME_TIMEZONE = (() => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: APP_TIMEZONE });
    return APP_TIMEZONE;
  } catch {
    return "Indian/Antananarivo";
  }
})();

export function dateKeyInServiceTimeZone(date: Date) {
  return formatInTimeZone(date, RUNTIME_TIMEZONE, "yyyy-MM-dd");
}

export function serviceMidnightFromDateKey(dateKey: string) {
  return fromZonedTime(`${dateKey}T00:00:00`, RUNTIME_TIMEZONE);
}
