import { describe, expect, it } from "vitest";
import { monthlyBudgetEstimate, BUDGET_MONTHS } from "@/lib/installment-estimate";

describe("neutral monthly budget illustration", () => {
  it("uses the gross price, 24 months and integer euro cents", () => {
    expect(BUDGET_MONTHS).toBe(24);
    expect(monthlyBudgetEstimate(36600)).toBe(1525);
    expect(monthlyBudgetEstimate(200000)).toBe(8333);
    expect(monthlyBudgetEstimate(200000 + 12200)).toBe(8842);
  });
  it("does not imply a 24-month financing option outside the published amount range", () => {
    expect(monthlyBudgetEstimate(11999)).toBeNull();
    expect(monthlyBudgetEstimate(12000)).toBe(500);
    expect(monthlyBudgetEstimate(500000)).toBe(20833);
    expect(monthlyBudgetEstimate(500001)).toBeNull();
    expect(monthlyBudgetEstimate(-100)).toBeNull();
    expect(monthlyBudgetEstimate(NaN)).toBeNull();
    expect(monthlyBudgetEstimate(200000.25)).toBeNull();
  });
});
