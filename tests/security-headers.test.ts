import { describe, it, expect } from "vitest";
// @ts-expect-error next.config.mjs non ha tipi
import rawConfig from "../next.config.mjs";

type Header = { key: string; value: string };
type Rule = { source: string; headers: Header[] };
const config = rawConfig as { headers: () => Promise<Rule[]>; poweredByHeader: boolean };

describe("intestazioni di sicurezza", () => {
  it("valgono per tutto il sito e le pagine riservate non vanno in cache", async () => {
    const rules = await config.headers();
    const all = Object.fromEntries(rules.find((r) => r.source === "/:path*")!.headers.map((h) => [h.key, h.value]));
    expect(all["Content-Security-Policy"]).toMatch(/default-src 'self'/);
    expect(all["Content-Security-Policy"]).toMatch(/frame-ancestors 'none'/);
    expect(all["Content-Security-Policy"]).toMatch(/object-src 'none'/);
    expect(all["Content-Security-Policy"]).not.toMatch(/connect-src[^;]*\*/);
    expect(all["X-Frame-Options"]).toBe("DENY");
    expect(all["X-Content-Type-Options"]).toBe("nosniff");
    expect(all["Permissions-Policy"]).toMatch(/camera=\(\)/);
    for (const path of ["area-autore", "area-team", "spazio", "accedi"]) {
      const r = rules.find((x) => x.source === `/${path}/:path*`)!;
      expect(r.headers.find((h) => h.key === "Cache-Control")?.value).toBe("private, no-store");
    }
    expect(config.poweredByHeader).toBe(false);
  });
});
