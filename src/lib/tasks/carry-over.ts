import type { Prisma } from "@/generated/prisma/client";
import type { OwnerFilter } from "@/lib/auth/owner-context";

/**
 * Brings an owner's list to `today` and returns how many tasks came along, or
 * null if the owner is gone. Runs inside the caller's transaction.
 *
 * The lock makes a second rollover for the same owner wait, and by then the
 * day is already processed. A transaction that needs both locks takes the
 * guest first and the account second, so two of them can't block each other.
 */
export async function rollOverOwner(
  tx: Prisma.TransactionClient,
  owner: OwnerFilter,
  today: Date,
): Promise<number | null> {
  const locked = owner.userId
    ? await tx.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "User" WHERE "id" = ${owner.userId} FOR UPDATE`
    : await tx.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "GuestSession" WHERE "id" = ${owner.guestSessionId} FOR UPDATE`;
  if (locked.length === 0) return null;

  // Read after the lock: the caller's copy may be from before another rollover.
  const select = { lastProcessedDate: true };
  const { lastProcessedDate } = owner.userId
    ? await tx.user.findUniqueOrThrow({ where: { id: owner.userId }, select })
    : await tx.guestSession.findUniqueOrThrow({ where: { id: owner.guestSessionId }, select });

  if (lastProcessedDate && lastProcessedDate.getTime() >= today.getTime()) return 0;

  const carriedOver = await carryOverPendingTasks(tx, owner, lastProcessedDate, today);

  const data = { lastProcessedDate: today };
  if (owner.userId) {
    await tx.user.update({ where: { id: owner.userId }, data });
  } else {
    await tx.guestSession.update({ where: { id: owner.guestSessionId }, data });
  }

  return carriedOver;
}

/**
 * Copies the manual tasks left pending before `today` to `today` and marks the
 * originals as SKIPPED.
 *
 * `from` is the last processed day. Anything pending before it stays in
 * History on purpose, so old tasks don't all come back at once. It's null when
 * the list was never opened: then no day was processed and every task counts.
 */
async function carryOverPendingTasks(
  tx: Prisma.TransactionClient,
  owner: OwnerFilter,
  from: Date | null,
  today: Date,
): Promise<number> {
  const pending = await tx.dailyTask.findMany({
    where: {
      ...owner,
      scheduledDate: from ? { gte: from, lt: today } : { lt: today },
      sourceType: "MANUAL",
      status: "PENDING",
    },
    include: { tags: { select: { id: true } } },
  });

  if (pending.length === 0) return 0;

  for (const task of pending) {
    await tx.dailyTask.create({
      data: {
        ...owner,
        sourceType: "MANUAL",
        title: task.title,
        description: task.description,
        scheduledDate: today,
        originalDate: task.originalDate ?? task.scheduledDate,
        tags: { connect: task.tags.map((t) => ({ id: t.id })) },
      },
    });
  }

  await tx.dailyTask.updateMany({
    where: { id: { in: pending.map((t) => t.id) } },
    data: { status: "SKIPPED" },
  });

  return pending.length;
}
