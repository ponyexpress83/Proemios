import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { LEGAL_DOCUMENTS, publishedVersion, purchaseDocuments } from "@/lib/legal/registry";
import { termsSnapshot } from "@/lib/platform/legal";

/**
 * Impronte delle versioni già pubblicate e quindi accettabili. Un testo
 * cambiato senza versione nuova fa fallire il test: i contratti conclusi
 * restano legati al testo che il cliente ha visto. Per una versione nuova si
 * aggiunge una riga, non si modifica quella esistente.
 */
const PUBLISHED_TERMS: Record<string, string> = {
  "2026-10-v1": "7f9a7ca9e0780ffda3ba76a9f6f014c7cc549f01de60084d4723d21c1940de50",
};

describe("registro dei documenti legali", () => {
  it("una versione pubblicata delle condizioni non cambia testo", () => {
    const t = termsSnapshot();
    expect(PUBLISHED_TERMS[t.version], `versione ${t.version} senza impronta registrata`).toBeDefined();
    expect(t.hash).toBe(PUBLISHED_TERMS[t.version]);
  });
  it("le bozze restano bozze, esistono in docs/legale e non diventano vincolanti", () => {
    const drafts = LEGAL_DOCUMENTS.filter((d) => d.status !== "published");
    expect(drafts.length).toBeGreaterThan(0);
    for (const d of drafts) {
      expect(d.route, d.id).toBeUndefined();
      expect(existsSync(d.draft!), d.draft).toBe(true);
      expect(() => publishedVersion(d.id)).toThrow();
    }
    expect(purchaseDocuments(["editing"]).map((d) => d.id)).not.toContain("condizioni-generali-vendita");
  });
  it("ogni documento ha un identificativo unico", () => {
    expect(new Set(LEGAL_DOCUMENTS.map((d) => d.id)).size).toBe(LEGAL_DOCUMENTS.length);
  });
});
