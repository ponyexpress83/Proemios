import { describe, expect, it } from "vitest";
import { computeQuote } from "@/lib/pricing";
import { vociPacchetto } from "@/components/preventivo/costi";
import { withVat } from "@/lib/service-catalog";
import { defaultPaymentPolicy } from "@/lib/platform/config";
import { euro, numero } from "@/lib/format";
import { descrizioneBreve } from "@/lib/seo";

describe("riepilogo del preventivo", () => {
  it("le righe mostrate sommano al totale anche con urgenza, sconto volume e minimo", () => {
    const casi = [
      computeQuote({ projectType: "romanzo", textState: "finito-da-revisionare", wordCount: 80_000, requestedServices: [], urgency: "prioritaria" }),
      computeQuote({ projectType: "romanzo", textState: "finito-revisionato", wordCount: 60_000, requestedServices: [], singleService: "proofreading", urgency: "prioritaria" }),
      computeQuote({ projectType: "romanzo", textState: "finito-revisionato", wordCount: 2_000, requestedServices: [], singleService: "proofreading" }),
    ];
    for (const q of casi)
      for (const p of q.packages) {
        const somma = vociPacchetto(p).reduce((t, v) => t + v.amount, 0);
        expect(Math.round(somma)).toBe(p.total);
      }
    const conUrgenza = vociPacchetto(casi[0]!.packages[1]);
    expect(conUrgenza.some((v) => v.key === "urgenza" && v.amount > 0)).toBe(true);
  });

  it("caso di riferimento invariato: 80.000 parole, solo editing, prioritaria", () => {
    // Valori approvati (Master PR 35): cambiano solo con una decisione commerciale.
    const q = computeQuote({ projectType: "romanzo", textState: "finito-revisionato", wordCount: 80_000, requestedServices: [], singleService: "editing", urgency: "prioritaria" });
    const p = q.packages[0]!;
    const vat = { vatMode: defaultPaymentPolicy.vatMode, vatRateBps: defaultPaymentPolicy.vatRateBps };
    const tot = withVat(Math.round(p.total * 100), vat), acc = withVat(Math.round(p.deposit * 100), vat);
    expect(new Set(q.packages.map((x) => x.total))).toEqual(new Set([1877]));
    expect(tot).toEqual({ netCents: 187_700, taxCents: 41_294, grossCents: 228_994 });
    expect(acc.grossCents).toBe(91_622);
    expect(tot.grossCents - acc.grossCents).toBe(137_372);
  });

  it("separa sempre le migliaia, anche sotto 10.000", () => {
    expect(euro(8810).replace(/\s/g, " ")).toBe("8.810 €");
    expect(numero(9500)).toBe("9.500");
  });

  it("taglia le descrizioni di ricerca a 160 caratteri senza spezzare parole", () => {
    const lunga = "parola ".repeat(40).trim();
    const breve = descrizioneBreve(lunga);
    expect(breve.length).toBeLessThanOrEqual(160);
    expect(breve.endsWith("…")).toBe(true);
    expect(descrizioneBreve("Breve.")).toBe("Breve.");
  });
});
