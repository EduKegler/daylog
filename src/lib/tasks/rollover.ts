import { prisma } from "@/lib/db/prisma";
import type { OwnerContext, OwnerFilter } from "@/lib/auth/owner-context";
import { buildOwnerFilter } from "@/lib/auth/owner-context";
import { carryOverPendingTasks } from "@/lib/tasks/carry-over";

export type RolloverResult = {
  carriedOver: number;
};

export async function processRollover(
  ctx: OwnerContext,
  lastProcessedDate: Date | null,
  today: Date,
): Promise<RolloverResult> {
  const filter: OwnerFilter = buildOwnerFilter(ctx);

  // Primeiro acesso: apenas marca o dia
  if (lastProcessedDate === null) {
    if (ctx.type === "user") {
      await prisma.user.update({
        where: { id: ctx.userId },
        data: { lastProcessedDate: today },
      });
    } else {
      await prisma.guestSession.update({
        where: { id: ctx.guestSessionId },
        data: { lastProcessedDate: today },
      });
    }
    return { carriedOver: 0 };
  }

  // Already processed today: no-op
  if (lastProcessedDate.getTime() >= today.getTime()) {
    return { carriedOver: 0 };
  }

  // Atomic transaction: create carry-overs + mark sources as SKIPPED + update lastProcessedDate
  const carriedOver = await prisma.$transaction(async (tx) => {
    const count = await carryOverPendingTasks(tx, filter, lastProcessedDate, today);
    if (ctx.type === "user") {
      await tx.user.update({
        where: { id: ctx.userId },
        data: { lastProcessedDate: today },
      });
    } else {
      await tx.guestSession.update({
        where: { id: ctx.guestSessionId },
        data: { lastProcessedDate: today },
      });
    }
    return count;
  });

  return { carriedOver };
}
