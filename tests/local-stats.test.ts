import { describe, expect, it } from "vitest";
import { localStats, LOCAL_MAX_WORDS } from "@/lib/local-stats";

const frase = "Il vecchio faro guardava il mare grigio mentre la tempesta saliva lentamente dalla costa lontana.";
describe("statistiche locali del testo", () => {
  it("rifiuta gli estratti sotto le 30 parole e accetta da 30 in su", () => {
    expect(localStats("Poche parole soltanto.")).toEqual({ ok: false, reason: "breve", parole: 3 });
    const trenta = Array.from({ length: 30 }, (_, i) => `parola${i}`).join(" ") + ".";
    const r = localStats(trenta);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.stats.length.words).toBe(30);
  });
  it("oltre le 8.000 parole analizza solo le prime 8.000 e lo dichiara", () => {
    const lungo = Array.from({ length: 700 }, () => frase).join(" ");
    const r = localStats(lungo);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.stats.troncato).toBe(true);
    expect(r.stats.paroleTotali).toBe(700 * 15);
    expect(r.stats.length.words).toBe(LOCAL_MAX_WORDS);
  });
  it("misura frasi, leggibilità, ripetizioni, avverbi e dialoghi", () => {
    const testo = [
      "«Dove vai?» chiese Anna.",
      "— Al faro, rispose lui.",
      ...Array.from({ length: 6 }, () => frase),
      "La tempesta arrivò improvvisamente, e il faro tremò violentemente sotto la tempesta.",
    ].join("\n");
    const r = localStats(testo);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const s = r.stats;
    expect(s.troncato).toBe(false);
    expect(s.metriche.gulpease).toBeGreaterThan(0);
    expect(s.metriche.gulpease).toBeLessThanOrEqual(100);
    expect(s.fraseMassima).toBeGreaterThanOrEqual(15);
    expect(s.varietaLessicale).toBeGreaterThan(0);
    expect(s.varietaLessicale).toBeLessThanOrEqual(100);
    // «faro» e «tempesta» ricorrono otto volte ciascuna: a parità di occorrenze, ordine alfabetico.
    expect(s.ripetute.slice(0, 2)).toMatchObject([{ parola: "faro", volte: 8 }, { parola: "tempesta", volte: 8 }]);
    // Le parole grammaticali non compaiono tra le ripetizioni.
    expect(s.ripetute.map((x) => x.parola)).not.toContain("mentre");
    expect(s.avverbiMentePerMille).toBeGreaterThan(0);
    expect(s.quotaDialogo).toBe(Math.round((2 / 9) * 100));
  });
  it("è una funzione pura: stesso testo, stesso risultato", () => {
    const testo = Array.from({ length: 10 }, () => frase).join(" ");
    expect(localStats(testo)).toEqual(localStats(testo));
  });
});
