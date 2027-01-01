/**
 * Catalogo dei servizi aggiuntivi del preventivo e dettagli della richiesta.
 *
 * Funzioni pure, usate nel browser (anteprima) e sul server (preventivo
 * salvato): il calcolo è aritmetico e verificabile, nessun modello decide un
 * prezzo. Il catalogo è la regola versionata «service-catalog», modificabile
 * dall'amministrazione. Un servizio senza prezzo è «su preventivo»: il cliente
 * lo può chiedere, l'importo lo indica il team nella proposta.
 *
 * I prezzi dei servizi principali (editing, correzione, impaginazione…) restano
 * in config/pricing.ts e non passano da qui.
 */
import { z } from "zod";
import { estimateFromWords } from "./length";

export const EXTRA_CATEGORIES = { testo: "Sul testo", pubblicazione: "Pubblicazione", grafica: "Grafica", promozione: "Promozione e sito" } as const;
export type ExtraCategory = keyof typeof EXTRA_CATEGORIES;
export const EXTRA_UNITS = { flat: "a forfait", per_cartella: "a cartella" } as const;

const extraKey = z.string().regex(/^[a-z0-9_-]{2,40}$/);
const extraItemSchema = z.object({
  key: extraKey,
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(240),
  category: z.enum(["testo", "pubblicazione", "grafica", "promozione"]),
  /** Prezzo in centesimi, IVA esclusa. null = su preventivo. */
  priceCents: z.number().int().min(0).max(5_000_000).nullable(),
  unit: z.enum(["flat", "per_cartella"]),
  active: z.boolean(),
}).strict();
export type ExtraItem = z.infer<typeof extraItemSchema>;

export const serviceCatalogSchema = z.object({
  version: z.string().min(1).max(60),
  /** Da questo imponibile in su il percorso prevede un colloquio di approfondimento. */
  consultationThresholdCents: z.number().int().min(0).max(10_000_000),
  items: z.array(extraItemSchema).max(60),
  approvedAt: z.string().optional(),
  approvedBy: z.string().optional(),
}).strict().refine((c) => new Set(c.items.map((i) => i.key)).size === c.items.length, { message: "Ogni servizio deve avere una chiave diversa." });
export type ServiceCatalog = z.infer<typeof serviceCatalogSchema>;

/**
 * Proposta iniziale: i servizi indicati dal titolare, tutti «su preventivo».
 * Nessun prezzo è inventato: gli importi si inseriscono nelle impostazioni.
 */
export const defaultServiceCatalog: ServiceCatalog = {
  version: "servizi-proposta-v2",
  consultationThresholdCents: 200_000,
  items: [
    { key: "valutazione-editoriale", name: "Valutazione editoriale", description: "Lettura professionale con una relazione su punti di forza e interventi consigliati.", category: "testo", priceCents: null, unit: "flat", active: true },
    { key: "scheda-editoriale", name: "Scheda editoriale", description: "Scheda di presentazione dell'opera per editori, agenti e concorsi.", category: "testo", priceCents: null, unit: "flat", active: true },
    { key: "traduzione", name: "Traduzione", description: "Traduzione del testo da o verso un'altra lingua.", category: "testo", priceCents: null, unit: "per_cartella", active: true },
    { key: "seconda-correzione", name: "Seconda correzione di bozze", description: "Un secondo giro di correzione sul testo già impaginato.", category: "testo", priceCents: null, unit: "per_cartella", active: true },
    { key: "secondo-editing", name: "Secondo editing", description: "Un secondo giro di editing dopo le tue revisioni.", category: "testo", priceCents: null, unit: "per_cartella", active: true },
    { key: "copertina-cartacea", name: "Copertina per la stampa", description: "Dorso e quarta di copertina per l'edizione cartacea, oltre alla copertina dell'ebook.", category: "grafica", priceCents: null, unit: "flat", active: true },
    { key: "logo-stemma", name: "Logo o stemma", description: "Un marchio per la collana, l'autore o la casa editrice.", category: "grafica", priceCents: null, unit: "flat", active: true },
    { key: "sito-autore", name: "Sito dell'autore", description: "Un sito per presentare te e i tuoi libri, realizzato con ProntoSito.", category: "promozione", priceCents: null, unit: "flat", active: true },
    { key: "promozione", name: "Servizi promozionali", description: "Materiali e attività per far conoscere il libro. Non garantiscono vendite.", category: "promozione", priceCents: null, unit: "flat", active: true },
    { key: "sinossi-quarta", name: "Sinossi e testo di quarta", description: "Testi per presentare il libro, distinti dalla grafica della copertina; solo se non già inclusi.", category: "testo", priceCents: null, unit: "flat", active: true },
    { key: "lancio-amazon-ads", name: "Avvio campagne Amazon Ads", description: "Impostazione e gestione iniziale da concordare. Budget pubblicitario separato, nessuna garanzia di vendite.", category: "promozione", priceCents: null, unit: "flat", active: true },
    { key: "kit-social-lancio", name: "Kit contenuti social per il libro", description: "Visual e testi per il lancio, da concordare solo se non già inclusi nel pacchetto.", category: "promozione", priceCents: null, unit: "flat", active: true },
  ],
};

