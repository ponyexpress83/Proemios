import { describe, expect, it } from "vitest";
import { CHARS_PER_CARTELLA, cartelleFromChars, countChars, describeLength, estimateFromWords, measureText } from "@/lib/length";

describe("text length: words, characters, editorial cartelle and pages", () => {
  it("counts characters with spaces, collapsing line breaks and repeated spaces", () => {
    expect(countChars("  Era  una notte\n\nbuia. ")).toBe("Era una notte buia.".length);
    expect(countChars("")).toBe(0);
    // Le lettere accentate e le emoji valgono una battuta.
    expect(countChars("perché 📚")).toBe(8);
  });
  it("uses the 1,800-character cartella and rounds up to one decimal", () => {
    expect(CHARS_PER_CARTELLA).toBe(1800);
    expect(cartelleFromChars(1800)).toBe(1);
    expect(cartelleFromChars(1801)).toBe(1.1);
    expect(cartelleFromChars(900)).toBe(0.5);
    expect(cartelleFromChars(0)).toBe(0);
  });
  it("measures a full text exactly", () => {
    const text = Array.from({ length: 600 }, () => "parola").join(" ");
    const m = measureText(text);
    expect(m).toMatchObject({ words: 600, chars: 600 * 7 - 1, exact: true, pages: 2 });
    expect(m.cartelle).toBe(2.4);
  });
  it("estimates from a declared word count and says so", () => {
    const e = estimateFromWords(52_000);
    expect(e).toMatchObject({ words: 52_000, chars: 312_000, cartelle: 173.4, pages: 174, exact: false });
    expect(describeLength(e)).toBe("52.000 parole · circa 312.000 battute · circa 173,4 cartelle · circa 174 pagine");
    expect(describeLength(measureText("Una frase breve."))).toBe("3 parole · 16 battute · 0,1 cartelle · circa 1 pagine");
    expect(estimateFromWords(-5)).toMatchObject({ words: 0, cartelle: 0, pages: 0 });
  });
});
