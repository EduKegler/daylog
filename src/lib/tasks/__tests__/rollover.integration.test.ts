import { describe, it, expect, vi, beforeAll, beforeEach, afterAll, afterEach } from "vitest";
import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import type { PrismaClient } from "@/generated/prisma/client";
import type { OwnerContext, OwnerFilter } from "@/lib/auth/owner-context";

/**
 * Day changes against a real Postgres, through the same entry points the app
 * uses. It deletes every guest and user it finds: point it at a throwaway
 * database.
 *
 *   DATABASE_URL=$TEST_DATABASE_URL pnpm prisma db push
 *   TEST_DATABASE_URL=... pnpm vitest run integration
 */
const url = process.env.TEST_DATABASE_URL;

const db = vi.hoisted(() => ({ prisma: undefined as unknown as PrismaClient }));
const session = vi.hoisted(() => ({ ctx: null as OwnerContext | null }));

vi.mock("@/lib/db/prisma", () => db);
vi.mock("@/lib/auth/owner-context", () => ({
  resolveOwnerContext: async () => session.ctx,
  buildOwnerFilter: (ctx: OwnerContext): OwnerFilter =>
    ctx.type === "user" ? { userId: ctx.userId } : { guestSessionId: ctx.guestSessionId },
}));

import { GET as openList } from "@/app/api/tasks/daily/route";
import { claimGuestData } from "@/lib/guest/claim";
import { processCronRollover } from "../cron-rollover";

const day = (d: number) => new Date(Date.UTC(2026, 2, d));
const MON = day(9);
const TUE = day(10);
const WED = day(11);
const FRI = day(13);
const JANUARY = new Date("2026-01-05T00:00:00.000Z");
const timezone = "UTC";

