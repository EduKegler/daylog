import { copy } from "./copy";
import { ExampleDate } from "./example-date";
import {
  Badges,
  CarriedBadge,
  MovedBadge,
  RecurringBadge,
  rowBase,
  rowTitle,
  rowTitleDone,
} from "./example-parts";

type PastTask = {
  title: string;
  status: "done" | "missed" | "moved";
  recurring?: boolean;
  carried?: boolean;
};

const { tasks } = copy;

const days: { offset: number; fallback: string; open?: boolean; tasks: PastTask[] }[] = [
  {
    offset: 2,
    fallback: "Yesterday",
    tasks: [
      { title: tasks.dog, status: "done", recurring: true },
      { title: tasks.guitar, status: "done", recurring: true },
      { title: tasks.dinner, status: "done" },
    ],
  },
  {
    offset: 1,
    fallback: "Two days ago",
    tasks: [
      { title: tasks.guitar, status: "missed", recurring: true },
      { title: tasks.dentist, status: "done", carried: true },
      { title: tasks.dog, status: "done", recurring: true },
      { title: tasks.tap, status: "done" },
      { title: tasks.dad, status: "done" },
    ],
  },
  {
    offset: 0,
    fallback: "Three days ago",
    open: true,
    tasks: [
      { title: tasks.dog, status: "done", recurring: true },
      { title: tasks.lease, status: "done" },
      { title: tasks.guitar, status: "done", recurring: true },
      { title: tasks.dentist, status: "moved" },
    ],
  },
];

const statuses = {
  done: { icon: "✓", label: "Done:", color: "text-accent" },
  missed: { icon: <span className="block h-[1.5px] w-3 bg-current" />, label: "Not done:", color: "text-stone-600" },
  moved: { icon: "↗", label: "Moved to the next day:", color: "text-accent-hover" },
};

export function ExampleHistory() {
  return days.map((day) => {
    const done = day.tasks.filter((t) => t.status === "done").length;
    return (
      <details
        key={day.offset}
        open={day.open}
        className="group border-b-2 border-stone-900/13 py-5.5 [interpolate-size:allow-keywords] details-content:h-0 details-content:overflow-clip details-content:transition-[height,content-visibility] details-content:transition-discrete details-content:duration-200 open:details-content:h-auto motion-reduce:details-content:transition-none"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
          <h3 className="font-display text-heading leading-[1.3]">
            <ExampleDate offset={day.offset} format="long" fallback={day.fallback} />
          </h3>
          <span className="flex items-center gap-2 text-small font-medium whitespace-nowrap text-stone-600">
            {done}/{day.tasks.length} · {Math.round((done / day.tasks.length) * 100)}%
            <svg
              viewBox="0 0 14 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="size-3.5 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
            >
              <path d="M3.5 5.25 7 8.75l3.5-3.5" />
            </svg>
          </span>
        </summary>
        <ul className="pt-2.5">
          {day.tasks.map((task) => (
            <PastRow key={task.title} task={task} />
          ))}
        </ul>
      </details>
    );
  });
}

function PastRow({ task }: { task: PastTask }) {
  const { icon, label, color } = statuses[task.status];
  return (
    <li className={`${rowBase} py-2 last:border-b-0 last:pb-0`}>
      <span className={`grid h-5.5 w-5 flex-none place-items-center text-small font-semibold ${color}`}>
        <span aria-hidden="true">{icon}</span>
        <span className="sr-only">{label}</span>
      </span>
      <div>
        <span className={task.status === "done" ? rowTitleDone : rowTitle}>{task.title}</span>
        {(task.recurring || task.carried || task.status === "moved") && (
          <Badges>
            {task.carried && <CarriedBadge label="Originally on" fallback="the day before" />}
            {task.recurring && <RecurringBadge />}
            {task.status === "moved" && <MovedBadge />}
          </Badges>
        )}
      </div>
    </li>
  );
}
