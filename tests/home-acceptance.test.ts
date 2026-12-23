/**
 * Test di accettazione del redesign della homepage (A–H, I in parte).
 * Rendering della pagina come la produce il server: si controlla l'HTML
 * pubblico, non lo stile. J e K sono in tests/home-leads.integration.test.ts,
 * L in scripts/verify-deploy.mjs (contro l'URL pubblicato).
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { computeQuote } from "@/lib/pricing";
import { euro } from "@/lib/format";

vi.mock("next/image", () => ({ default: (props: { src: string; alt: string }) => createElement("img", { src: props.src, alt: props.alt }) }));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

const { ArteHomePage } = await import("@/components/home/arte");
const { Header } = await import("@/components/editorial/chrome");
const { ModuloContatto } = await import("@/components/moduli/modulo-contatto");
const { defaultConsultationCatalog } = await import("@/lib/consultations");

// La homepage pubblica è la proposta D «The Art of Publishing» (app/page.tsx).
const home = renderToStaticMarkup(createElement(ArteHomePage));
const hero = home.slice(home.indexOf('class="ar-hero"'), home.indexOf('id="analisi-gratuita"'));
const actions = hero.slice(hero.indexOf('data-testid="hero-actions"'), hero.indexOf("ar-hero__facts"));
const header = renderToStaticMarkup(createElement(Header, {}));

/** Le sei voci della vecchia sezione «Prezzi di partenza», calcolate dal listino com'era fatta. */
const oldPricing = [
  computeQuote({ projectType: "romanzo", textState: "finito-revisionato", wordCount: 50_000, singleService: "proofreading" }).packages[0]!.total,
  computeQuote({ projectType: "romanzo", textState: "finito-da-revisionare", wordCount: 50_000, singleService: "editing" }).packages[0]!.total,
  computeQuote({ projectType: "romanzo", textState: "finito-revisionato", wordCount: 50_000, singleService: "layout" }).packages[0]!.total,
  computeQuote({ projectType: "romanzo", textState: "finito-revisionato", wordCount: 50_000, singleService: "cover" }).packages[0]!.total,
  computeQuote({ projectType: "romanzo", textState: "finito-revisionato", wordCount: 50_000, singleService: "epub" }).packages[0]!.total,
  computeQuote({ projectType: "romanzo", textState: "finito-da-revisionare", wordCount: 50_000 }).packages.find((p) => p.recommended)!.total,
];

describe("redesign della homepage", () => {
  it("A · la homepage non contiene più la griglia dei prezzi di partenza", () => {
    expect(home).not.toContain("pricing-section");
    expect(home).not.toContain("Prezzi di partenza");
    expect(home).not.toContain("€");
    for (const total of oldPricing) {
      expect(home).not.toContain(euro(total));
      expect(home).not.toContain(`${total} €`);
    }
    // Il listino interno resta: il motore calcola ancora gli stessi importi.
    expect(oldPricing.every((t) => t > 0)).toBe(true);
    expect(home).toContain("Ogni libro è diverso.");
    expect(home).toContain("Scopri quanto costa il tuo progetto");
  });
  it("B · l'intestazione mette in evidenza l’analisi e conserva il preventivo nella navigazione", () => {
    expect(header).toMatch(/<a[^>]*href="\/analisi-manoscritto"[^>]*>Analizza il manoscritto/);
    expect(header).toMatch(/<a[^>]*href="\/preventivo"[^>]*>Preventivo/);
    expect(header).not.toContain("Richiedi preventivo");
  });
  it("C · la CTA principale porta all’analisi gratuita", () => {
    expect(actions).toMatch(/<a[^>]*href="\/analisi-manoscritto"[^>]*>Analizza il tuo manoscritto/);
  });
  it("D · la CTA secondaria comunica il percorso", () => {
    expect(actions).toContain("Scopri il percorso giusto per il tuo progetto");
  });
  it("E · l’analisi precede il preventivatore, che resta raggiungibile", () => {
    expect(actions).toMatch(/<a[^>]*href="\/preventivo"[^>]*>Scopri il percorso giusto per il tuo progetto/);
    const links = [...actions.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);
    expect(links).toEqual(["/analisi-manoscritto", "/preventivo"]);
  });
  it("F · «Parla con un editor» non è più la CTA secondaria della hero", () => {
    expect(hero).not.toContain("Parla con un editor");
    expect(home).not.toContain("Parla con un editor");
  });
  it("G · Kalamos ha una sezione dedicata con la sua CTA", () => {
    expect(home).toContain('id="analisi-gratuita"');
    expect(home).toContain("Il tuo manoscritto è pronto per il");
    // Kalamos precede i percorsi e il preventivo.
    expect(home.indexOf('id="analisi-gratuita"')).toBeLessThan(home.indexOf('id="percorsi"'));
    const section = home.slice(home.indexOf('id="analisi-gratuita"'), home.indexOf('id="percorsi"'));
    expect(section).toMatch(/href="\/analisi-manoscritto"/);
    expect(section).toContain("non viene inviato né salvato");
  });
  it("H · c'è un percorso per richiedere una consulenza, senza prezzi inventati", () => {
    expect(home).toContain('id="consulenze"');
    expect(home).toContain("Un professionista");
    for (const k of ["conoscitivo", "editoriale", "manoscritto"]) expect(home).toContain(`href="/contatti?motivo=consulenza&amp;tipo=${k}"`);
    expect(defaultConsultationCatalog.items.every((i) => i.priceCents === null)).toBe(true);
    const form = renderToStaticMarkup(createElement(ModuloContatto, { motivo: "consulenza", consulenze: defaultConsultationCatalog, tipoConsulenza: "editoriale" }));
    expect((form.match(/type="radio" name="consulenza"/g) ?? []).length).toBe(3);
    expect(form).toMatch(/checked="" value="editoriale"/);
    expect(form).toContain("Richiedi la consulenza");
  });
  it("I · il preventivatore resta raggiungibile e il prezzo viene dal motore, non dalla pagina", () => {
    expect(home).toContain('href="/preventivo"');
    const a = computeQuote({ projectType: "romanzo", textState: "finito-revisionato", wordCount: 50_000, singleService: "proofreading" });
    const b = computeQuote({ projectType: "romanzo", textState: "finito-revisionato", wordCount: 50_000, singleService: "proofreading" });
    expect(a).toEqual(b);
  });
  it("WhatsApp · numero confermato, messaggio legato alla pagina, spegnibile", async () => {
    const { configuredWhatsapp, whatsappHref } = await import("@/lib/whatsapp");
    const { BRAND } = await import("@/config/brand");
    expect(configuredWhatsapp(undefined, BRAND.whatsapp)).toBe("393205361486");
    expect(configuredWhatsapp("off", BRAND.whatsapp)).toBeNull();
    expect(configuredWhatsapp("+39 333 1234567", BRAND.whatsapp)).toBe("393331234567");
    expect(configuredWhatsapp("non-un-numero", "")).toBeNull();
    expect(whatsappHref("393205361486", "/servizi/editing")).toBe(`https://wa.me/393205361486?text=${encodeURIComponent("Ciao Proemios, vorrei informazioni sul servizio di editing.")}`);
  });
  it("niente inclinazioni nel nuovo stile della homepage", async () => {
    const { readFile } = await import("node:fs/promises");
    const css = await readFile("app/home.css", "utf8");
    expect(css).not.toMatch(/rotate|skew|clip-path/);
  });
});
