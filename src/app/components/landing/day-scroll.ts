import { copy } from "./copy";

type Rgb = [number, number, number];

// Paper tones, documented in DESIGN.md
const NOON: Rgb = [247, 246, 243];
const DUSK: Rgb = [240, 229, 211];
const NIGHT: Rgb = [226, 214, 196];

/** `offset` is how many days after the example day each stage happens. */
export const stages = [
  { offset: 0, label: copy.stages.start },
  { offset: 0, label: copy.stages.morning },
  { offset: 0, label: copy.stages.evening },
  { offset: 1, label: copy.stages.nextMorning },
  { offset: 3, label: copy.stages.threeDaysLater },
  { offset: 0, label: copy.stages.end },
];

/** Where each part of the day starts on the page, in pixels from the top. */
export type DayMarks = {
  day: number;
  listTop: number;
  listEnd: number;
  night: number;
  dawn: number;
  history: number;
  end: number;
};

export type DayMoment = {
  paper: string;
  /** 0 with the sun up, 1 with the sun behind the check */
  sunset: number;
  rays: number;
  stage: number;
};

/** How far down the screen is the line that the day follows, a bit below the middle. */
export const focusLine = () => window.innerHeight * 0.6;

export const clamp = (x: number) => Math.min(1, Math.max(0, x));

function ease(from: number, to: number, x: number): number {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
}

const mix = (a: Rgb, b: Rgb, t: number) => a.map((v, i) => v + (b[i] - v) * t) as Rgb;

export function momentAt(line: number, marks: DayMarks): DayMoment {
  const { listTop, listEnd, night, dawn } = marks;

  let paper = mix(NOON, DUSK, ease(listTop, listEnd, line));
  paper = mix(paper, NIGHT, ease(listEnd - 60, night, line));
  paper = mix(paper, NOON, ease(night, dawn, line));

  const sunset =
    line < night ? ease(listTop + 40, night - 20, line) : 1 - ease(night + 20, dawn, line);

  return {
    paper: `rgb(${paper.map(Math.round).join()})`,
    sunset,
    rays: 1 - ease(0.05, 0.5, sunset),
    stage: stageAt(line, marks),
  };
}

function stageAt(line: number, marks: DayMarks): number {
  if (line < marks.day) return 0;
  if (line < marks.listTop + (marks.listEnd - marks.listTop) * 0.55) return 1;
  if (line < marks.night) return 2;
  if (line < marks.history) return 3;
  if (line < marks.end) return 4;
  return 5;
}
