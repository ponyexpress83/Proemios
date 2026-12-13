import { expect, it } from "vitest";
import { readExcerpt } from "@/lib/reading";
it("misura soltanto il brano, con esempi tratti dal testo", () => {
  const sentence = "Arrivammo vicino alla stazione proprio mentre stava passando il treno.";
  const r = readExcerpt((sentence + " ").repeat(3));
  expect(r.sentences).toBe(3);
  expect(r.length.words).toBe(30);
  expect(r.longest.text).toBe(sentence);
  expect(r.recurring).toContainEqual(["stazione", 3]);
});
it("rifiuta estratti troppo brevi o lunghi, senza troncarli", () => {
  expect(() => readExcerpt("Solo tre parole")).toThrow(/30 parole/);
  expect(() => readExcerpt("libro ".repeat(8001))).toThrow(/8.000/);
  expect(() => readExcerpt("a".repeat(80001))).toThrow(/80.000/);
});
