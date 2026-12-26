import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockCookieStore = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => mockCookieStore }));

const mockPrisma = vi.hoisted(() => ({ guestSession: { findUnique: vi.fn() } }));
vi.mock("@/lib/db/prisma", () => ({ prisma: mockPrisma }));

import { hasGuestList } from "../list";

const session = {
  expiresAt: new Date("2026-04-01T00:00:00.000Z"),
  timezone: "UTC",
  lastProcessedDate: null as Date | null,
  dailyTasks: [] as { id: string }[],
  recurringTasks: [] as { id: string }[],
};

describe("hasGuestList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ now: new Date("2026-03-09T15:00:00.000Z") });
    mockCookieStore.get.mockReturnValue({ value: "guest-1" });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("is false without a guest cookie, and doesn't touch the database", async () => {
    mockCookieStore.get.mockReturnValue(undefined);

    expect(await hasGuestList()).toBe(false);
    expect(mockPrisma.guestSession.findUnique).not.toHaveBeenCalled();
  });

  it.each([
    ["the session is gone", null, false],
    ["the session expired", { ...session, dailyTasks: [{ id: "1" }], expiresAt: new Date("2026-03-01") }, false],
    ["there are no tasks and the list was never opened", session, false],
    ["there is a task", { ...session, dailyTasks: [{ id: "1" }] }, true],
    ["there is only a recurring task", { ...session, recurringTasks: [{ id: "1" }] }, true],
    ["everything was deleted today", { ...session, lastProcessedDate: new Date("2026-03-09") }, true],
    ["everything was deleted yesterday", { ...session, lastProcessedDate: new Date("2026-03-08") }, false],
  ])("when %s", async (_case, found, expected) => {
    mockPrisma.guestSession.findUnique.mockResolvedValue(found);

    expect(await hasGuestList()).toBe(expected);
  });

  it("is true when the check fails, so nobody loses sight of their list", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockPrisma.guestSession.findUnique.mockRejectedValue(new Error("Connection lost"));

    expect(await hasGuestList()).toBe(true);
  });
});
