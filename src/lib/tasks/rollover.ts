import { prisma } from "@/lib/db/prisma";
import type { OwnerContext } from "@/lib/auth/owner-context";
import { buildOwnerFilter } from "@/lib/auth/owner-context";
import { rollOverOwner } from "@/lib/tasks/carry-over";

export type RolloverResult = {
  carriedOver: number;
};

export async function processRollover(
  ctx: OwnerContext,
  today: Date,
): Promise<RolloverResult> {
  const carriedOver = await prisma.$transaction((tx) =>
    rollOverOwner(tx, buildOwnerFilter(ctx), today),
  );

  return { carriedOver: carriedOver ?? 0 };
}
