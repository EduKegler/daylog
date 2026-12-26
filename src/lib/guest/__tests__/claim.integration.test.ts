import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from "vitest";
import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import type { PrismaClient } from "@/generated/prisma/client";

/**
 * Row locks can't be tested with mocks, so this file needs a real Postgres.
 * It deletes every guest and user it finds: point it at a throwaway database.
 *
 *   DATABASE_URL=$TEST_DATABASE_URL pnpm prisma db push
 *   TEST_DATABASE_URL=... pnpm vitest run claim.integration
 */
const url = process.env.TEST_DATABASE_URL;

const db = vi.hoisted(() => ({ prisma: undefined as unknown as PrismaClient }));
vi.mock("@/lib/db/prisma", () => db);

import { claimGuestData } from "../claim";

const yesterday = new Date("2026-03-08T00:00:00.000Z");
const today = new Date("2026-03-09T00:00:00.000Z");

describe.skipIf(!url)("claimGuestData on Postgres", () => {
  beforeAll(async () => {
    const { PrismaClient } = await import("@/generated/prisma/client");
    db.prisma = new PrismaClient({
      adapter: new PrismaPg(new pg.Pool({ connectionString: url, max: 5 })),
    });
  });

  afterAll(() => db.prisma.$disconnect());

  beforeEach(async () => {
    await db.prisma.guestSession.deleteMany();
    await db.prisma.user.deleteMany();
  });

  async function seed(lastProcessedDate: Date) {
    const user = await db.prisma.user.create({ data: {} });
    await db.prisma.tag.create({ data: { userId: user.id, name: "home", color: "sky" } });

    const guest = await db.prisma.guestSession.create({
      data: { lastProcessedDate, expiresAt: new Date(Date.now() + 86_400_000) },
    });
    const owner = { guestSessionId: guest.id };
    const home = await db.prisma.tag.create({ data: { ...owner, name: "home", color: "rose" } });
    const work = await db.prisma.tag.create({ data: { ...owner, name: "work", color: "lime" } });
    const tags = { connect: [{ id: home.id }, { id: work.id }] };

    await db.prisma.recurringTask.create({
      data: { ...owner, title: "Walk the dog", recurrenceType: "DAILY", tags },
    });
    await db.prisma.dailyTask.create({
      data: { ...owner, title: "Book the dentist", sourceType: "MANUAL", scheduledDate: lastProcessedDate, tags },
    });
    await db.prisma.dailyTask.create({
      data: { ...owner, title: "Send the lease", sourceType: "MANUAL", scheduledDate: lastProcessedDate, status: "COMPLETED" },
    });
    return { userId: user.id, guestId: guest.id };
  }

  async function accountData(userId: string) {
    const [daily, recurring, tags] = await Promise.all([
      db.prisma.dailyTask.findMany({ where: { userId }, include: { tags: true } }),
      db.prisma.recurringTask.findMany({ where: { userId }, include: { tags: true } }),
      db.prisma.tag.findMany({ where: { userId } }),
    ]);
    const names = (list: { name: string }[]) => list.map((t) => t.name).sort().join();
    return {
      daily: daily
        .map((t) => `${t.scheduledDate.toISOString().slice(0, 10)} ${t.status} ${t.title} [${names(t.tags)}]`)
        .sort(),
      recurring: recurring.map((t) => `${t.title} [${names(t.tags)}]`),
      tags: names(tags),
    };
  }

  it("moves each thing once when several requests arrive together", async () => {
    const { userId, guestId } = await seed(yesterday);

    const results = await Promise.all(
      Array.from({ length: 4 }, () => claimGuestData(guestId, userId, today)),
    );

    expect(results.filter((r) => r.claimedDailyTasks > 0)).toHaveLength(1);
    expect(await accountData(userId)).toEqual({
      daily: [
        "2026-03-08 COMPLETED Send the lease []",
        "2026-03-08 SKIPPED Book the dentist [home,work]",
        "2026-03-09 PENDING Book the dentist [home,work]",
      ],
      recurring: ["Walk the dog [home,work]"],
      tags: "home,work",
    });
    expect(await db.prisma.guestSession.count()).toBe(0);
    expect(await db.prisma.tag.count()).toBe(2);
  });

  it("leaves everything with the guest when it fails halfway, then moves it", async () => {
    const { guestId, userId } = await seed(today);

    await expect(claimGuestData(guestId, "no-such-user", today)).rejects.toThrow();
    expect(await db.prisma.dailyTask.count({ where: { guestSessionId: guestId } })).toBe(2);
    expect(await db.prisma.tag.count({ where: { guestSessionId: guestId } })).toBe(2);

    await claimGuestData(guestId, userId, today);
    expect((await accountData(userId)).daily).toEqual([
      "2026-03-09 COMPLETED Send the lease []",
      "2026-03-09 PENDING Book the dentist [home,work]",
    ]);
  });
});
