/**
 * Lunghezza di un testo nelle quattro unità che si usano in editoria: parole,
 * battute (spazi inclusi), cartelle editoriali e pagine. Funzioni pure, usate
 * nel browser e sul server.
 *
 * La cartella editoriale standard è di 1.800 battute, spazi inclusi. Non è una
 * pagina di Word: quella dipende da carattere, margini e interlinea.
 */
import { WORDS_PER_PAGE } from "@/config/pricing";

export const CHARS_PER_CARTELLA = 1800;
/**
 * Battute medie per parola in un testo italiano, spazio e punteggiatura
 * compresi. Serve solo a stimare le cartelle quando si conosce il numero di
 * parole e non il testo: 300 parole per cartella.
 */
export const AVG_CHARS_PER_WORD = 6;

export type TextLength = { words: number; chars: number; cartelle: number; pages: number; exact: boolean };

export function countWords(text: string): number {
  let count = 0;
  for (const token of text.split(/\s+/)) if (/[\p{L}\p{N}]/u.test(token)) count++;
  return count;
}
/** Battute spazi inclusi: gli a capo e gli spazi ripetuti valgono una battuta. */
export function countChars(text: string): number {
  return Array.from(text.replace(/\s+/gu, " ").trim()).length;
}
/** Cartelle con un decimale, arrotondate per eccesso: mezza cartella si lavora comunque. */
export function cartelleFromChars(chars: number): number {
  return chars <= 0 ? 0 : Math.ceil((chars / CHARS_PER_CARTELLA) * 10) / 10;
}
const pagesFromWords = (words: number) => (words <= 0 ? 0 : Math.max(1, Math.ceil(words / WORDS_PER_PAGE)));

/** Misura esatta, dal testo completo. */
export function measureText(text: string): TextLength {
  const words = countWords(text), chars = countChars(text);
  return { words, chars, cartelle: cartelleFromChars(chars), pages: pagesFromWords(words), exact: true };
}
/** Stima dalle sole parole dichiarate (estratto o numero indicato dall'autore). */
export function estimateFromWords(words: number): TextLength {
  const w = Math.max(0, Math.floor(words));
  const chars = w * AVG_CHARS_PER_WORD;
  return { words: w, chars, cartelle: cartelleFromChars(chars), pages: pagesFromWords(w), exact: false };
}
const it = (n: number, digits = 0) => n.toLocaleString("it-IT", { useGrouping: "always", minimumFractionDigits: digits, maximumFractionDigits: digits });
/** Riga leggibile: «52.000 parole · circa 312.000 battute · circa 173,4 cartelle · circa 174 pagine». */
export function describeLength(length: TextLength): string {
  const about = length.exact ? "" : "circa ";
  return `${it(length.words)} parole · ${about}${it(length.chars)} battute · ${about}${it(length.cartelle, 1)} cartelle · circa ${it(length.pages)} ${length.pages === 1 ? "pagina" : "pagine"}`;
}
