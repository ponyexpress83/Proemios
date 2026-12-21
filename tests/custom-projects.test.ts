import { describe, expect, it } from "vitest";
import { CUSTOM_PROJECT_KINDS, CUSTOM_PROJECTS, customProjectKind } from "@/lib/custom-projects";
import { serviceAreas } from "@/lib/editorial-content";

describe("progetti su misura", () => {
  it("coprono i servizi non standardizzabili confermati dal titolare", () => {
    const labels = CUSTOM_PROJECT_KINDS.map((k) => CUSTOM_PROJECTS[k].label.toLowerCase()).join(" | ");
    for (const s of ["ricerca e raccolta documentale", "archivio familiare o aziendale", "genealogica", "autobiografia", "romanzo ispirato", "libro d’impresa", "linkedin", "comunicazione professionale", "promozione artistica, culturale e letteraria", "comunicati stampa", "ufficio stampa", "social media", "pubblicazione e promozione editoriale"]) {
      expect(labels).toContain(s);
    }
  });

  it("non mostrano prezzi né promettono risultati; Studio resta in arrivo", () => {
    for (const k of CUSTOM_PROJECT_KINDS) {
      const text = JSON.stringify(CUSTOM_PROJECTS[k]);
      expect(text).not.toMatch(/€|\d+\s*euro/i);
      expect(text).not.toMatch(/(?<!non (possiamo )?)garant/i); // «garantire» solo al negativo
    }
    expect(CUSTOM_PROJECTS.studio.label).toContain("in arrivo");
  });

  it("i link del catalogo puntano a tipi esistenti", () => {
    const tipi = serviceAreas.flatMap((a) => a.links.map(([, href]) => href)).filter((h) => h.includes("motivo=progetto")).map((h) => new URL(h, "https://x").searchParams.get("tipo") ?? undefined);
    expect(tipi.length).toBeGreaterThan(0);
    for (const t of tipi) expect(customProjectKind(t)).toBe(t);
    expect(customProjectKind("inventato")).toBeUndefined();
  });
});
