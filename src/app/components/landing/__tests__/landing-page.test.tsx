import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({}) }));
vi.mock("@/app/actions", () => ({ createTaskAction: vi.fn() }));
vi.mock("@/lib/queries/daily", () => ({ dailyTasksQuery: {} }));

import { copy } from "../copy";
import { LandingPage } from "../landing-page";

const html = renderToStaticMarkup(<LandingPage titleLimit={75} />);
const text = html
  .replace(/<[^>]+>/g, "")
  .replaceAll("&#x27;", "'");

describe("the landing page's server HTML", () => {
  it("has one h1", () => {
    expect(html.match(/<h1/g)).toHaveLength(1);
  });

  it("has all the text, with words in place of the dates only the browser knows", () => {
    const { hero, day, nextMorning, history, end, tasks } = copy;
    for (const words of [
      hero.title, hero.lede, hero.note,
      day.title, day.text, day.caption,
      nextMorning.title, nextMorning.text, nextMorning.caption,
      history.title.before + history.title.fallback + history.title.after, history.text, history.caption,
      end.title,
      ...Object.values(tasks),
      "Yesterday", "Two days ago", "Three days ago",
    ]) {
      expect(text).toContain(words);
    }
  });

  it("links to sign in", () => {
    expect(html).toContain('href="/login"');
  });
});
