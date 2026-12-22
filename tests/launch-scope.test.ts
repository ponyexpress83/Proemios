import { afterEach, describe, expect, it, vi } from "vitest";
import { featureEnabled } from "@/lib/platform/launch";
import { checkoutAvailable } from "@/lib/platform/payments";
import { aiEnvironmentReady } from "@/lib/platform/ai-client";

afterEach(() => vi.unstubAllEnvs());

describe("funzioni critiche accese una per una", () => {
  it("in produzione ogni funzione resta spenta senza il suo flag, anche con le chiavi presenti", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_live_prova");
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_prova");
    for (const f of ["CHECKOUT_ENABLED", "MANUSCRIPT_UPLOADS_ENABLED", "CONTRACT_ACCEPTANCE_ENABLED"]) vi.stubEnv(f, "");
    expect(checkoutAvailable()).toBe(false);
    expect(featureEnabled("manuscripts")).toBe(false);
    expect(featureEnabled("contracts")).toBe(false);
    // Accenderne una non accende le altre.
    vi.stubEnv("CHECKOUT_ENABLED", "1");
    expect(featureEnabled("checkout")).toBe(true);
    expect(featureEnabled("manuscripts")).toBe(false);
    expect(featureEnabled("contracts")).toBe(false);
  });
  it("le lavorazioni AI dipendono solo dal loro flag, non da quelli di Ernesto o del pagamento", () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "chiave-di-prova");
    vi.stubEnv("ERNESTO_ENABLED", "1");
    vi.stubEnv("CHECKOUT_ENABLED", "1");
    vi.stubEnv("EDITORIAL_AI_ENABLED", "");
    expect(aiEnvironmentReady()).toBe(false);
    vi.stubEnv("EDITORIAL_AI_ENABLED", "1");
    expect(aiEnvironmentReady()).toBe(true);
  });
  it("in anteprima i flag di produzione non si applicano", () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("CONTRACT_ACCEPTANCE_ENABLED", "");
    expect(featureEnabled("contracts")).toBe(true);
  });
});
