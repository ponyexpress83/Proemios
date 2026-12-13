/**
 * Statistiche del testo calcolate nel browser: il manoscritto non lascia il
 * dispositivo e nessun modello generativo lo legge.
 *
 * Sono misure, non giudizi: non valutano la qualità del libro e non dicono
 * nulla sull'uso di intelligenza artificiale nella scrittura. La valutazione
 * editoriale resta il lavoro di una persona.
 */
import { calcolaMetriche, etichettaGulpease, type MetricheTesto } from "./metrics";
import { measureText, type TextLength } from "./length";

export const LOCAL_MIN_WORDS = 30;
export const LOCAL_MAX_WORDS = 8_000;

/** Parole grammaticali e verbi di servizio: non dicono nulla sulle ripetizioni di un testo. */
const STOPWORDS = new Set("alla alle allo agli anche ancora avere aveva avevano avevo aver come con contro cosa così cui dagli dalla dalle dallo degli della delle dello dentro deve dopo dove ecco egli ella erano essere fatto fino fosse fuori gli hanno invece loro mentre mia mie miei mio molto negli nella nelle nello niente noi non nostra nostro ogni oltre perché però più poi prima proprio può qualche quale quando quanto quel quella quelle quelli quello questa queste questi questo senza sempre sia siamo sono sopra sotto stata stato stati stava stavano sua sue sugli sulla sulle sullo suo suoi tanto tra tua tuo tutta tutte tutti tutto una uno verso voi volta era per che del dei nel sul dal col quei chi cosa ciò fra già mai solo quindi dunque allora essa esso essi sarà sarebbe aveva abbiamo avete siete fare faceva detto disse dice".split(" "));

export interface LocalStats {
  length: TextLength;
  metriche: MetricheTesto;
  leggibilita: string;
  /** Frase più lunga, in parole. */
  fraseMassima: number;
  /** Varietà lessicale: parole diverse su cento, media su finestre di 100 parole (MATTR). */
  varietaLessicale: number;
  /** Parole piene più ripetute, con le occorrenze per mille parole. */
  ripetute: Array<{ parola: string; volte: number; perMille: number }>;
  /** Avverbi in -mente ogni mille parole. */
  avverbiMentePerMille: number;
  /** Quota di righe di dialogo (caporali, virgolette alte o lineetta). */
  quotaDialogo: number;
  /** true se il testo superava il limite e sono state analizzate solo le prime parole. */
  troncato: boolean;
  paroleTotali: number;
}
export type LocalStatsResult = { ok: true; stats: LocalStats } | { ok: false; reason: "breve"; parole: number };

const tokens = (text: string) => (text.toLowerCase().match(/[\p{L}]+(?:['’][\p{L}]+)?/gu) ?? []).flatMap((t) => t.split(/['’]/)).filter(Boolean);

/** Analizza un estratto da 30 a 8.000 parole; oltre il limite considera solo le prime 8.000. */
export function localStats(text: string): LocalStatsResult {
  const all = text.trim().split(/\s+/).filter(Boolean);
  if (all.length < LOCAL_MIN_WORDS) return { ok: false, reason: "breve", parole: all.length };
  const troncato = all.length > LOCAL_MAX_WORDS;
  // Si tronca sul testo originale, per non perdere punteggiatura e a capo.
  let sample = text.trim();
  if (troncato) {
    const re = /\S+/g;
    let count = 0, end = sample.length, match: RegExpExecArray | null;
    while ((match = re.exec(sample))) if (++count === LOCAL_MAX_WORDS) { end = match.index + match[0].length; break; }
    sample = sample.slice(0, end);
  }
  const metriche = calcolaMetriche(sample);
  const words = tokens(sample);
  const frasi = sample.split(/[.!?…]+(?:\s|$)/u).map((f) => f.trim()).filter(Boolean);
  const fraseMassima = frasi.reduce((max, f) => Math.max(max, f.split(/\s+/).length), 0);
  // MATTR: media della varietà su finestre mobili, così non dipende dalla lunghezza del testo.
  const window = Math.min(100, words.length);
  const counts = new Map<string, number>();
  let distinct = 0, sum = 0, windows = 0;
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    counts.set(w, (counts.get(w) ?? 0) + 1);
    if (counts.get(w) === 1) distinct++;
    if (i >= window) { const out = words[i - window]!; const n = counts.get(out)! - 1; counts.set(out, n); if (n === 0) distinct--; }
    if (i >= window - 1) { sum += distinct / window; windows++; }
  }
  const frequency = new Map<string, number>();
  for (const w of words) if (w.length >= 4 && !STOPWORDS.has(w)) frequency.set(w, (frequency.get(w) ?? 0) + 1);
  const ripetute = [...frequency.entries()].filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "it")).slice(0, 8).map(([parola, volte]) => ({ parola, volte, perMille: Math.round((volte / words.length) * 10000) / 10 }));
  const mente = words.filter((w) => w.length > 6 && w.endsWith("mente")).length;
  const righe = sample.split(/\n+/).map((r) => r.trim()).filter(Boolean);
  const dialogo = righe.filter((r) => /^[«“"—–-]\s?\p{L}/u.test(r) || /«[^»]+»/.test(r)).length;
  return {
    ok: true,
    stats: {
      length: measureText(sample),
      metriche,
      leggibilita: etichettaGulpease(metriche.gulpease),
      fraseMassima,
      varietaLessicale: windows ? Math.round((sum / windows) * 100) : 0,
      ripetute,
      avverbiMentePerMille: words.length ? Math.round((mente / words.length) * 10000) / 10 : 0,
      quotaDialogo: righe.length ? Math.round((dialogo / righe.length) * 100) : 0,
      troncato,
      paroleTotali: all.length,
    },
  };
}
