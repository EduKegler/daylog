import { useSyncExternalStore } from "react";

/** Local calendar day as YYYY-MM-DD, `offset` days from today. */
export function dayKey(offset = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toLocaleDateString("en-CA");
}

const formats = {
  weekday: { weekday: "long" },
  monthDay: { month: "long", day: "numeric" },
  long: { weekday: "long", month: "long", day: "numeric" },
  short: { month: "2-digit", day: "2-digit" },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

export type DayFormat = keyof typeof formats;

export function formatDay(today: string, offset: number, format: DayFormat): string {
  const date = new Date(`${today}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toLocaleDateString("en-US", { ...formats[format], timeZone: "UTC" });
}

const never = () => () => {};

/** The visitor's own today, or null on the server, which can't know it yet. */
export function useToday(): string | null {
  return useSyncExternalStore(never, dayKey, () => null);
}
