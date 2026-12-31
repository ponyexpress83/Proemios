import { describe, it, expect } from "vitest";
import { verifiedCommercialOrder, compactProductionStatus, confirmedPaymentStatus, sellerCommissionSummary } from "../lib/platform/hubspot-commercial-status";

const paid = { status:"paid", amountCents:200000, currency:"eur", paymentProvider:"paypal_live", paypalCaptureId:"capture", stripePaymentIntentId:null };
describe("HubSpot commercial status", () => {
  it("accepts only matching confirmed Live or historical Stripe payments", () => {
    expect(verifiedCommercialOrder(paid, "paypal_live", 200000)).toBe(true);
    expect(verifiedCommercialOrder(paid, null, 200000)).toBe(true);
    expect(verifiedCommercialOrder({ ...paid, paymentProvider:"stripe", paypalCaptureId:null, stripePaymentIntentId:"pi_1" }, "stripe", 200000)).toBe(true);
  });
  it("rejects Sandbox, unpaid, wrong provider, missing proof, amount and currency", () => {
    for (const order of [{ ...paid, paymentProvider:"paypal_sandbox" }, { ...paid, status:"pending" }, { ...paid, status:"refunded" }, { ...paid, paypalCaptureId:null }, { ...paid, amountCents:1 }, { ...paid, currency:"usd" }]) expect(verifiedCommercialOrder(order, null, 200000)).toBe(false);
    expect(verifiedCommercialOrder(paid, "stripe", 200000)).toBe(false);
  });
  it("uses compact Free fields without inventing fields", () => {
    expect(compactProductionStatus("In lavorazione", new Set(["proemios_prossima_azione"]))).toEqual({ proemios_prossima_azione:"Produzione: In lavorazione" });
    expect(compactProductionStatus("Concluso", new Set(["proemios_stato_produzione","proemios_prossima_azione"]))).toEqual({ proemios_stato_produzione:"Concluso" });
    expect(compactProductionStatus("In lavorazione", new Set())).toEqual({});
    expect(confirmedPaymentStatus(200000,"paypal_live")).toContain("PayPal");
  });
  it("only reports actual seller entries and their status", () => {
    expect(sellerCommissionSummary([{ eventKey:"commission:123:affiliate", status:"pending", amountCents:5000 }])).toBeNull();
    expect(sellerCommissionSummary([{ eventKey:"commission:123:seller", status:"held", amountCents:30000 }])).toContain("sospesa");
    expect(sellerCommissionSummary([{ eventKey:"commission:123:seller", status:"pending", amountCents:30000 }])).toContain("da liquidare");
  });
});