describe.skipIf(!url)("day change on Postgres", () => {
  beforeAll(async () => {
    const { PrismaClient } = await import("@/generated/prisma/client");
    db.prisma = new PrismaClient({
      adapter: new PrismaPg(new pg.Pool({ connectionString: url, max: 10 })),
    });
  });

  afterAll(() => db.prisma.$disconnect());

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-03-13T15:00:00.000Z") });
    await db.prisma.guestSession.deleteMany();
    await db.prisma.user.deleteMany();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function createOwner(
    type: OwnerContext["type"],
    lastProcessedDate: Date | null,
  ): Promise<{ ctx: OwnerContext; owner: OwnerFilter }> {
    if (type === "user") {
      const { id } = await db.prisma.user.create({ data: { lastProcessedDate, timezone } });
      return { ctx: { type, userId: id, timezone }, owner: { userId: id } };
    }
    const { id } = await db.prisma.guestSession.create({
      data: { lastProcessedDate, timezone, expiresAt: new Date("2026-04-09") },
    });
    return { ctx: { type, guestSessionId: id, timezone }, owner: { guestSessionId: id } };
  }

  const addTask = (owner: OwnerFilter, title: string, scheduledDate: Date) =>
    db.prisma.dailyTask.create({ data: { ...owner, title, scheduledDate, sourceType: "MANUAL" } });

  async function allTasks() {
    const tasks = await db.prisma.dailyTask.findMany();
    return tasks
      .map((t) => `${t.scheduledDate.toISOString().slice(5, 10)} ${t.status} ${t.title}`)
      .sort();
  }

  describe.each(["guest", "user"] as const)("%s", (type) => {
    it("brings a task planned for a skipped day, and leaves older ones in History", async () => {
      const { ctx, owner } = await createOwner(type, MON);
      await addTask(owner, "Unfinished", MON);
      await addTask(owner, "Planned", WED);
      await addTask(owner, "Next week", day(16));
      await addTask(owner, "Forgotten", JANUARY);

      session.ctx = ctx;
      const { tasks } = await (await openList()).json();

      expect(tasks.map((t: { title: string }) => t.title).sort()).toEqual(["Planned", "Unfinished"]);
      expect(
        tasks.find((t: { title: string }) => t.title === "Planned").originalDate,
      ).toBe(WED.toISOString());
      expect(await allTasks()).toEqual([
        "01-05 PENDING Forgotten",
        "03-09 SKIPPED Unfinished",
        "03-11 SKIPPED Planned",
        "03-13 PENDING Planned",
        "03-13 PENDING Unfinished",
        "03-16 PENDING Next week",
      ]);
    });

    it("brings a planned task when the list was never opened, only for its owner", async () => {
      const { ctx, owner } = await createOwner(type, null);
      const other = await createOwner(type, MON);
      await addTask(owner, "Planned", WED);
      await addTask(other.owner, "Someone else's", WED);

      session.ctx = ctx;
      await openList();

      expect(await allTasks()).toEqual([
        "03-11 PENDING Someone else's",
        "03-11 SKIPPED Planned",
        "03-13 PENDING Planned",
      ]);
    });

    it("carries each task once when several tabs open together", async () => {
      const { ctx, owner } = await createOwner(type, MON);
      await addTask(owner, "One", MON);
      await addTask(owner, "Two", WED);

      session.ctx = ctx;
      await Promise.all(Array.from({ length: 4 }, () => openList()));

      expect(await allTasks()).toEqual([
        "03-09 SKIPPED One",
        "03-11 SKIPPED Two",
        "03-13 PENDING One",
        "03-13 PENDING Two",
      ]);
    });
  });

  it("carries each task once when the nightly job meets an open tab", async () => {
    const { ctx, owner } = await createOwner("user", MON);
    await addTask(owner, "One", MON);
    await addTask(owner, "Two", WED);

    session.ctx = ctx;
    await Promise.all([processCronRollover(), openList(), processCronRollover(), openList()]);

    expect(await allTasks()).toEqual([
      "03-09 SKIPPED One",
      "03-11 SKIPPED Two",
      "03-13 PENDING One",
      "03-13 PENDING Two",
    ]);
  });

  // Repeated because the order the requests reach the locks changes every time.
  it("carries each task once when sign-in meets rollovers of both lists", async () => {
    for (let round = 0; round < 15; round++) {
      await db.prisma.user.deleteMany();
      const guest = await createOwner("guest", MON);
      const account = await createOwner("user", TUE);
      await addTask(guest.owner, "From guest", WED);
      await addTask(account.owner, "From account", WED);
      const claim = () => claimGuestData(guest.owner.guestSessionId!, account.owner.userId!, FRI);
      // resolveOwnerContext runs before the first await, so each call keeps its owner
      const openAs = (ctx: OwnerContext) => {
        session.ctx = ctx;
        // The guest can be gone by the time this tab asks, which is an error today
        return openList().catch((error: Error) => {
          if (!error.message.startsWith("Guest session not found")) throw error;
        });
      };

      await Promise.all([
        openAs(guest.ctx),
        claim(),
        openAs(account.ctx),
        processCronRollover(),
        claim(),
      ]);

      expect(await allTasks()).toEqual([
        "03-11 SKIPPED From account",
        "03-11 SKIPPED From guest",
        "03-13 PENDING From account",
        "03-13 PENDING From guest",
      ]);
      expect(await db.prisma.dailyTask.count({ where: account.owner })).toBe(4);
    }
  });

  it.each([null, new Date("2026-01-01T00:00:00.000Z")])(
    "sign-in doesn't bring back old guest tasks (account last processed: %s)",
    async (lastProcessedDate) => {
      const guest = await createOwner("guest", MON);
      const account = await createOwner("user", lastProcessedDate);
      await addTask(guest.owner, "Forgotten", JANUARY);
      await addTask(guest.owner, "Planned", WED);

      await claimGuestData(guest.owner.guestSessionId!, account.owner.userId!, FRI);
      session.ctx = account.ctx;
      await openList();

      expect(await allTasks()).toEqual([
        "01-05 PENDING Forgotten",
        "03-11 SKIPPED Planned",
        "03-13 PENDING Planned",
      ]);
    },
  );
});
