/**
 * Strumenti informativi esposti agli assistenti (MCP): catalogo, stima e
 * guide. Funzioni pure, in sola lettura, che usano lo stesso catalogo e lo
 * stesso motore dei prezzi del sito: nessun prezzo è scritto qui. Non
 * salvano dati, non creano contatti e non ricevono manoscritti.
 */
import { z } from "zod";
import { SERVICES } from "@/config/services";
import { BRAND } from "@/config/brand";
import { services as editorialServices, articles as editorialArticles } from "@/lib/editorial-content";
import { tuttiGliArticoli } from "@/lib/blog";
import { computeQuote } from "@/lib/pricing";
import { pricingInputSchema } from "@/lib/validation";
import { estimateFromWords, describeLength } from "@/lib/length";
import { purchasePath } from "@/lib/platform/commercial";
import { assoluto } from "@/lib/seo";

const PRICE_NOTE = "Prezzi in euro, IVA esclusa. Sono stime calcolate dal listino pubblico: il preventivo definitivo si genera sul sito.";

export function editorialServices_() {
  return {
    brand: BRAND.name,
    priceNote: PRICE_NOTE,
    services: [
      ...SERVICES.filter((s) => s.priceRange).map((s) => ({ slug: s.slug, name: s.name, description: s.claim, includes: s.includes, priceFrom: s.priceRange!.min, priceTo: s.priceRange!.max, url: assoluto(`/servizi/${s.slug}`) })),
      ...editorialServices.map((s) => ({ slug: s.slug, name: s.title, description: s.description, includes: [...s.includes], priceFrom: null, priceTo: null, url: assoluto(`/servizi/${s.slug}`) })),
    ],
    quoteUrl: assoluto("/preventivo"),
  };
}

/** Stessi campi e stessi limiti del preventivatore del sito. */
export const estimateInputShape = {
  projectType: z.enum(["romanzo", "saggio", "memoir", "libro-professionale", "solo-grafica"]).describe("Tipo di opera"),
  textState: z.enum(["finito-revisionato", "finito-da-revisionare", "bozza-incompleta", "solo-materiali"]).describe("Stato del testo; «solo-materiali» significa che il libro è da scrivere"),
  wordCount: z.number().int().min(1).max(2_000_000).describe("Parole del testo, o lunghezza prevista del libro finito se è da scrivere. Una cartella editoriale (1.800 battute) vale circa 300 parole."),
  requestedServices: z.array(z.enum(["editing", "proofreading", "layout", "epub", "cover", "kdp", "isbn", "amazonListing"])).max(8).default([]).describe("Servizi richiesti"),
  singleService: z.enum(["editing", "proofreading", "layout", "epub", "cover", "kdp", "isbn", "amazonListing"]).optional().describe("Se serve una sola lavorazione, quale"),
  urgency: z.enum(["standard", "prioritaria"]).default("standard"),
  materialAmount: z.enum(["scarso", "parziale", "abbondante"]).optional().describe("Solo per libri da scrivere: quanto materiale esiste già"),
};
const estimateInput = z.object(estimateInputShape);

export function estimateQuote(raw: unknown) {
  const args = estimateInput.parse(raw);
  const input = pricingInputSchema.parse({ ...args, requestedServices: args.singleService ? [args.singleService] : args.requestedServices });
  const quote = computeQuote(input);
  const path = purchasePath(input);
  return {
    priceNote: PRICE_NOTE,
    length: describeLength(estimateFromWords(quote.wordCount)),
    // Ghostwriting, memoir e bozze: senza leggere i materiali non esiste un prezzo definitivo.
    binding: false,
    reviewNote: path === "complex" ? "Per questo tipo di progetto il prezzo definitivo richiede la lettura dei materiali da parte del team." : path === "standard" ? "Servizio singolo a prezzo di listino: sul sito si può acquistare direttamente." : "Stima a listino: la proposta acquistabile la conferma il team dopo una verifica del progetto.",
    packages: quote.packages.map((p) => ({ tier: p.tier, name: p.name, recommended: p.recommended, total: p.total, deposit: p.deposit, lineItems: p.lineItems.map((l) => ({ label: l.label, amount: l.amount })), includes: p.includes, excludes: p.excludes })),
    quoteUrl: assoluto("/preventivo"),
  };
}

/** Solo le guide pubblicate: quelle ancora in redazione non escono dal sito. */
export function publishedGuides() {
  const editorial = editorialArticles.map((a) => ({ title: a.title, description: a.summary, category: a.tag, url: assoluto(`/blog/${a.slug}`) }));
  const seen = new Set(editorial.map((g) => g.url));
  const drafted = tuttiGliArticoli().filter((a) => a.pubblicato).map((a) => ({ title: a.titolo, description: a.descrizione, category: a.categoria, url: assoluto(`/blog/${a.slug}`) })).filter((g) => !seen.has(g.url));
  return [...editorial, ...drafted];
}
export const guidanceInputShape = { topic: z.string().trim().max(80).optional().describe("Argomento, ad esempio «ISBN», «editing», «Amazon KDP»") };
export function publishingGuidance(raw: unknown) {
  const { topic } = z.object(guidanceInputShape).parse(raw ?? {});
  const all = publishedGuides();
  const needle = topic?.toLowerCase();
  const matches = needle ? all.filter((a) => `${a.title} ${a.description} ${a.category}`.toLowerCase().includes(needle)) : all;
  return {
    guides: (matches.length ? matches : all).slice(0, 12),
    matched: Boolean(needle && matches.length),
    note: "Le guide sono informative: non garantiscono pubblicazione, vendite o accettazione da parte di un editore.",
  };
}