export const GENRES = { narrativa: "Narrativa", saggistica: "Saggistica", memoir: "Memoir o biografia", poesia: "Poesia", ragazzi: "Bambini e ragazzi", manualistica: "Manuale o libro professionale", altro: "Altro" } as const;
export const PROCESSING = {
  no_preference: "Nessuna preferenza",
  human_only: "Solo lavorazione umana, senza AI generativa",
  ai_assisted: "Lavorazione assistita dall'AI, sempre verificata da un professionista",
} as const;
export const EDITING_LEVELS = { standard: "Editing standard: stile, chiarezza, coerenza", approfondito: "Editing approfondito: struttura e riscrittura di alcune parti" } as const;
export const LENGTH_UNITS = { parole: "Parole", cartelle: "Cartelle (1.800 battute)", battute: "Battute, spazi inclusi", pagine: "Pagine (circa 300 parole)" } as const;
export type LengthUnit = keyof typeof LENGTH_UNITS;

/** Dettagli della richiesta che non entrano nel motore dei prezzi. */
export const quoteDetailsSchema = z.object({
  extras: z.array(extraKey).max(20).default([]),
  genre: z.enum(Object.keys(GENRES) as [keyof typeof GENRES, ...Array<keyof typeof GENRES>]).optional(),
  processing: z.enum(["no_preference", "human_only", "ai_assisted"]).default("no_preference"),
  editingLevel: z.enum(["standard", "approfondito"]).optional(),
  lengthUnit: z.enum(["parole", "cartelle", "battute", "pagine"]).default("parole"),
  /** Facoltativi, indicati dalla persona: orientano la proposta, non cambiano il prezzo calcolato. */
  budget: z.enum(["fino-500", "500-1500", "1500-3000", "oltre-3000", "da-definire"]).optional(),
  timing: z.enum(["subito", "entro-3-mesi", "entro-6-mesi", "senza-fretta"]).optional(),
  /** Colloquio commerciale facoltativo: non modifica il prezzo o l'acquistabilità. */
  introCallRequested: z.boolean().optional(),
}).strict();
export const BUDGET_LABELS = { "fino-500": "fino a 500 €", "500-1500": "500–1.500 €", "1500-3000": "1.500–3.000 €", "oltre-3000": "oltre 3.000 €", "da-definire": "da definire" } as const;
export const TIMING_LABELS = { subito: "il prima possibile", "entro-3-mesi": "entro 3 mesi", "entro-6-mesi": "entro 6 mesi", "senza-fretta": "senza fretta" } as const;
export type QuoteDetails = z.infer<typeof quoteDetailsSchema>;

/** Converte in parole la lunghezza indicata in un'altra unità: una cartella vale 300 parole, come una pagina. */
export function wordsFrom(value: number, unit: LengthUnit): number {
  const n = Math.max(0, value);
  return Math.round(unit === "parole" ? n : unit === "battute" ? n / 6 : n * 300);
}
export function wordsTo(words: number, unit: LengthUnit): number {
  const n = Math.max(0, words);
  return unit === "parole" ? Math.round(n) : unit === "battute" ? Math.round(n * 6) : Math.round((n / 300) * 10) / 10;
}

export type ExtraLine = { key: string; name: string; unit: ExtraItem["unit"]; quantity: number; unitPriceCents: number | null; amountCents: number | null };
export type ExtrasSummary = { lines: ExtraLine[]; pricedCents: number; onRequest: string[]; catalogVersion: string };

/**
 * Prezzo dei servizi aggiuntivi scelti: forfait, oppure prezzo a cartella per
 * il numero di cartelle del testo. Chiavi sconosciute o servizi non attivi si
 * ignorano: il browser non può aggiungere voci né prezzi.
 */
export function priceExtras(catalog: ServiceCatalog, keys: string[], wordCount: number): ExtrasSummary {
  const cartelle = estimateFromWords(wordCount).cartelle;
  const lines: ExtraLine[] = [];
  for (const key of [...new Set(keys)]) {
    const item = catalog.items.find((i) => i.key === key && i.active);
    if (!item) continue;
    const quantity = item.unit === "per_cartella" ? cartelle : 1;
    lines.push({ key: item.key, name: item.name, unit: item.unit, quantity, unitPriceCents: item.priceCents, amountCents: item.priceCents === null ? null : Math.round(item.priceCents * quantity) });
  }
  return { lines, pricedCents: lines.reduce((sum, l) => sum + (l.amountCents ?? 0), 0), onRequest: lines.filter((l) => l.amountCents === null).map((l) => l.name), catalogVersion: catalog.version };
}

