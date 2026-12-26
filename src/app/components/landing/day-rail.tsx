"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MarkCheck, MarkDisc, MarkPage, MarkRays } from "../daylog-icon";
import { copy } from "./copy";
import { formatDay, useToday } from "./dates";
import { focusLine, momentAt, stages, type DayMarks } from "./day-scroll";
import { prefersReducedMotion, settle } from "./motion";

const SUN_DROP = 165;

/**
 * The mark and the date that stay on screen while the page scrolls through the
 * example. Scrolling sets the sun in the mark, turns the date and changes the
 * colour of the page's paper.
 */
export function DayRail() {
  const rail = useRef<HTMLDivElement>(null);
  const sun = useRef<SVGGElement>(null);
  const rays = useRef<SVGGElement>(null);
  const theme = useRef<HTMLMetaElement>(null);
  const [stage, setStage] = useState(0);
  const today = useToday();

  useEffect(() => {
    const page = rail.current!.closest("main")!;
    const root = document.documentElement;
    let marks: DayMarks;
    let frame = 0;

    function paint() {
      frame = 0;
      const moment = momentAt(window.scrollY + focusLine(), marks);
      root.style.setProperty("--paper", moment.paper);
      theme.current!.content = moment.paper;
      sun.current!.style.transform = `translateY(${moment.sunset * SUN_DROP}px)`;
      rays.current!.style.opacity = String(moment.rays);
      setStage(window.scrollY < 40 ? 0 : moment.stage);
    }
    function schedule() {
      frame ||= requestAnimationFrame(paint);
    }
    function measure() {
      marks = findMarks(page);
      schedule();
    }

    measure();
    // Fonts, rotation and an opened day all change the page's height
    const resize = new ResizeObserver(measure);
    resize.observe(page);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      root.style.removeProperty("--paper");
      resize.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", schedule);
    };
  }, []);

  const { offset, label } = stages[stage];

  return (
    <div
      ref={rail}
      className="sticky top-0 z-2 -mx-6 flex items-center gap-2.5 bg-[var(--paper,var(--color-warm-bg))] px-6 py-3 min-[60rem]:col-start-1 min-[60rem]:row-span-5 min-[60rem]:row-start-1 min-[60rem]:mx-0 min-[60rem]:grid min-[60rem]:grid-cols-[auto_1fr] min-[60rem]:gap-x-4 min-[60rem]:gap-y-0 min-[60rem]:self-start min-[60rem]:bg-transparent min-[60rem]:px-0 min-[60rem]:pt-12 min-[60rem]:pb-0"
    >
      <meta ref={theme} name="theme-color" content="#F7F6F3" />
      <svg
        viewBox="40 30 784 784"
        aria-hidden="true"
        data-hand-over="mark"
        className="block size-10 flex-none min-[60rem]:-ml-1.5 min-[60rem]:size-19"
      >
        {/* Everything above the check: the sun sets behind it */}
        <clipPath id="landing-sky">
          <path d="M0-60H824V130L754 134L696 160L564 256L380 418H374L182 330L156 340H110Z" />
        </clipPath>
        <g transform="translate(0,57)">
          <MarkPage />
          <g clipPath="url(#landing-sky)">
            <g ref={sun} className="transition-transform duration-[350ms] ease-linear motion-reduce:transition-none">
              <MarkDisc />
              <g ref={rays} className="transition-opacity duration-[350ms] ease-linear motion-reduce:transition-none">
                <MarkRays />
              </g>
            </g>
          </g>
          <MarkCheck />
        </g>
      </svg>
      <div className="min-[60rem]:contents">
        <div data-hand-over="name" className="w-fit font-display text-2xl leading-none min-[60rem]:text-4xl min-[60rem]:leading-none">
          {copy.name}
        </div>
        <div
          aria-hidden="true"
          className="mt-0.5 flex gap-[.3em] text-small leading-[1.35] text-stone-600 min-[60rem]:col-span-full min-[60rem]:mt-[calc(clamp(8rem,23svh,13rem)-6.05rem)] min-[60rem]:font-display min-[60rem]:text-date min-[60rem]:leading-[1.12] min-[60rem]:text-stone-900 min-[60rem]:block"
        >
          <Turning order={stage}>
            {today ? formatDay(today, offset, "weekday") : stages[0].label}
            {today && <span className="min-[60rem]:hidden">,</span>}
          </Turning>
          <Turning order={stage} className="min-[60rem]:text-stone-600">
            {today ? formatDay(today, offset, "monthDay") : "\u00a0"}
          </Turning>
          <Turning
            order={stage}
            className="hidden min-[60rem]:mt-3 min-[60rem]:grid min-[60rem]:font-body min-[60rem]:text-subtext min-[60rem]:leading-normal min-[60rem]:tracking-normal min-[60rem]:text-stone-600"
          >
            {today ? label : "\u00a0"}
          </Turning>
        </div>
      </div>
    </div>
  );
}

function findMarks(page: HTMLElement): DayMarks {
  const y = (selector: string, edge: "top" | "bottom" = "top") =>
    page.querySelector(selector)!.getBoundingClientRect()[edge] + window.scrollY;

  const listEnd = y("[data-scene=day] figure", "bottom");
  return {
    day: y("[data-scene=day] h2") - 80,
    listTop: y("[data-scene=day] figure"),
    listEnd,
    night: (listEnd + y("[data-scene=next-morning] h2")) / 2,
    dawn: y("[data-scene=next-morning] figure"),
    history: y("[data-scene=history] h2") - 60,
    // On a tall screen the last heading may never reach the line, the bottom of the page counts too
    end: Math.min(
      y("[data-scene=end] h2"),
      document.documentElement.scrollHeight - window.innerHeight * 0.44,
    ),
  };
}

/** One line of text that turns like a calendar page when it changes. */
function Turning({
  order,
  className = "",
  children,
}: {
  order: number;
  className?: string;
  children: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const last = useRef<{ order: number; line: Node } | null>(null);

  useLayoutEffect(() => {
    const line = box.current!.firstElementChild!;
    const previous = last.current;
    last.current = { order, line: line.cloneNode(true) };

    const changed = previous && previous.line.textContent !== line.textContent;
    if (!changed || prefersReducedMotion()) return;

    const from = order < previous.order ? -105 : 105;
    const options = { duration: 420, easing: settle };
    const leaving = previous.line as HTMLElement;
    box.current!.append(leaving);
    leaving.animate(
      { transform: ["none", `translateY(${-from}%)`], opacity: [1, 0] },
      { ...options, fill: "forwards" },
    ).onfinish = () => leaving.remove();
    line.animate({ transform: [`translateY(${from}%)`, "none"], opacity: [0, 1] }, options);
    return () => leaving.remove();
  });

  return (
    <div ref={box} className={`grid overflow-hidden ${className}`}>
      <span className="col-start-1 row-start-1 whitespace-nowrap">{children}</span>
    </div>
  );
}
