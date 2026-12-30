import { describe, it, expect } from "vitest";
import { withdrawalReceipt } from "../lib/platform/withdrawal-receipt";
describe("durable withdrawal acknowledgment", () => {
  it("uses the persisted timestamp with date and time in Europe/Rome", () => {
    const requestedAt = new Date("2026-12-30T20:45:12.000Z");
    const a = withdrawalReceipt({contractReference:"test-contract", requestedAt, name:"Autore di prova", note:"Nota di prova"});
    expect(a.timestamp).toBe("2026-12-30T20:45:12.000Z");
    expect(a.localDateTime).toContain("21:45:12");
    expect(a.localDateTime).toContain("dicembre");
    expect(a.reference).toBe("test-contract");
    expect(a.submittedBy).toBe("Autore di prova");
    expect(a.note).toBe("Nota di prova");
    expect(a.declaration).toContain("recesso");
  });
  it("handles absent notes without making up a declaration detail", () => {
    expect(withdrawalReceipt({contractReference:"test", requestedAt:new Date("2026-12-30T00:00:00Z"), name:"Test", note:"  "}).note).toBeNull();
  });
});