export type VatPolicy = { vatMode: "included" | "excluded" | "exempt"; vatRateBps: number };
/** Imponibile, IVA e totale di un importo in centesimi, secondo la regola fiscale approvata. */
export function withVat(cents: number, policy: VatPolicy) {
  const gross = policy.vatMode === "excluded" ? Math.round((cents * (10000 + policy.vatRateBps)) / 10000) : cents;
  const net = policy.vatMode === "included" ? Math.round((gross * 10000) / (10000 + policy.vatRateBps)) : cents;
  return { netCents: net, taxCents: gross - net, grossCents: gross };
}
export function vatLabel(policy: VatPolicy) {
  return policy.vatMode === "exempt" ? "IVA non applicata" : `IVA ${(policy.vatRateBps / 100).toLocaleString("it-IT")}%`;
}

export type QuoteJourney = "direct" | "consultation";
/**
 * Percorso commerciale: sotto la soglia e per i progetti standard si procede
 * per iscritto, dopo la verifica di fattibilità; ghostwriting, biografie,
 * bozze e preventivi dalla soglia in su prevedono un colloquio.
 */
export function quoteJourney(input: { complex: boolean; netCents: number; thresholdCents: number }): QuoteJourney {
  return input.complex || input.netCents >= input.thresholdCents ? "consultation" : "direct";
}
/**
 * Priorità operativa sul totale IVA inclusa. Non autorizza un acquisto:
 * acquistabilità, contratto e pagamento restano controlli separati.
 * La soglia storica del catalogo può rendere il percorso più prudente.
 */
export type CommercialLane = "self_service" | "sales" | "strategic";
export function commercialLane(input: { grossCents: number; complex: boolean; requiresQuote?: boolean; netCents: number; thresholdCents: number }): CommercialLane {
  if (input.complex || input.grossCents > 300_000) return "strategic";
  if (input.requiresQuote || input.grossCents > 100_000 || input.netCents >= input.thresholdCents) return "sales";
  return "self_service";
}
export const COMMERCIAL_LANE_LABELS: Record<CommercialLane, string> = {
  self_service: "Percorso autonomo, assistenza disponibile",
  sales: "Consulenza commerciale",
  strategic: "Progetto strategico: valutazione con il responsabile",
};
export const JOURNEY_LABELS: Record<QuoteJourney, string> = { direct: "Verifica scritta, colloquio facoltativo", consultation: "Con un colloquio di approfondimento" };

/** Ciò che resta salvato con il preventivo: scelte del cliente, righe con i prezzi di quel momento, percorso. */
export type QuoteRequestDetails = QuoteDetails & {
  extrasSummary: ExtrasSummary;
  journey: QuoteJourney;
  commercialLane?: CommercialLane; // assente nelle stime storiche
  vat: VatPolicy;
  /** Percorso consigliato più servizi aggiuntivi con prezzo, in centesimi. */
  totals: { baseCents: number; extrasCents: number; netCents: number; taxCents: number; grossCents: number };
};

/** Il riepilogo che si salva con il preventivo e si mostra al cliente: stessa funzione nel browser e sul server. */
export function buildRequestDetails(input: { details: QuoteDetails; catalog: ServiceCatalog; wordCount: number; baseCents: number; complex: boolean; vat: VatPolicy }): QuoteRequestDetails {
  const extrasSummary = priceExtras(input.catalog, input.details.extras, input.wordCount);
  const money = withVat(input.baseCents + extrasSummary.pricedCents, input.vat);
  const lane = commercialLane({ complex: input.complex, requiresQuote: extrasSummary.onRequest.length > 0, ...money, thresholdCents: input.catalog.consultationThresholdCents });
  return {
    ...input.details,
    extras: extrasSummary.lines.map((l) => l.key),
    extrasSummary,
    journey: lane === "self_service" ? "direct" : "consultation",
    commercialLane: lane,
    vat: { vatMode: input.vat.vatMode, vatRateBps: input.vat.vatRateBps },
    totals: { baseCents: input.baseCents, extrasCents: extrasSummary.pricedCents, ...money },
  };
}
export const euroCents = (cents: number) => new Intl.NumberFormat("it-IT", { useGrouping: "always", style: "currency", currency: "EUR" }).format(cents / 100);
