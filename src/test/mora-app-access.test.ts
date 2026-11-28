import { describe, expect, it } from "vitest";
import { findOpenCommand, isMoraAppOpenAllowed } from "@/lib/mora-apps";

describe("Mora supported-app permission", () => {
  it("opens a recognized app only after the single permission is granted", () => {
    const request = findOpenCommand("Open YouTube");

    expect(isMoraAppOpenAllowed(request, false)).toBe(false);
    expect(isMoraAppOpenAllowed(request, true)).toBe(true);
    expect(isMoraAppOpenAllowed(null, true)).toBe(false);
  });
});