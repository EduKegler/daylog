import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { GUEST_SESSION_TTL_DAYS } from "@/lib/guest/constants";

describe("llms.txt", () => {
  it("gives the same expiry as the app", () => {
    expect(readFileSync("public/llms.txt", "utf-8")).toContain(
      `expires ${GUEST_SESSION_TTL_DAYS} days after`,
    );
  });
});
