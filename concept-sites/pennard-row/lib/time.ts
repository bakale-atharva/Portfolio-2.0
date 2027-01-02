/** All three sample businesses are in New York. */
export const TIME_ZONE = "America/New_York";
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** "2027-01-05" for a moment in New York. */
export function dayOf(ms: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);
}

const noon = (day: string) => new Date(`${day}T12:00:00Z`);

export function isDay(day: string): boolean {
  return DAY.test(day) && !Number.isNaN(noon(day).getTime()) && noon(day).toISOString().startsWith(day);
}

/** Calendar days, so a clock change can't skip or repeat one. */
export function addDays(day: string, days: number): string {
  const moved = noon(day);
  moved.setUTCDate(moved.getUTCDate() + days);
  return moved.toISOString().slice(0, 10);
}

/** 0 is Sunday. */
export function weekdayOf(day: string): number {
  return noon(day).getUTCDay();
}

/** The moment a day and minutes after midnight happen in New York. */
export function momentOf(day: string, minutes: number): number {
  const guess = Date.parse(`${day}T00:00:00Z`) + minutes * 60_000;
  const offset = (ms: number) => {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" })
        .formatToParts(ms)
        .map((part) => [part.type, Number(part.value)]),
    );
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ms / 60_000) * 60_000;
  };
  return guess - offset(guess - offset(guess));
}

/** A calendar day in words, such as { weekday: "long" }. */
export function formatDay(day: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(noon(day));
}

/** "6:30 AM" for 390. */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(minutes % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** "Jan 5, 10:30 AM" in New York. */
export function formatMoment(ms: number): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(ms);
}
