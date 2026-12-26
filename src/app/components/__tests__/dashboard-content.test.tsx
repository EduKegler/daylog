import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const mockTasks = vi.hoisted(() => ({ current: [] as { id: string; status: string }[] }));
vi.mock("@/lib/queries/daily", () => ({
  useDailyTasks: () => ({ data: { today: "", tasks: mockTasks.current }, isLoading: false }),
}));
const hydrated = vi.hoisted(() => ({ current: true }));
vi.mock("@/lib/use-hydrated", () => ({ useHydrated: () => hydrated.current }));
vi.mock("../task-form/task-form", () => ({ TaskForm: () => null }));
vi.mock("../task-item", () => ({ TaskItem: () => null }));

import { DashboardContent } from "../dashboard-content";
import { DashboardSkeleton } from "../dashboard-skeleton";

function render(statuses: string[]): string {
  mockTasks.current = statuses.map((status, i) => ({ id: String(i), status }));
  return renderToStaticMarkup(<DashboardContent />);
}

describe("DashboardContent with nothing pending", () => {
  it("says all clear only when something was completed", () => {
    expect(render(["COMPLETED"])).toContain("All clear!");
  });

  it("doesn't claim anything was completed when there are no tasks", () => {
    const html = render([]);
    expect(html).toContain("No tasks for today yet.");
    expect(html).not.toContain("All clear!");
  });
});

describe("DashboardContent while hydrating", () => {
  it("renders the skeleton the server sent, even with the tasks already here", () => {
    hydrated.current = false;
    const html = render(["PENDING"]);
    hydrated.current = true;
    expect(html).toBe(renderToStaticMarkup(<DashboardSkeleton />));
  });
});
