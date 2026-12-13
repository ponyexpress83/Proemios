import { countWords, measureText } from "./length";

export const excerptLimit = 8000;

/** Segnali descrittivi del solo brano. Nessuna chiamata a modelli o archivi. */
export function readExcerpt(raw: string) {
  const text = raw.trim();
  if (text.length > 80000) throw new Error("Scegli un brano entro 80.000 caratteri.");
  const length = measureText(text);
  if (length.words < 30) throw new Error("Incolla almeno 30 parole per confrontare le frasi.");
  if (length.words > excerptLimit)
    throw new Error("Seleziona un estratto di massimo 8.000 parole.");
  const sentences = Array.from(
    new Intl.Segmenter("it", { granularity: "sentence" }).segment(text),
    ({ segment }) => ({ text: segment.trim(), words: countWords(segment) }),
  ).filter((s) => s.words);
  if (!sentences.length) throw new Error("Non ho trovato frasi leggibili.");
  const longest = sentences.reduce((a, b) => (a.words >= b.words ? a : b));
  const counts = new Map<string, number>();
  for (const word of text
    .normalize("NFC")
    .toLocaleLowerCase("it")
    .match(/\p{L}{5,}/gu) ?? []) {
    if (word.length <= 40) counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  const recurring = [...counts]
    .filter(([, n]) => n >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  return {
    length,
    sentences: sentences.length,
    longest,
    recurring,
    average: Math.round((length.words / sentences.length) * 10) / 10,
  };
}
