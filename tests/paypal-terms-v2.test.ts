import { describe, expect, it, vi } from "vitest";
import { contractTerms, PAYPAL_TERMS_VERSION, PAYPAL_LIVE_TERMS_LEGACY_VERSION, PAYPAL_LIVE_TERMS_VERSION, paypalLiveTermsApproved } from "@/config/contract-terms";
import { createHash } from "node:crypto";

const hash = (version: string) => createHash("sha256").update(contractTerms(version).sections.map(s => `${s.title}\n${s.paragraphs.join("\n")}`).join("\n\n")).digest("hex");

describe("condizioni acquisto PayPal v2", () => {
  it("mantiene la versione legacy e quella sandbox separate dalla nuova bozza", () => {
    expect(contractTerms(PAYPAL_LIVE_TERMS_LEGACY_VERSION).version).toBe("2026-12-paypal-live-v1");
    expect(contractTerms(PAYPAL_TERMS_VERSION).version).toBe(PAYPAL_TERMS_VERSION);
    expect(hash(PAYPAL_LIVE_TERMS_LEGACY_VERSION)).not.toBe(hash(PAYPAL_LIVE_TERMS_VERSION));
  });
  it("non si attiva con approvazione della versione precedente", () => {
    vi.stubEnv("PAYPAL_LIVE_TERMS_APPROVED_VERSION", PAYPAL_LIVE_TERMS_LEGACY_VERSION);
    try {
      expect(paypalLiveTermsApproved()).toBe(false);
      expect(contractTerms(PAYPAL_LIVE_TERMS_VERSION).status).toBe("draft");
      vi.stubEnv("PAYPAL_LIVE_TERMS_APPROVED_VERSION", PAYPAL_LIVE_TERMS_VERSION);
      expect(paypalLiveTermsApproved()).toBe(true);
    } finally { vi.unstubAllEnvs(); }
  });
  it("espone pagamento integrale, recesso online e tutele senza vecchi riferimenti", () => {
    const terms = contractTerms(PAYPAL_LIVE_TERMS_VERSION);
    const text = terms.sections.flatMap(s=>[s.title,...s.paragraphs]).join(" ");
    expect(text).toContain("PayPal");
    expect(text).toContain("Recedere dal contratto qui");
    expect(text).toContain("L’assenza di riscontro non limita i rimedi");
    expect(text).not.toMatch(/Stripe|\bacconto\b|\bODR\b/i);
  });
});