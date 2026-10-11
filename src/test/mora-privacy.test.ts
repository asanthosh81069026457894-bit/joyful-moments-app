import { afterEach, describe, expect, it, vi } from "vitest";
import { parseTranscript } from "@/lib/mora-transcript";

const auth = vi.hoisted(() => ({ authorize: vi.fn() }));
vi.mock("@/lib/mora-voice-auth.server", () => ({ authorizeVoice: auth.authorize }));
import { bindLiveConnection, type LiveSocket } from "@/lib/live-relay.server";

function socket() {
  let receive: (data: unknown) => void = () => {};
  return {
    readyState: 1, send: vi.fn(), close: vi.fn(),
    onMessage: (handler: (data: unknown) => void) => { receive = handler; },
    onClose: vi.fn(), onError: vi.fn(),
    receive: (event: object) => receive(JSON.stringify(event)),
  } satisfies LiveSocket & { receive: (event: object) => void };
}
const config = { key: "test-only", baseURL: "https://example.test/v1", liveModel: "test", backendModel: "test" };
afterEach(() => { vi.clearAllMocks(); vi.useRealTimers(); });

describe("Mora privacy", () => {
  it("never opens a voice service connection when sign-in is rejected", async () => {
    vi.useFakeTimers();
    auth.authorize.mockRejectedValue(new Error("Sign in to talk to Mora."));
    const browser = socket(); const connect = vi.fn(); const pending: Promise<unknown>[] = [];
    bindLiveConnection(browser, config, { waitUntil: task => { pending.push(task); } }, connect);
    browser.receive({ type: "app.start", sdp: "test-offer" });
    await Promise.all(pending);
    expect(auth.authorize).toHaveBeenCalledWith(undefined);
    expect(connect).not.toHaveBeenCalled();
    expect(browser.close).toHaveBeenCalled();
  });
  it("saves only text turns after an authenticated call closes", async () => {
    vi.useFakeTimers();
    const save = vi.fn().mockResolvedValue(undefined);
    auth.authorize.mockResolvedValue({ save });
    const browser = socket(); const gateway = socket(); const pending: Promise<unknown>[] = [];
    const connect = vi.fn().mockResolvedValue(gateway);
    bindLiveConnection(browser, config, { waitUntil: task => { pending.push(task); } }, connect);
    browser.receive({ type: "app.start", sdp: "test-offer", accessToken: "test-session" });
    await Promise.all(pending);
    gateway.receive({ type: "session.input_transcript.delta", delta: "Hello Mora", start_ms: 10, end_ms: 50 });
    gateway.receive({ type: "session.output_transcript.delta", delta: "Hello!" });
    gateway.receive({ type: "session.closed" });
    await Promise.all(pending);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0]?.[1]).toEqual([{ role: "user", text: "Hello Mora" }, { role: "assistant", text: "Hello!" }]);
    expect(browser.close).toHaveBeenCalled();
  });
  it("does not render recordings or arbitrary stored data as transcript turns", () => {
    expect(parseTranscript([{ role: "user", text: "Hello" }, { role: "recording", url: "private-audio" }])).toEqual([{ role: "user", text: "Hello" }]);
  });
});