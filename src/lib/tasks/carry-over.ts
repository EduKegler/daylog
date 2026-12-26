import type { Prisma } from "@/generated/prisma/client";
import type { OwnerFilter } from "@/lib/auth/owner-context";

/**
 * Copies the manual tasks left pending on `from` to `today` and marks the
 * originals as SKIPPED. Runs inside the caller's transaction.
 */
export async function carryOverPendingTasks(
  tx: Prisma.TransactionClient,
  owner: OwnerFilter,
  from: Date,
  today: Date,
): Promise<number> {
  const pending = await tx.dailyTask.findMany({
    where: {
      ...owner,
      scheduledDate: from,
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
