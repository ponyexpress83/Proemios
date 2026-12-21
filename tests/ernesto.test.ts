/**
 * Ernesto, casi A–F della specifica sulle regole deterministiche (nessun modello):
 * promessa scaduta, progetto complesso, cliente che chiede gennaio, prezzo standard,
 * budget insufficiente, acquisto autonomo senza attribuzione.
 */
import { describe, expect, it } from "vitest";
import { analyze, askedLater, statedBudget, type DealContext } from "@/lib/platform/ernesto/insight";

const now = new Date("2026-12-21T10:00:00Z");
const DAY = 86400_000;
function ctx(over: { deal?: Record<string, unknown>; stage?: string; record?: Record<string, unknown> | null; quote?: Record<string, unknown> | null; activities?: Array<{ direction: string; body: string; at?: Date }>; attribution?: Record<string, unknown> | null; consent?: { label: string } }): DealContext {
  return {
    deal: { id: "d1", title: "Trattativa", priority: "normal", nextAction: "Ricontatto", nextActionAt: new Date(now.getTime() + DAY), lastActivityAt: now, updatedAt: now, createdAt: now, ...over.deal },
    contact: { name: "Cliente Prova", email: "cliente@example.test", companyId: null },
    state: { stage: over.stage ?? "quote_sent", status: "open", quoteId: "q1" },
    quote: over.quote === undefined ? null : over.quote,
    record: over.record === undefined ? null : over.record,
    activities: (over.activities ?? []).map((a) => ({ kind: "message", direction: a.direction, body: a.body, at: a.at ?? now })),
    attribution: over.attribution ?? null,
    consent: over.consent,
    rules: { version: "t", newLeadHours: 48, unansweredDays: 3, abandonedCheckoutHours: 24, expiringDays: 7 },
    pipelineDefault: true,
  } as unknown as DealContext;
}
const keys = (c: DealContext) => analyze(c, "edgar", now).signals.map((s) => s.key);

describe("Ernesto: casi A–F", () => {
  it("A · Marisa B2B: impegno scaduto in testa, con la data e un suggerimento concreto", () => {
    const c = ctx({ deal: { title: "Manuale aziendale Marisa", nextAction: "Inviare la proposta rivista", nextActionAt: new Date(now.getTime() - 3 * DAY), priority: "high" } });
    const a = analyze(c, "edgar", now);
    expect(a.signals[0]).toMatchObject({ key: "promise_overdue", level: "alta" });
    expect(a.signals[0]!.text).toContain("Inviare la proposta rivista");
    expect(a.nextAction).not.toBeNull();
  });
  it("B · Luca, progetto complesso: stima da verificare, niente prezzo definitivo", () => {
    const c = ctx({ record: { commercialState: "estimate", expiresAt: null }, quote: { prezzoTotale: "6400", pacchettiGenerati: [] } });
    const s = analyze(c, "edgar", now).signals.find((x) => x.key === "estimate_only");
    expect(s?.suggestion).toMatch(/verifica del team/);
  });
  it("C · chi ha chiesto gennaio: nessuna insistenza, ricontatto il primo giorno lavorativo di gennaio", () => {
    const c = ctx({ activities: [{ direction: "inbound", body: "Grazie, ne riparliamo a gennaio dopo le feste." }] });
    const a = analyze(c, "edgar", now);
    expect(keys(c)).toContain("asked_later");
    expect(a.nextAction!.at.slice(0, 10)).toBe("2027-01-07");
    expect(askedLater("ci sentiamo a marzo", now)!.toISOString().slice(0, 7)).toBe("2027-03");
    expect(askedLater("va bene, procediamo", now)).toBeNull();
  });
  it("D · cliente standard: prezzo di listino uguale per tutti, nessuna trattativa sul prezzo", () => {
    const c = ctx({ record: { commercialState: "offer", expiresAt: null }, quote: { prezzoTotale: "1200", pacchettiGenerati: [] } });
    expect(analyze(c, "edgar", now).signals.find((x) => x.key === "standard_price")?.suggestion).toMatch(/Non serve trattare/);
  });
  it("E · budget insufficiente: pacchetto più leggero dal listino o eccezione, mai uno sconto inventato", () => {
    const packages = [{ name: "Essenziale", total: 900 }, { name: "Consigliato", total: 1500 }, { name: "Signature", total: 2400 }];
    const c = ctx({ record: { commercialState: "offer", expiresAt: null }, quote: { prezzoTotale: "1500", pacchettiGenerati: packages }, activities: [{ direction: "inbound", body: "Il mio budget è al massimo 1.000 euro." }] });
    const s = analyze(c, "edgar", now).signals.find((x) => x.key === "budget_below")!;
    expect(s.suggestion).toContain("Essenziale"); expect(s.suggestion).toMatch(/Nessuno sconto/);
    const tight = ctx({ record: { commercialState: "offer", expiresAt: null }, quote: { prezzoTotale: "1500", pacchettiGenerati: packages }, activities: [{ direction: "inbound", body: "Posso spendere massimo 500 €" }] });
    expect(analyze(tight, "edgar", now).signals.find((x) => x.key === "budget_below")!.suggestion).toMatch(/eccezione a Valerio/);
    expect(statedBudget("Ho un budget di 2.500 euro")).toBe(2500);
    expect(statedBudget("Il libro ha 250 pagine")).toBeNull();
  });
  it("F · acquisto autonomo: nessuna attribuzione automatica, correzione solo motivata", () => {
    const c = ctx({ attribution: { status: "assigned", creditedSellerId: null, sourcerId: null }, stage: "accepted" });
    expect(analyze(c, "edgar", now).signals.find((x) => x.key === "self_service")?.suggestion).toMatch(/correzione motivata/);
  });
  it("consenso revocato: niente promozioni, priorità alta", () => {
    expect(keys(ctx({ consent: { label: "revocato" } }))).toContain("consent");
  });
});
