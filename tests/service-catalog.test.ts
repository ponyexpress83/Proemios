import { describe, expect, it } from "vitest";
import { buildRequestDetails, commercialLane, defaultServiceCatalog, priceExtras, quoteDetailsSchema, quoteJourney, serviceCatalogSchema, withVat, wordsFrom, wordsTo, type ServiceCatalog } from "@/lib/service-catalog";
import { moneyBreakdown, defaultPaymentPolicy } from "@/lib/platform/config";
import { parseLength } from "@/components/preventivo/configuratore";

const catalog: ServiceCatalog = {
  version: "test-v1",
  consultationThresholdCents: 200_000,
  items: [
    { key: "copertina-cartacea", name: "Copertina per la stampa", description: "", category: "grafica", priceCents: 12_000, unit: "flat", active: true },
    { key: "seconda-correzione", name: "Seconda correzione", description: "", category: "testo", priceCents: 150, unit: "per_cartella", active: true },
    { key: "traduzione", name: "Traduzione", description: "", category: "testo", priceCents: null, unit: "per_cartella", active: true },
    { key: "ritirato", name: "Servizio ritirato", description: "", category: "promozione", priceCents: 99_900, unit: "flat", active: false },
  ],
};

describe("catalogo dei servizi aggiuntivi", () => {
  it("la proposta iniziale è valida e non contiene nessun prezzo inventato", () => {
    expect(serviceCatalogSchema.safeParse(defaultServiceCatalog).success).toBe(true);
    expect(defaultServiceCatalog.items.every((i) => i.priceCents === null)).toBe(true);
    expect(defaultServiceCatalog.consultationThresholdCents).toBe(200_000);
    expect(defaultServiceCatalog.items.map((i) => i.key)).toEqual(expect.arrayContaining(["traduzione", "valutazione-editoriale", "scheda-editoriale", "seconda-correzione", "secondo-editing", "copertina-cartacea", "logo-stemma", "sito-autore", "promozione"]));
  });
  it("rifiuta due servizi con la stessa chiave e i prezzi negativi", () => {
    expect(serviceCatalogSchema.safeParse({ ...catalog, items: [catalog.items[0], catalog.items[0]] }).success).toBe(false);
    expect(serviceCatalogSchema.safeParse({ ...catalog, items: [{ ...catalog.items[0]!, priceCents: -1 }] }).success).toBe(false);
  });
  it("calcola forfait e prezzi a cartella; ignora chiavi sconosciute, doppioni e servizi non attivi", () => {
    // 54.000 parole = 324.000 battute stimate = 180 cartelle da 1.800 battute.
    const r = priceExtras(catalog, ["copertina-cartacea", "seconda-correzione", "seconda-correzione", "traduzione", "ritirato", "inventato"], 54_000);
    expect(r.lines.map((l) => l.key)).toEqual(["copertina-cartacea", "seconda-correzione", "traduzione"]);
    expect(r.lines[0]).toMatchObject({ quantity: 1, amountCents: 12_000 });
    expect(r.lines[1]).toMatchObject({ quantity: 180, unitPriceCents: 150, amountCents: 27_000 });
    expect(r.lines[2]).toMatchObject({ amountCents: null });
    expect(r.pricedCents).toBe(39_000);
    expect(r.onRequest).toEqual(["Traduzione"]);
    expect(r.catalogVersion).toBe("test-v1");
  });
  it("calcola l'IVA come il resto della piattaforma, in tutti i regimi", () => {
    expect(withVat(100_000, { vatMode: "excluded", vatRateBps: 2200 })).toEqual({ netCents: 100_000, taxCents: 22_000, grossCents: 122_000 });
    expect(withVat(122_000, { vatMode: "included", vatRateBps: 2200 })).toEqual({ netCents: 100_000, taxCents: 22_000, grossCents: 122_000 });
    expect(withVat(100_000, { vatMode: "exempt", vatRateBps: 0 })).toEqual({ netCents: 100_000, taxCents: 0, grossCents: 100_000 });
    for (const euros of [1, 349.99, 1999.5, 2480]) expect(withVat(Math.round(euros * 100), defaultPaymentPolicy)).toEqual(moneyBreakdown(euros, defaultPaymentPolicy));
  });
  it("sotto la soglia un progetto standard procede senza videocall; dalla soglia o se complesso serve il colloquio", () => {
    expect(quoteJourney({ complex: false, netCents: 199_999, thresholdCents: 200_000 })).toBe("direct");
    expect(quoteJourney({ complex: false, netCents: 200_000, thresholdCents: 200_000 })).toBe("consultation");
    expect(quoteJourney({ complex: true, netCents: 30_000, thresholdCents: 200_000 })).toBe("consultation");
  });
  it("i servizi aggiuntivi a prezzo fisso entrano nel totale e possono far scattare il colloquio", () => {
    const details = quoteDetailsSchema.parse({ extras: ["copertina-cartacea", "traduzione"], processing: "human_only", genre: "narrativa" });
    const r = buildRequestDetails({ details, catalog, wordCount: 54_000, baseCents: 190_000, complex: false, vat: { vatMode: "excluded", vatRateBps: 2200 } });
    expect(r.totals).toEqual({ baseCents: 190_000, extrasCents: 12_000, netCents: 202_000, taxCents: 44_440, grossCents: 246_440 });
    expect(r.journey).toBe("consultation");
    expect(r.processing).toBe("human_only");
    expect(buildRequestDetails({ details: quoteDetailsSchema.parse({}), catalog, wordCount: 54_000, baseCents: 81_967, complex: false, vat: { vatMode: "excluded", vatRateBps: 2200 } }).journey).toBe("direct");
  });
  it("classifica sulle soglie IVA inclusa, senza promuovere i progetti complessi", () => {
    const lane = (grossCents: number, complex = false) => commercialLane({ grossCents, netCents: Math.round(grossCents / 1.22), thresholdCents: 200_000, complex });
    expect(lane(100_000)).toBe("self_service");
    expect(lane(100_001)).toBe("sales");
    expect(lane(150_000)).toBe("sales");
    expect(lane(300_000)).toBe("sales");
    expect(lane(300_001)).toBe("strategic");
    expect(lane(40_000, true)).toBe("strategic");
  });
  it("i dettagli della richiesta non accettano prezzi o campi in più dal browser", () => {
    expect(quoteDetailsSchema.safeParse({ extras: ["traduzione"], priceCents: 1 }).success).toBe(false);
    expect(quoteDetailsSchema.safeParse({ extras: ["Chiave Non Valida"] }).success).toBe(false);
    expect(quoteDetailsSchema.parse({})).toEqual({ extras: [], processing: "no_preference", lengthUnit: "parole" });
  });
  it("converte cartelle, battute e pagine in parole e ritorno", () => {
    expect(wordsFrom(180, "cartelle")).toBe(54_000);
    expect(wordsFrom(324_000, "battute")).toBe(54_000);
    expect(wordsFrom(180, "pagine")).toBe(54_000);
    expect(wordsFrom(54_000, "parole")).toBe(54_000);
    expect(wordsTo(54_000, "cartelle")).toBe(180);
    expect(wordsTo(54_000, "battute")).toBe(324_000);
    expect(wordsTo(50_000, "cartelle")).toBe(166.7);
  });
  it("legge i numeri scritti all'italiana", () => {
    expect(parseLength("50.000")).toBe(50_000);
    expect(parseLength("1.250.000")).toBe(1_250_000);
    expect(parseLength("173,4")).toBe(173.4);
    expect(parseLength("173.4")).toBe(173.4);
    expect(parseLength("")).toBe(0);
  });
});
