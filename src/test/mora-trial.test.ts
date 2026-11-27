import { describe, expect, it } from "vitest";
import { isMoraFreeAccessActive, moraFreeDaysRemaining, MORA_FREE_ACCESS_MS } from "@/lib/mora-trial";

describe("Mora seven-day free access", () => {
  it("stays active until the seven-day boundary, then expires", () => {
    const startedAt = Date.UTC(2026, 0, 1);
    const start = new Date(startedAt).toISOString();

    expect(isMoraFreeAccessActive(start, startedAt + MORA_FREE_ACCESS_MS - 1)).toBe(true);
    expect(moraFreeDaysRemaining(start, startedAt)).toBe(7);
    expect(isMoraFreeAccessActive(start, startedAt + MORA_FREE_ACCESS_MS)).toBe(false);
    expect(moraFreeDaysRemaining(start, startedAt + MORA_FREE_ACCESS_MS)).toBe(0);
  });
});