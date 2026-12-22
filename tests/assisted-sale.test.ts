// @vitest-environment jsdom
import { createElement } from "react";
import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { RisultatoPreventivo } from "@/components/preventivo/risultato";
import { computeQuote } from "@/lib/pricing";

afterEach(cleanup);

const esito = computeQuote({ projectType: "romanzo", textState: "finito-revisionato", wordCount: 60_000, requestedServices: [], singleService: "proofreading" });

describe("vendita assistita", () => {
  it("senza area autore attiva non propone account né pagamento online", () => {
    render(createElement(RisultatoPreventivo, { esito, quoteId: "q1", commercialState: "offer", demo: true, accountsReady: false }));
    expect(screen.queryByText(/Crea l’account/)).toBeNull();
    expect(screen.getByTestId("vendita-assistita").textContent).toMatch(/consulente commerciale/);
  });

  it("con l'area autore attiva propone la conferma dall'account", () => {
    render(createElement(RisultatoPreventivo, { esito, quoteId: "q1", commercialState: "offer", demo: true, accountsReady: true }));
    expect(screen.getAllByText(/Crea l’account e conferma/).length).toBeGreaterThan(0);
    expect(screen.queryByTestId("vendita-assistita")).toBeNull();
  });
  it("con pagamento o accettazione spenti sul server chiede la proposta invece di proporre l'acquisto", () => {
    render(createElement(RisultatoPreventivo, { esito, quoteId: "q1", commercialState: "offer", demo: true, accountsReady: true, purchaseReady: false }));
    expect(screen.queryAllByText(/Crea l’account e conferma/)).toHaveLength(0);
    expect(screen.getAllByText(/Crea l’account e chiedi la proposta/).length).toBeGreaterThan(0);
  });
});
