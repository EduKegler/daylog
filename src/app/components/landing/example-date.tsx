"use client";

import { formatDay, useToday, type DayFormat } from "./dates";

/** A date in the example, counted from the visitor's today. The server sends `fallback`. */
export function ExampleDate({
  offset,
  format,
  fallback,
}: {
  offset: number;
  format: DayFormat;
  fallback: string;
}) {
  const today = useToday();
  return <span>{today ? formatDay(today, offset, format) : fallback}</span>;
}
