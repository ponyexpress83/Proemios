import { afterEach, describe, expect, it, vi } from "vitest";
import { fullLaunch } from "@/lib/platform/launch";
import { checkoutAvailable } from "@/lib/platform/payments";
import { aiEnvironmentReady, aiBlocker } from "@/lib/platform/ai-client";

afterEach(() => vi.unstubAllEnvs());

describe("lancio limitato «richieste e preventivi»", () => {
  it("in produzione spegne pagamento e AI anche con le chiavi presenti", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_live_prova");
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_prova");
    vi.stubEnv("EDITORIAL_AI_ENABLED", "1");
    vi.stubEnv("ANTHROPIC_API_KEY", "chiave-di-prova");
    vi.stubEnv("PROEMIOS_LAUNCH_SCOPE", "");
    expect(fullLaunch()).toBe(false);
    expect(checkoutAvailable()).toBe(false);
    expect(aiEnvironmentReady()).toBe(false);
    expect(await aiBlocker()).toMatch(/Lancio limitato/);
    vi.stubEnv("PROEMIOS_LAUNCH_SCOPE", "completo");
    expect(fullLaunch()).toBe(true);
    expect(aiEnvironmentReady()).toBe(true);
  });
  it("in anteprima il perimetro non si applica", () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("PROEMIOS_LAUNCH_SCOPE", "");
    expect(fullLaunch()).toBe(true);
  });
});
