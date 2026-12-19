import { describe, expect, it } from "vitest";
import { computeQuote } from "@/lib/pricing";
import { vociPacchetto } from "@/components/preventivo/costi";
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
