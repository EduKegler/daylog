import { copy } from "./copy";
import { ExampleDate } from "./example-date";

export const rowBase = "flex items-start gap-3 border-b border-stone-900/13";
export const rowTitle = "block leading-[1.4]";
export const rowTitleDone = `${rowTitle} text-stone-600 line-through`;

const badge = "rounded-full px-2 py-0.5 text-tag leading-normal font-medium whitespace-nowrap";

export function Badges({ children }: { children: React.ReactNode }) {
  return <div className="mt-1 flex gap-1.5">{children}</div>;
}

export function RecurringBadge() {
  return (
    <span className={`${badge} bg-stone-900/8 text-stone-600`}>
      <span aria-hidden="true">↻</span>
      <span className="sr-only">{copy.labels.recurring}</span>
    </span>
  );
}

/** The date a task was moved from. In the example that's always the first day. */
export function CarriedBadge({ label, fallback }: { label: string; fallback: string }) {
  return (
    <span className={`${badge} bg-amber-100 text-accent-hover`}>
      <span className="sr-only">{label} </span>
      <span aria-hidden="true">↗ </span>
      <ExampleDate offset={0} format="short" fallback={fallback} />
    </span>
  );
}

export function MovedBadge() {
  return (
    <span className={`${badge} bg-amber-100 text-accent-hover`} aria-hidden="true">
      ↗
    </span>
  );
}
