import { describe, it, expect, vi, afterEach } from "vitest";
import { verificaLimite } from "@/lib/rate-limit";

afterEach(() => vi.useRealTimers());

describe("limite per IP", () => {
  it("blocca oltre il massimo e riparte dopo la finestra di 24 ore", () => {
    vi.useFakeTimers({ now: new Date("2026-12-21T10:00:00Z") });
    const k = "test:203.0.113.7";
    expect(verificaLimite(k, 2)).toMatchObject({ consentito: true, rimanenti: 1 });
    expect(verificaLimite(k, 2)).toMatchObject({ consentito: true, rimanenti: 0 });
    expect(verificaLimite(k, 2)).toMatchObject({ consentito: false, rimanenti: 0 });
    expect(verificaLimite("test:altro", 2).consentito).toBe(true);
    vi.advanceTimersByTime(24 * 60 * 60 * 1000);
    expect(verificaLimite(k, 2)).toMatchObject({ consentito: true, rimanenti: 1 });
  });
});
