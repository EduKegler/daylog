"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { copy } from "./copy";
import { focusLine } from "./day-scroll";
import {
  Badges,
  CarriedBadge,
  RecurringBadge,
  rowBase,
  rowTitle,
  rowTitleDone,
} from "./example-parts";
import { prefersReducedMotion, settle } from "./motion";

export type ExampleTask = {
  id: string;
  title: string;
  done?: boolean;
  recurring?: boolean;
  carried?: boolean;
  /** How far the page has to scroll through the list to check this task, from 0 to 1 */
  checkedAt?: number;
};

/**
 * The app's list with example tasks. Checking one moves it between Pending and
 * Completed. Scrolling checks the tasks that have `checkedAt`, until the
 * visitor checks something: from there on it's theirs.
 */
export function ExampleList({ tasks }: { tasks: ExampleTask[] }) {
  const [done, setDone] = useState(() => tasks.filter((t) => t.done).map((t) => t.id));
  const list = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const before = useRef<{ tops: Map<string, number>; focus?: string } | null>(null);

  function change(next: string[], focus?: string) {
    before.current = { tops: rowTops(list.current!), focus };
    setDone(next);
  }

  function toggle(id: string) {
    touched.current = true;
    change(done.includes(id) ? done.filter((d) => d !== id) : [...done, id], id);
  }

  // Slide each row from where it was to where it is now
  useLayoutEffect(() => {
    if (!before.current) return;
    const { tops, focus } = before.current;
    before.current = null;

    // The row changed lists, so its button is a new element
    if (focus) {
      list.current!.querySelector<HTMLElement>(`[data-row=${focus}] button`)?.focus({ preventScroll: true });
    }
    if (prefersReducedMotion()) return;

    for (const row of rows(list.current!)) {
      const from = tops.get(row.dataset.row!);
      const distance = from === undefined ? 0 : from - row.getBoundingClientRect().top;
      if (!distance) continue;
      row.animate(
        { transform: [`translateY(${distance}px)`, "none"] },
        { duration: 480, easing: settle, delay: row.dataset.row === focus ? 90 : 0, fill: "backwards" },
      );
    }
  }, [done]);

  useEffect(() => {
    const scripted = tasks.filter((t) => t.checkedAt !== undefined);
    if (scripted.length === 0 || prefersReducedMotion()) return;
    let current = "";

    function follow() {
      if (touched.current) return;
      const { top, height } = list.current!.closest("figure")!.getBoundingClientRect();
      const progress = (focusLine() - top) / height;
      const next = tasks
        .filter((t) => (t.checkedAt === undefined ? t.done : progress >= t.checkedAt))
        .map((t) => t.id);
      if (next.join() === current) return;
      current = next.join();
      before.current = { tops: rowTops(list.current!) };
      setDone(next);
    }

    follow();
    window.addEventListener("scroll", follow, { passive: true });
    return () => window.removeEventListener("scroll", follow);
  }, [tasks]);

  const pending = tasks.filter((t) => !done.includes(t.id));
  const completed = tasks.filter((t) => done.includes(t.id));

  return (
    <div ref={list}>
      <Heading id="pending" title={copy.list.pending} count={pending.length} />
      <ul>
        {pending.map((task) => (
          <Row key={task.id} task={task} onToggle={toggle} />
        ))}
      </ul>
      {completed.length > 0 && (
        <>
          <Heading id="completed" title={copy.list.completed} count={completed.length} />
          <ul>
            {completed.map((task) => (
              <Row key={task.id} task={task} done onToggle={toggle} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

const rows = (list: HTMLElement) => list.querySelectorAll<HTMLElement>("[data-row]");

function rowTops(list: HTMLElement): Map<string, number> {
  return new Map([...rows(list)].map((r) => [r.dataset.row!, r.getBoundingClientRect().top]));
}

function Heading({ id, title, count }: { id: string; title: string; count: number }) {
  return (
    <h3
      data-row={id}
      className="mt-6 mb-2 flex items-center gap-2 text-small leading-[1.4] font-semibold tracking-wider text-stone-600 uppercase"
    >
      {title}
      <span className="rounded-full bg-stone-900/8 px-2 py-0.5 text-tag font-medium tracking-normal">
        {count}
      </span>
    </h3>
  );
}

function Row({
  task,
  done = false,
  onToggle,
}: {
  task: ExampleTask;
  done?: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <li data-row={task.id} className={`${rowBase} py-3.5`}>
      <button
        type="button"
        onClick={() => onToggle(task.id)}
        aria-label={`${done ? copy.labels.uncheck : copy.labels.complete} ${task.title}`}
        className={`relative mt-0.5 grid size-5 flex-none place-items-center rounded-full border-2 text-white transition-colors duration-200 after:absolute after:-inset-3 motion-reduce:transition-none ${
          done ? "border-accent bg-accent" : "border-muted hover:border-accent"
        }`}
      >
        {done && (
          <svg viewBox="0 0 12 12" fill="none" aria-hidden="true" className="size-3">
            <path d="M2 6L5 9L10 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>
      <div>
        <span className={done ? rowTitleDone : rowTitle}>{task.title}</span>
        {(task.recurring || task.carried) && (
          <Badges>
            {task.carried && <CarriedBadge {...copy.labels.carriedFrom} />}
            {task.recurring && <RecurringBadge />}
          </Badges>
        )}
      </div>
    </li>
  );
}
