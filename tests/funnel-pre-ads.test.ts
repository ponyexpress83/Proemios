// @vitest-environment jsdom
import { createElement } from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StatisticheLocali } from "@/components/analisi/statistiche-locali";
import { RisultatoPreventivo } from "@/components/preventivo/risultato";
import { computeQuote } from "@/lib/pricing";
import { sanitizeAttribution } from "@/lib/attribution";
import { buildRequestDetails, defaultServiceCatalog, quoteDetailsSchema } from "@/lib/service-catalog";
afterEach(cleanup);
const esito = computeQuote({ projectType: "romanzo", textState: "finito-revisionato", wordCount: 60_000, singleService: "proofreading" });
const vat = { vatMode: "excluded" as const, vatRateBps: 2200 };
const details = (complex: boolean) => buildRequestDetails({ details: quoteDetailsSchema.parse({}), catalog: defaultServiceCatalog, wordCount: 60_000, baseCents: 50000, complex, vat });
describe("funnel pre Ads", () => {
  it("trasferisce le parole solo dopo conferma dell'intero libro e invalida l'estratto modificato", () => {
    render(createElement(StatisticheLocali, { reportReady: false }));
    const field = screen.getByLabelText("Il tuo estratto");
    fireEvent.change(field, { target: { value: "Questa è una frase di esempio. ".repeat(60) } });
    fireEvent.click(screen.getByText("Calcola le statistiche"));
    expect(screen.getByRole("link", { name: /Scopri il costo/ }).getAttribute("href")).toBe("/preventivo");
    fireEvent.click(screen.getByRole("checkbox"));
    expect(screen.getByRole("link", { name: /Scopri il costo/ }).getAttribute("href")).toMatch(/^\/preventivo\?parole=\d+$/);
    fireEvent.change(field, { target: { value: "Nuovo estratto" } });
    expect(screen.queryByTestId("statistiche")).toBeNull();
  });
  it("non propone il calendario sotto soglia", () => {
    render(createElement(RisultatoPreventivo, { esito, quoteId: "q1", dettagli: details(false), calendarUrl: "https://example.test/calendar" }));
    expect(screen.queryByText("Prenota una call gratuita")).toBeNull();
  });
  it("propone il calendario solo se configurato e sopra soglia", () => {
    render(createElement(RisultatoPreventivo, { esito, quoteId: "q1", dettagli: details(false), consultationThresholdCents: 0, calendarUrl: "https://example.test/calendar" }));
    expect(screen.getByText("Prenota una call gratuita").getAttribute("href")).toBe("https://example.test/calendar");
  });
  it("ripulisce l'attribuzione dai parametri personali", () => {
    expect(sanitizeAttribution({ landingPath: "/preventivo?email=private%40example.test", utmSource: "chatgpt", utmTerm: "private@example.test", referrer: "https://example.com/private?token=abc" })).toMatchObject({ landingPath: "/preventivo", utmSource: "chatgpt", utmTerm: undefined, referrer: "https://example.com" });
    expect(sanitizeAttribution({ landingPath: "/area-autore/conferma/abc" })).toBeNull();
  });
});
