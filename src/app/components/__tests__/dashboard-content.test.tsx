import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const mockTasks = vi.hoisted(() => ({ current: [] as { id: string; status: string }[] }));
vi.mock("@/lib/queries/daily", () => ({
  useDailyTasks: () => ({ data: { today: "", tasks: mockTasks.current }, isLoading: false }),
}));
vi.mock("../task-form/task-form", () => ({ TaskForm: () => null }));
vi.mock("../task-item", () => ({ TaskItem: () => null }));

import { DashboardContent } from "../dashboard-content";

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
