import { describe, expect, it } from "vitest";
import { defaultLeadScoreRules, leadScoreRulesSchema, scoreLead } from "@/lib/crm-core/lead-score";

describe("lead score: transparent, configurable, with reasons", () => {
  it("adds one reason per signal and caps the score at 100", () => {
    const low = scoreLead({});
    expect(low).toMatchObject({ score: 10, band: "low", ruleVersion: "punteggio-proposta-v1" });
    expect(low.reasons.map((r) => r.key)).toEqual(["base"]);
    const quote = scoreLead({ hasPhone: true, callbackRequested: true, projectComplete: true, wordCount: 60_000, services: 3, urgent: true, noteLength: 200, quoteGenerated: true });
    expect(quote.score).toBe(90); expect(quote.band).toBe("high");
    expect(quote.reasons.reduce((s, r) => s + r.points, 0)).toBe(90);
    const all = scoreLead({ hasPhone: true, callbackRequested: true, projectComplete: true, wordCount: 60_000, services: 3, urgent: true, noteLength: 200, quoteGenerated: true, quoteAccepted: true, checkoutStarted: true });
    expect(all.score).toBe(100);
  });
  it("classifies by the configured thresholds", () => {
    expect(scoreLead({ projectComplete: true, quoteGenerated: true, wordCount: 30_000, hasPhone: true }).band).toBe("medium");
    const strict = { ...defaultLeadScoreRules, version: "severa", thresholds: { high: 95, medium: 60 } };
    expect(scoreLead({ projectComplete: true, quoteGenerated: true, wordCount: 30_000, hasPhone: true }, strict)).toMatchObject({ band: "low", ruleVersion: "severa" });
  });
  it("never excludes a small budget: it adds no points and says how to proceed", () => {
    const fits = scoreLead({ quoteTotalCents: 150_000, declaredBudgetCents: 200_000 });
    expect(fits.reasons.map((r) => r.key)).toContain("budgetCompatible");
    const below = scoreLead({ quoteTotalCents: 150_000, declaredBudgetCents: 50_000 });
    expect(below.score).toBe(10);
    expect(below.reasons.find((r) => r.key === "budgetBelowQuote")).toMatchObject({ points: 0 });
    // Senza budget dichiarato non si deduce nulla.
    expect(scoreLead({ quoteTotalCents: 150_000 }).reasons.map((r) => r.key)).toEqual(["base"]);
  });
  it("a zero weight switches a signal off; invalid rules are refused", () => {
    const rules = { ...defaultLeadScoreRules, weights: { ...defaultLeadScoreRules.weights, phone: 0 } };
    expect(scoreLead({ hasPhone: true }, rules).reasons.map((r) => r.key)).toEqual(["base"]);
    expect(leadScoreRulesSchema.safeParse(defaultLeadScoreRules).success).toBe(true);
    expect(leadScoreRulesSchema.safeParse({ ...defaultLeadScoreRules, thresholds: { high: 40, medium: 60 } }).success).toBe(false);
    expect(leadScoreRulesSchema.safeParse({ ...defaultLeadScoreRules, weights: { ...defaultLeadScoreRules.weights, base: 500 } }).success).toBe(false);
    expect(leadScoreRulesSchema.safeParse({ ...defaultLeadScoreRules, extra: 1 }).success).toBe(false);
  });
});
