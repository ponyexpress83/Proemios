import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { canAskAttribution, captureSessionAttribution, readAttributionChoice, readSessionAttribution, sessionVisitorKey, setAttributionChoice } from "@/lib/attribution-client";

const landing = "https://proemios.io/preventivo?utm_source=chatgpt&utm_medium=paid&utm_campaign=qa";
let storage: Map<string, string>;
beforeEach(() => {
  storage = new Map();
  vi.stubGlobal("window", { location: { href: landing } });
  vi.stubGlobal("location", { href: landing });
  vi.stubGlobal("sessionStorage", { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v), removeItem: (k: string) => storage.delete(k) });
  vi.stubGlobal("document", { referrer: "https://chatgpt.com/" });
  vi.stubGlobal("navigator", { doNotTrack: "0" });
});
afterEach(() => vi.unstubAllGlobals());

describe("optional attribution", () => {
  it("does not store campaign or visitor data before consent", () => {
    expect(canAskAttribution()).toBe(true);
    expect(readAttributionChoice()).toBeNull();
    captureSessionAttribution();
    expect(readSessionAttribution()).toBeNull();
    expect(sessionVisitorKey()).toBeUndefined();
    expect(storage.size).toBe(0);
  });
  it("stores campaign only after acceptance and removes it on refusal", () => {
    setAttributionChoice(true);
    expect(readSessionAttribution()).toMatchObject({ utmSource: "chatgpt", utmMedium: "paid", utmCampaign: "qa", landingPath: "/preventivo" });
    setAttributionChoice(false);
    expect(readAttributionChoice()).toBe(false);
    expect(readSessionAttribution()).toBeNull();
    expect(storage.has("proemios-attribution-v1")).toBe(false);
    expect(storage.has("proemios-visitor-v1")).toBe(false);
  });
  it("respects Global Privacy Control and avoids private paths", () => {
    vi.stubGlobal("navigator", { globalPrivacyControl: true });
    setAttributionChoice(true);
    expect(readAttributionChoice()).toBe(false);
    expect(storage.size).toBe(0);
    vi.stubGlobal("navigator", { doNotTrack: "0" });
    vi.stubGlobal("location", { href: "https://proemios.io/area-autore?utm_source=should-not-be-saved" });
    vi.stubGlobal("window", { location: { href: "https://proemios.io/area-autore?utm_source=should-not-be-saved" } });
    setAttributionChoice(true);
    expect(readSessionAttribution()).toBeNull();
    expect(canAskAttribution()).toBe(false);
  });
});
