/**
 * A non-financing budget illustration, never a PayPal quote.
 * Italy market range for the 24-month product is used only to avoid
 * illustrating an unavailable amount. Provider eligibility / terms are
 * determined by its official messaging and checkout.
 */
export const BUDGET_MONTHS = 24;
export function monthlyBudgetEstimate(grossCents: number): number | null {
  if (!Number.isSafeInteger(grossCents) || grossCents < 12_000 || grossCents > 500_000) return null;
  return Math.round(grossCents / BUDGET_MONTHS);
}
