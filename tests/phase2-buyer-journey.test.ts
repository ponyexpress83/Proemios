import { describe, expect, it } from "vitest";
import { computeQuote, type PricingInput } from "@/lib/pricing";
import { commercialFollowup, suggestedExtras } from "@/lib/quote-journey";
import { buildRequestDetails, defaultServiceCatalog, quoteDetailsSchema } from "@/lib/service-catalog";

const base: PricingInput = { projectType: "romanzo", textState: "finito-da-revisionare", wordCount: 60_000 };
const vat = { vatMode: "excluded" as const, vatRateBps: 2200 };
describe("Fase 2: listino e percorso commerciale", () => {
  it("non abbassa il prezzo alla soglia di fascia o sconto, anche con urgenza", () => {
    for (const boundary of [40_000, 80_000, 120_000]) {
      for (const input of [{}, { singleService: "editing" as const }, { singleService: "proofreading" as const }, { requestedServices: ["editing", "proofreading"] as const }]) {
        for (const urgency of ["standard", "prioritaria"] as const) {
          const opts: PricingInput = { ...base, ...input, requestedServices: input.requestedServices ? [...input.requestedServices] : [], urgency };
          let last = computeQuote({ ...opts, wordCount: boundary - 50 }).packages;
          for (let n = boundary - 49; n <= boundary + 50; n++) {
            const next = computeQuote({ ...opts, wordCount: n }).packages;
            next.forEach((p, i) => expect(p.total).toBeGreaterThanOrEqual(last[i]!.total));
            last = next;
          }
        }
      }
    }
  });
  it("permette solo la stesura, senza imporre pubblicazione o grafica", () => {
    const result = computeQuote({ ...base, textState: "solo-materiali", writingOnly: true, materialAmount: "parziale" });
    expect(new Set(result.packages.map(p => p.tier)).size).toBe(1);
    expect(result.packages[0].lineItems.map(l => l.key)).toEqual(["ghostwriting"]);
    expect(result.packages[0].total).toBe(9_600);
  });
  it("la call facoltativa non modifica importi o percorso diretto", () => {
    const details = (requested: boolean) => buildRequestDetails({ details: quoteDetailsSchema.parse({ introCallRequested: requested }), catalog: defaultServiceCatalog, wordCount: 30_000, baseCents: 50_000, complex: false, vat });
    expect(details(true).totals).toEqual(details(false).totals);
    expect(details(true).journey).toBe("direct");
    expect(commercialFollowup(details(true)).priority).toBe("normal");
    expect(commercialFollowup(details(false)).priority).toBe("low");
  });
  it("qualifica budget non compatibile per iscritto e privilegia progetti strategici", () => {
    const details = buildRequestDetails({ details: quoteDetailsSchema.parse({ budget: "fino-500" }), catalog: defaultServiceCatalog, wordCount: 60_000, baseCents: 150_000, complex: false, vat });
    expect(commercialFollowup(details).nextAction).toMatch(/per iscritto/);
    expect(commercialFollowup({ ...details, commercialLane: "strategic" }).priority).toBe("high");
  });
  it("suggerisce extra attivi e non inventa un importo", () => {
    const extras = suggestedExtras(defaultServiceCatalog, { ...base, singleService: "editing" });
    expect(extras.length).toBeGreaterThan(0);
    expect(extras.every(i => i.active && i.priceCents === null)).toBe(true);
    const inactive = { ...defaultServiceCatalog, items: defaultServiceCatalog.items.map(i => ({ ...i, active: false })) };
    expect(suggestedExtras(inactive, base)).toEqual([]);
  });
});
