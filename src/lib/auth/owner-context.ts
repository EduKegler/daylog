import { cookies } from "next/headers";
import { getOptionalUser } from "./session";
import { GUEST_CLAIM_MAX_FAILURES, GUEST_SESSION_COOKIE } from "@/lib/guest/constants";
import {
  getGuestSession,
  createGuestSession,
  deleteGuestCookie,
  getGuestClaimFailures,
  setGuestClaimFailures,
  getGuestTimezoneCookie,
} from "@/lib/guest/session";
import { claimGuestData } from "@/lib/guest/claim";
import { getUserLocalDate } from "@/lib/tasks/generation";

export type OwnerContext =
  | { type: "user"; userId: string; timezone: string }
  | { type: "guest"; guestSessionId: string; timezone: string };

export type OwnerFilter =
  | { userId: string; guestSessionId?: undefined }
  | { guestSessionId: string; userId?: undefined };

export function buildOwnerFilter(ctx: OwnerContext): OwnerFilter {
  if (ctx.type === "user") {
    return { userId: ctx.userId };
  }
  return { guestSessionId: ctx.guestSessionId };
}

/**
 * Moves the guest's data to the account. The cookie is the only way back to
 * that data, so it goes away only once the move is done. A failure never
 * blocks the account: the next requests try again, and after a few failures in
 * a row they pause for a minute so a broken move doesn't slow every request.
 */
async function tryClaimGuestData(
  guestSessionId: string,
  user: { id: string; timezone: string },
): Promise<void> {
  const failures = await getGuestClaimFailures();
  if (failures >= GUEST_CLAIM_MAX_FAILURES) return;

  try {
    await claimGuestData(guestSessionId, user.id, getUserLocalDate(user.timezone));
  } catch (error) {
    // Error messages can quote row values, and the session id is a credential.
    // Name and code are enough to find the cause.
    const { name, code, cause } = error as Error & {
      code?: string;
      cause?: { originalCode?: string };
    };
    console.error("[claimGuestData] Guest data not moved, will retry", {
      name,
      code: code ?? cause?.originalCode,
      attempt: failures + 1,
    });
    await setGuestClaimFailures(failures + 1);
    return;
  }

  await deleteGuestCookie();
}

/**
 * Resolves the current owner context for read operations.
 * If user is authenticated and has a guest cookie, claims guest data first.
 * Returns null if no valid session exists (API should return empty data).
 */
export async function resolveOwnerContext(): Promise<OwnerContext | null> {
  const user = await getOptionalUser();
  const cookieStore = await cookies();
  const guestCookieValue = cookieStore.get(GUEST_SESSION_COOKIE)?.value;

  // Authenticated user
  if (user) {
    if (guestCookieValue) {
      await tryClaimGuestData(guestCookieValue, user);
    }

    return { type: "user", userId: user.id, timezone: user.timezone };
  }

  // Guest with existing session
  if (guestCookieValue) {
    const session = await getGuestSession(guestCookieValue);
    if (session) {
      return {
        type: "guest",
        guestSessionId: session.id,
        timezone: session.timezone,
      };
    }
    // Expired or invalid — clean up
    await deleteGuestCookie();
  }

  return null;
}

/**
 * Resolves the current owner context for write operations.
 * Creates a guest session if no session exists.
 * Always returns a valid context.
 */
export async function resolveWriteContext(): Promise<OwnerContext> {
  const ctx = await resolveOwnerContext();
  if (ctx) return ctx;

  // Create a new guest session
  const timezone = await getGuestTimezoneCookie();
  const session = await createGuestSession(timezone);

  return {
    type: "guest",
    guestSessionId: session.id,
    timezone: session.timezone,
  };
}
