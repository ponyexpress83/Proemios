import { describe, it, expect } from "vitest";
import {
  journeyReducer,
  initialJourney,
  editorialStages,
  editorialScene,
} from "@/lib/editorial-journey";
import { quotePrefill, quoteStep, applyAnalysisWords, hasManuscript } from "@/lib/quote-brief";
import { quoteWizardUrl } from "@/lib/quote-assistant";
import { computeQuote } from "@/lib/pricing";
import { paths, services } from "@/lib/editorial-content";
import { defaultServiceCatalog } from "@/lib/service-catalog";
import { SERVIZI } from "@/components/preventivo/opzioni";
import { AUTHOR_SECTIONS, authorSection } from "@/components/author/navigation";

describe("narrazione editoriale", () => {
  it("compie un solo ciclo e resta sulla pubblicazione", () => {
    let state = initialJourney;
    for (let i = 0; i < 6; i++) state = journeyReducer(state, { type: "tick" });
    expect(state).toEqual({ phase: 5, mode: "finished" });
    expect(journeyReducer(state, { type: "tick" })).toEqual(state);
    expect(journeyReducer(state, { type: "replay" })).toEqual(initialJourney);
  });
  it("la scelta manuale sospende finché non si riprende esplicitamente", () => {
    const state = journeyReducer(initialJourney, { type: "select", phase: 3 });
    expect(journeyReducer(state, { type: "tick" })).toEqual(state);
    expect(journeyReducer(journeyReducer(state, { type: "toggle" }), { type: "tick" }).phase).toBe(
      4,
    );
  });
  it("le sei fasi hanno composizioni riconoscibili e distinte", () => {
    const scenes = editorialStages.map((_, i) => decodeURIComponent(editorialScene(i)));
    expect(new Set(scenes).size).toBe(6);
    [
      "CAPITOLO UNO",
      "UNA NUOVA LETTURA",
      "APPROVATO",
      "PROPOSTA B",
      "LA GABBIA EDITORIALE",
      "EPUB",
    ].forEach((text, i) => expect(scenes[i]).toContain(text));
  });
});
describe("brief e passaggio facoltativo", () => {
  it("trasferisce materiali, servizi e prezzi senza divergenze", () => {
    const input = {
      projectType: "memoir" as const,
      textState: "solo-materiali" as const,
      wordCount: 80000,
      materialAmount: "scarso" as const,
      requestedServices: ["cover" as const, "editing" as const],
      urgency: "prioritaria" as const,
    };
    const prefill = quotePrefill(
      Object.fromEntries(new URL(quoteWizardUrl(input), "https://example.test").searchParams),
    );
    const restored = {
      projectType: prefill.tipo!,
      textState: prefill.statoTesto!,
      wordCount: prefill.parole!,
      materialAmount: prefill.materiale,
      requestedServices: prefill.servizi,
      urgency: prefill.tempi,
    };
    expect(computeQuote(restored)).toEqual(computeQuote(input));
  });
  it("salta l’upload per un’idea, anche tornando indietro", () => {
    expect(hasManuscript({ projectType: "memoir", textState: "solo-materiali" })).toBe(false);
    expect(quoteStep(2, 1, false)).toBe(4);
    expect(quoteStep(4, -1, false)).toBe(2);
    expect(quoteStep(2, 1, true)).toBe(3);
    expect(quoteStep(3, 1, true)).toBe(4);
  });
  it("applica il report solo al conteggio e conserva tutto il brief", () => {
    const brief = {
      parole: 50000,
      tipo: "saggio",
      servizi: ["cover"],
      note: "Storia di lavoro",
      nome: "",
    };
    expect(applyAnalysisWords(brief, 1200)).toEqual({ ...brief, parole: 1200 });
    expect(brief.parole).toBe(50000);
    expect(applyAnalysisWords(brief, -1)).toBe(brief);
  });
  it("mappa la quinta pagina a un prezzo supportato conservandone il contesto", () => {
    expect(paths).toHaveLength(9);
    expect(paths.map((p) => p.slug)).toEqual([
      "libro-gia-scritto",
      "idea-da-sviluppare",
      "memoir",
      "libro-professionale",
      "storia-impresa",
      "scritto-con-ai",
      "libro-pubblicato",
      "archivio-di-famiglia",
      "comunicazione-professionale",
    ]);
    // Percorsi su misura: niente prezzo automatico, vanno alla richiesta di progetto.
    expect(paths.find((p) => p.slug === "archivio-di-famiglia")).toMatchObject({ ctaHref: "/contatti?motivo=progetto&tipo=archivio" });
    expect(paths.find((p) => p.slug === "comunicazione-professionale")).toMatchObject({ ctaHref: "/contatti?motivo=progetto&tipo=comunicazione" });
    // Testo scritto con l'AI: si parte da un testo finito; il libro già pubblicato va alla richiesta di promozione.
    expect(quotePrefill({ percorso: "scritto-con-ai" })).toMatchObject({ statoTesto: "finito-da-revisionare", contesto: expect.stringContaining("intelligenza artificiale") });
    expect(paths.find((p) => p.slug === "libro-pubblicato")).toMatchObject({ ctaHref: "/contatti?motivo=promozione" });
    expect(quotePrefill({ percorso: paths[4]!.slug })).toMatchObject({
      tipo: "libro-professionale",
      contesto: expect.stringContaining("impresa"),
    });
  });
  it("sette sezioni condivise, con fallback sicuro", () => {
    expect(AUTHOR_SECTIONS.map((s) => s.name)).toEqual([
      "Panoramica",
      "Il mio libro",
      "Messaggi",
      "File e revisioni",
      "Approvazioni",
      "Pagamenti",
      "Consegne",
    ]);
    expect(authorSection("payments")).toBe("payments");
    expect(authorSection("admin")).toBe("overview");
  });
});

describe("pagine servizio differenziate", () => {
  it("ogni servizio ha pubblico, problema, escluso, fasi, esiti, metodo e AI", () => {
    expect(services).toHaveLength(7);
    for (const s of services) {
      for (const k of ["audience", "problem", "outcome", "method", "ai"] as const) expect(s[k].length, s.slug + "." + k).toBeGreaterThan(40);
      expect(s.excludes.length).toBeGreaterThan(0);
      expect(s.process.length).toBe(4);
    }
  });
  it("i servizi aggiuntivi esistono nel catalogo o nel preventivatore, senza prezzi né promesse vietate", () => {
    const noti = new Set([...defaultServiceCatalog.items.map((i) => i.name), ...SERVIZI.map((x) => x.label)]);
    for (const s of services) {
      for (const a of s.addons) expect(noti.has(a), s.slug + ": " + a).toBe(true);
      const testo = JSON.stringify(s);
      expect(testo).not.toMatch(/€|umanizz|detector|100% umano|garantiamo/i);
    }
  });
});
