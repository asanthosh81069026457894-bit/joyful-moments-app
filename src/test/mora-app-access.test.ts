import { describe, expect, it } from "vitest";
import { isMoraAppOpenAllowed, parseMoraCommand } from "@/lib/mora-apps";

describe("Mora supported-app commands", () => {
  it("keeps app opening behind the single permission", () => {
    const request = parseMoraCommand("Open YouTube");

    expect(request?.app.id).toBe("youtube");
    expect(request?.href).toBe("https://youtube.com/");
    expect(isMoraAppOpenAllowed(request?.app ?? null, false)).toBe(false);
    expect(isMoraAppOpenAllowed(request?.app ?? null, true)).toBe(true);
    expect(isMoraAppOpenAllowed(null, true)).toBe(false);
  });

  it("searches YouTube for the spoken phrase in English", () => {
    const request = parseMoraCommand("Play Arijit Singh songs on YouTube");

    expect(request?.query).toBe("arijit singh songs");
    expect(request?.href).toBe("https://www.youtube.com/results?search_query=arijit%20singh%20songs");
  });

  it("recognizes a Hindi YouTube search", () => {
    const request = parseMoraCommand("यूट्यूब पर अरिजीत का गाना बजाओ");

    expect(request?.app.id).toBe("youtube");
    expect(request?.query).toBe("अरिजीत का गाना");
  });

  it("recognizes a Spanish YouTube search", () => {
    const request = parseMoraCommand("Busca Shakira en YouTube");

    expect(request?.query).toBe("shakira");
  });

  it("opens a map search for a spoken destination", () => {
    const request = parseMoraCommand("Navigate to 221B Baker Street on Google Maps");

    expect(request?.app.id).toBe("maps");
    expect(request?.query).toBe("221b baker street");
    expect(request?.href).toBe("https://www.google.com/maps/search/?api=1&query=221b%20baker%20street");
  });

  it("does not claim to perform phone-only actions", () => {
    expect(parseMoraCommand("Read my WhatsApp messages aloud")).toBeNull();
    expect(parseMoraCommand("Set an alarm for 7 AM")).toBeNull();
  });
});