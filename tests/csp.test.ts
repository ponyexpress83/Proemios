import { describe, it, expect, vi, afterEach } from "vitest";

/** La CSP deve lasciar passare ciò che il sito usa davvero: caricamento diretto su Blob e, solo se configurato, GA4. */
async function csp(): Promise<Record<string, string[]>> {
  vi.resetModules();
  // @ts-expect-error -- next.config.mjs è JavaScript senza dichiarazioni di tipo
  const config = (await import("../next.config.mjs")).default as import("next").NextConfig;
  const rules = await config.headers!();
  const header = rules.find((r) => r.source === "/:path*")!.headers.find((h) => h.key === "Content-Security-Policy")!.value;
  return Object.fromEntries(header.split(";").map((d) => { const [k, ...v] = d.trim().split(/\s+/); return [k, v]; }));
}

describe("Content-Security-Policy", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("permette il caricamento diretto dei file oltre 4 MB verso Vercel Blob", async () => {
    expect((await csp())["connect-src"]).toContain("https://vercel.com/api/blob/");
  });

  it("senza GA4 non apre domini di Google", async () => {
    vi.stubEnv("NEXT_PUBLIC_GA4_MEASUREMENT_ID", "");
    const d = await csp();
    expect(JSON.stringify(d)).not.toMatch(/google/);
  });

  it("con GA4 configurato carica gtag e invia le misure", async () => {
    vi.stubEnv("NEXT_PUBLIC_GA4_MEASUREMENT_ID", "G-TEST1234");
    const d = await csp();
    expect(d["script-src"]).toContain("https://www.googletagmanager.com");
    expect(d["connect-src"]).toContain("https://*.google-analytics.com");
    expect(d["frame-ancestors"]).toEqual(["'none'"]);
  });
});
