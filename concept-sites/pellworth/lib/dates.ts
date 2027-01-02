import { TIME_ZONE } from "./frontdesk";

/** "2027-01-05" for a moment in New York. */
export function dateInNewYork(ms: number): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ms);
}

const atNoon = (date: string) => new Date(`${date}T12:00:00Z`);

/** Calendar days, so a clock change can't skip or repeat one. */
export function addDays(date: string, days: number): string {
  const moved = atNoon(date);
  moved.setUTCDate(moved.getUTCDate() + days);
  return moved.toISOString().slice(0, 10);
}

/** 0 is Sunday. */
export function weekdayOf(date: string): number {
  return atNoon(date).getUTCDay();
}

/** A calendar date such as "2027-01-05", in the parts asked for. */
export function formatDate(
  date: string,
  options: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    ...options,
  }).format(atNoon(date));
}

/** "10:30 AM" in New York. */
export function formatClock(ms: number): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
  }).format(ms);
}

/** "Tuesday, January 5" in New York. */
export function formatDay(ms: number): string {
  return formatDate(dateInNewYork(ms), {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}
