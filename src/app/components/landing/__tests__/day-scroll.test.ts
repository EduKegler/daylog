import { describe, it, expect } from "vitest";
import { momentAt, stages, type DayMarks } from "../day-scroll";

const marks: DayMarks = {
  day: 600,
  listTop: 900,
  listEnd: 1300,
  night: 1400,
  dawn: 1700,
  history: 2000,
  end: 2600,
};

const paper = { noon: "rgb(247,246,243)", dusk: "rgb(240,229,211)", night: "rgb(226,214,196)" };

describe("momentAt", () => {
  it("starts at noon with the sun up", () => {
    expect(momentAt(300, marks)).toEqual({ paper: paper.noon, sunset: 0, rays: 1, stage: 0 });
  });

  it("is darkest at night, with the sun down and no rays", () => {
    expect(momentAt(marks.night - 1, marks)).toMatchObject({ paper: paper.night, sunset: 1, rays: 0 });
  });

  it("is back to noon by the next morning's list", () => {
    expect(momentAt(marks.dawn, marks)).toMatchObject({ paper: paper.noon, sunset: 0, rays: 1 });
  });

  it("goes through every stage in order, and back on the way up", () => {
    const lines = Array.from({ length: 60 }, (_, i) => i * 50);
    const down = lines.map((line) => momentAt(line, marks).stage);

    expect([...new Set(down)]).toEqual(stages.map((_, i) => i));
    expect(down).toEqual([...down].sort());
  });
});
