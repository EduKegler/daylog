import { cookies } from "next/headers";
import { prisma } from "@/lib/db/prisma";
import { getUserLocalDate } from "@/lib/tasks/generation";
import { GUEST_SESSION_COOKIE } from "./constants";

/**
 * Whether this browser has a guest list to open. Only reads, since a page can't
 * change cookies while it renders.
 *
 * A guest who deleted everything still has a list for the rest of the day they
 * opened it, so deleting the last task doesn't take the app away.
 *
 * If the check fails the answer is yes: better an empty list than hiding one.
 */
export async function hasGuestList(): Promise<boolean> {
  const cookieStore = await cookies();
  const guestSessionId = cookieStore.get(GUEST_SESSION_COOKIE)?.value;
  if (!guestSessionId) return false;

  try {
    const session = await prisma.guestSession.findUnique({
      where: { id: guestSessionId },
      select: {
        expiresAt: true,
        timezone: true,
        lastProcessedDate: true,
        dailyTasks: { where: { status: { not: "DISMISSED" } }, select: { id: true }, take: 1 },
        recurringTasks: { select: { id: true }, take: 1 },
      },
    });
    if (!session || session.expiresAt < new Date()) return false;
    if (session.dailyTasks.length > 0 || session.recurringTasks.length > 0) return true;

    const today = getUserLocalDate(session.timezone);
    return session.lastProcessedDate !== null && session.lastProcessedDate >= today;
  } catch (error) {
    console.error("[hasGuestList] Check failed, showing the app", {
      name: (error as Error).name,
      code: (error as { code?: string }).code,
    });
    return true;
  }
}
