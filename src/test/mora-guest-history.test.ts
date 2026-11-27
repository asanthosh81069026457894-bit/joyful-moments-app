import { afterEach, describe, expect, it } from "vitest";
import { readMoraGuestHistory, saveMoraGuestConversation } from "@/lib/mora-guest-history";

afterEach(() => localStorage.clear());

describe("Mora guest history", () => {
  it("stores text transcripts in device storage for the guest history view", () => {
    saveMoraGuestConversation("call-1", "2026-01-01T00:00:00.000Z", [
      { role: "user", text: "Hello Mora" },
      { role: "assistant", text: "Hello" },
    ]);

    expect(readMoraGuestHistory()).toEqual([{
      id: "call-1",
      title: "Hello Mora",
      transcript: [
        { role: "user", text: "Hello Mora" },
        { role: "assistant", text: "Hello" },
      ],
      created_at: "2026-01-01T00:00:00.000Z",
    }]);
  });
});