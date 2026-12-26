import Link from "next/link";
import { copy } from "./copy";
import { DayRail } from "./day-rail";
import { ExampleDate } from "./example-date";
import { ExampleHistory } from "./example-history";
import { ExampleList, type ExampleTask } from "./example-list";
import { TaskStarter } from "./task-starter";

const { tasks } = copy;

// The server sends the end of this day. Scrolling replays it from the morning.
const exampleDay: ExampleTask[] = [
  { id: "dog", title: tasks.dog, recurring: true, done: true },
  { id: "lease", title: tasks.lease, done: true, checkedAt: 0.35 },
  { id: "guitar", title: tasks.guitar, recurring: true, done: true, checkedAt: 0.75 },
  { id: "dentist", title: tasks.dentist },
];

const exampleNextMorning: ExampleTask[] = [
  { id: "dentist", title: tasks.dentist, carried: true },
  { id: "dog", title: tasks.dog, recurring: true },
  { id: "guitar", title: tasks.guitar, recurring: true },
];

/** What "/" shows to someone who doesn't have a list yet. The words are in copy.ts. */
export function LandingPage({ titleLimit }: { titleLimit: number }) {
  return (
    <main data-landing className="relative mx-auto max-w-[71rem] px-6 min-[60rem]:grid min-[60rem]:grid-cols-[15.5rem_minmax(0,44rem)] min-[60rem]:gap-x-26 min-[60rem]:px-10">
      <div className="fixed inset-0 -z-10 bg-[var(--paper,var(--color-warm-bg))] transition-colors duration-[350ms] ease-linear motion-reduce:transition-none" />

      <DayRail />

      <Link
        href="/login"
        className="absolute top-0 right-6 z-3 flex h-16 items-center text-small text-stone-600 transition-colors duration-200 hover:text-accent-hover min-[60rem]:top-13 min-[60rem]:right-10 min-[60rem]:h-auto"
      >
        {copy.signIn}
      </Link>

      <section className="pt-12 pb-20 min-[60rem]:col-start-2 min-[60rem]:pt-[clamp(8rem,23svh,13rem)] min-[60rem]:pb-14">
        <h1 className="font-display text-hero text-balance">{copy.hero.title}</h1>
        <p className="mt-5 max-w-[33rem] text-lg leading-normal text-pretty text-stone-600 min-[60rem]:max-w-[37rem] min-[60rem]:text-xl min-[60rem]:leading-normal">
          {copy.hero.lede}
        </p>
        <TaskStarter maxLength={titleLimit} note={copy.hero.note} />
      </section>

      <Scene name="day" {...copy.day}>
        <ExampleList tasks={exampleDay} />
      </Scene>

      <Scene name="next-morning" {...copy.nextMorning}>
        <ExampleList tasks={exampleNextMorning} />
      </Scene>

      <Scene
        name="history"
        {...copy.history}
        title={
          <>
            {copy.history.title.before}
            <ExampleDate offset={0} format="weekday" fallback={copy.history.title.fallback} />
            {copy.history.title.after}
          </>
        }
      >
        <ExampleHistory />
      </Scene>

      <section data-scene="end" className="pt-20 pb-24 min-[60rem]:col-start-2 min-[60rem]:pt-28 min-[60rem]:pb-36">
        <h2 className="font-display text-closing text-balance">{copy.end.title}</h2>
        <TaskStarter maxLength={titleLimit} />
      </section>
    </main>
  );
}

/** One moment of the example day. `name` is how the rail finds it when the page scrolls. */
function Scene({
  name,
  title,
  text,
  caption,
  children,
}: {
  name: string;
  title: React.ReactNode;
  text: string;
  caption: string;
  children: React.ReactNode;
}) {
  return (
    <section data-scene={name} className="py-18 min-[60rem]:col-start-2 min-[60rem]:py-22">
      <h2 className="max-w-[34rem] font-display text-scene text-balance">{title}</h2>
      <p className="mt-3.5 max-w-[33rem] text-lead text-pretty text-stone-600">{text}</p>
      <figure className="mt-9 [overflow-anchor:none]">
        <figcaption className="text-small text-stone-600">{caption}</figcaption>
        {children}
      </figure>
    </section>
  );
}
