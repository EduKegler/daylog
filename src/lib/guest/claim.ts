import { prisma } from "@/lib/db/prisma";
import { carryOverPendingTasks } from "@/lib/tasks/carry-over";

/**
 * Moves everything a guest has to an account and removes the guest session.
 *
 * All or nothing, and safe to call again: the lock makes a second request wait
 * for the first one, and by then the session is gone and there is nothing to
 * move. It also holds back a task the guest is adding in another tab, which
 * would otherwise be deleted along with the session.
 */
export async function claimGuestData(
  guestSessionId: string,
  userId: string,
  today: Date,
): Promise<{ claimedDailyTasks: number; claimedRecurringTasks: number }> {
  const result = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "GuestSession" WHERE "id" = ${guestSessionId} FOR UPDATE`;

    if (locked.length === 0) {
      return { claimedDailyTasks: 0, claimedRecurringTasks: 0 };
    }

    // The account's own rollover never looks at the guest's last day, so
    // tasks left pending there have to come to today before they change owner.
    const { lastProcessedDate } = await tx.guestSession.findUniqueOrThrow({
      where: { id: guestSessionId },
      select: { lastProcessedDate: true },
    });
    if (lastProcessedDate && lastProcessedDate.getTime() < today.getTime()) {
      await carryOverPendingTasks(tx, { guestSessionId }, lastProcessedDate, today);
    }

    const dailyResult = await tx.dailyTask.updateMany({
      where: { guestSessionId },
      data: { userId, guestSessionId: null },
    });

    const recurringResult = await tx.recurringTask.updateMany({
      where: { guestSessionId },
      data: { userId, guestSessionId: null },
    });

    const guestTags = await tx.tag.findMany({ where: { guestSessionId } });
    const userTags = await tx.tag.findMany({ where: { userId } });
    const userTagsByName = new Map(userTags.map((t) => [t.name.toLowerCase(), t]));

    for (const guestTag of guestTags) {
      const existingUserTag = userTagsByName.get(guestTag.name.toLowerCase());

      if (existingUserTag) {
        await tx.$executeRaw`UPDATE "_DailyTaskToTag" SET "B" = ${existingUserTag.id} WHERE "B" = ${guestTag.id}`;
        await tx.$executeRaw`UPDATE "_RecurringTaskToTag" SET "B" = ${existingUserTag.id} WHERE "B" = ${guestTag.id}`;
        await tx.tag.delete({ where: { id: guestTag.id } });
      } else {
        await tx.tag.update({
          where: { id: guestTag.id },
          data: { guestSessionId: null, userId },
        });
      }
    }

    await tx.guestSession.delete({
      where: { id: guestSessionId },
    });

    return {
      claimedDailyTasks: dailyResult.count,
      claimedRecurringTasks: recurringResult.count,
    };
  });

  return result;
}
