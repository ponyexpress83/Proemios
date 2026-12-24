import { describe, expect, it, vi } from "vitest";
import { followupDue, quoteFollowupEnabled } from "@/lib/platform/quote-followup";
import { defaultBusinessHours } from "@/lib/crm-core/hours";
describe("commercial quote follow-up", () => {
  it("counts service hours, weekends and configured holidays", () => {
    const friday = new Date("2026-12-24T11:00:00+01:00");
    const hours = { ...defaultBusinessHours, holidays: ["2026-12-25"] };
    expect(followupDue(friday, 2, hours).toISOString()).toBe("2026-12-29T10:00:00.000Z");
    expect(followupDue(friday, 6, hours).toISOString()).toBe("2027-01-04T10:00:00.000Z");
  });
  it("is independently opt-in", () => {
    vi.stubEnv("QUOTE_FOLLOWUP_V2_ENABLED", "0");
    expect(quoteFollowupEnabled()).toBe(false);
    vi.stubEnv("QUOTE_FOLLOWUP_V2_ENABLED", "1");
    expect(quoteFollowupEnabled()).toBe(true);
    vi.unstubAllEnvs();
  });
});
