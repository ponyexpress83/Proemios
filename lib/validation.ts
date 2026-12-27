import { CUSTOM_PROJECT_KINDS } from "@/lib/custom-projects";
import { z } from "zod";
import { quoteDetailsSchema } from "./service-catalog";

/**
 * Zod su ogni confine (brief §2): form, API route, webhook, risposte AI.
 * I messaggi d'errore sono in italiano e dicono cosa fare, non cosa è rotto.
 */

export const emailSchema = z
  .string()
  .min(1, "Serve un indirizzo email.")
  .email("Controlla l'indirizzo email: manca qualcosa.");

export const nomeSchema = z.string().min(2, "Scrivi il tuo nome.").max(200, "Nome troppo lungo.");

/**
 * Presa visione dell'informativa: non è un consenso e non blocca la richiesta.
 * Per rispondere a una richiesta il trattamento si basa sulle misure
 * precontrattuali (art. 6.1.b GDPR), non su un consenso generico. Il campo
 * resta accettato per compatibilità con i client già pubblicati.
 */
export const consensoSchema = z.boolean().optional();
/** Canale preferito per la risposta alla richiesta (non promozionale). */
export const canalePreferitoSchema = z.enum(["email", "telefono", "whatsapp"]).optional();

// ── Configuratore di preventivo ────────────────────────────────────────────

export const projectTypeSchema = z.enum([
  "romanzo",
  "saggio",
  "memoir",
  "libro-professionale",
  "solo-grafica",
]);

export const textStateSchema = z.enum([
  "finito-revisionato",
  "finito-da-revisionare",
  "bozza-incompleta",
  "solo-materiali",
]);

export const serviceKeySchema = z.enum([
  "editing",
  "proofreading",
  "layout",
  "epub",
  "cover",
  "kdp",
  "isbn",
  "amazonListing",
]);

export const materialAmountSchema = z.enum(["scarso", "parziale", "abbondante"]);

export const pricingInputSchema = z.object({
  projectType: projectTypeSchema,
  textState: textStateSchema,
  wordCount: z.coerce
    .number()
    .int()
    .min(1, "Indica quante parole ha il testo.")
    .max(2_000_000, "Oltre due milioni di parole conviene che ne parliamo a voce."),
  materialAmount: materialAmountSchema.optional(),
  requestedServices: z.array(serviceKeySchema).default([]),
  singleService: serviceKeySchema.optional(),
  writingOnly: z.boolean().optional(),
  urgency: z.enum(["standard", "prioritaria"]).default("standard"),
}).refine(
  input => !input.singleService || input.requestedServices.every(key => key === input.singleService),
  { path: ["requestedServices"], message: "Per il servizio singolo puoi selezionare una sola lavorazione." },
).refine(input => !input.writingOnly || (input.textState === "solo-materiali" && !input.singleService && input.requestedServices.length === 0), { path: ["writingOnly"], message: "La sola stesura parte dai materiali e non comprende altri servizi." });
export type PricingInputDto = z.infer<typeof pricingInputSchema>;

export const contattoPreventivoSchema = z.object({
  nome: nomeSchema,
  email: emailSchema,
  telefono: z.string().max(40).optional().or(z.literal("")),
  note: z.string().max(3000).optional().or(z.literal("")),
  consensoPrivacy: consensoSchema,
  /** Comunicazioni promozionali via email: facoltative, mai preselezionate. */
  consensoMarketing: z.boolean().default(false),
  /** Comunicazioni promozionali su WhatsApp: scelta separata, vale solo con un telefono. */
  marketingWhatsapp: z.boolean().default(false),
  /** Richiesta esplicita di essere ricontattati: il telefono da solo non la implica. */
  ricontatto: z.boolean().default(false),
  canalePreferito: canalePreferitoSchema,
});

/** Parametri di campagna della sessione: solo stringhe corte, sanificate ancora dal server. */
export const attributionSchema = z.object({
  utmSource: z.string().max(500).optional(), utmMedium: z.string().max(500).optional(), utmCampaign: z.string().max(500).optional(),
  utmContent: z.string().max(500).optional(), utmTerm: z.string().max(500).optional(), gclid: z.string().max(500).optional(), fbclid: z.string().max(500).optional(),
  landingPath: z.string().max(500).optional(), referrer: z.string().max(500).optional(), firstSeenAt: z.string().max(40).optional(), campaignId: z.string().max(40).optional(),
}).partial().optional();
export const preventivoSchema = z.object({
  input: pricingInputSchema,
  contatto: contattoPreventivoSchema,
  attribution: attributionSchema,
  // Optional advertising metadata is validated separately and must never block a quote.
  adsMeasurement: z.unknown().optional(),
  preferredTier: z.enum(["essenziale", "consigliato", "signature"]).optional(),
  // Servizi aggiuntivi, genere, lavorazione: non entrano nel motore dei prezzi.
  dettagli: quoteDetailsSchema.optional(),
  // Honeypot: se compilato è un bot.
  sito: z.string().max(0).optional(),
});

export const checkoutSchema = z.object({
  quoteId: z.string().uuid("Preventivo non valido."),
  pacchetto: z.enum(["essenziale", "consigliato", "signature"]),
});

/**
 * Variante usata solo in modalità demo, dove il preventivo non sta su un
 * database e il suo identificativo non è un UUID ma un riferimento di sessione
 * (`demo-prev-0001`). Il controllo sul pacchetto resta identico: è quello che
 * conta, perché è l'unico valore che il client può scegliere.
 */
export const checkoutDemoSchema = z.object({
  quoteId: z
    .string()
    .regex(/^demo-[a-z]+-\d+$/, "Preventivo non valido.")
    .max(64),
  pacchetto: z.enum(["essenziale", "consigliato", "signature"]),
});

// ── Analisi manoscritto ────────────────────────────────────────────────────

export const gateAnalisiSchema = z.object({
  nome: nomeSchema,
  email: emailSchema,
  /**
   * Non un consenso generico: la persona chiede espressamente che un estratto
   * del suo testo sia analizzato con un fornitore AI, dopo aver letto come
   * viene trattato (finalità G in docs/PRIVACY_DATA_MAP.md).
   */
  consensoPrivacy: z.literal(true, { message: "Conferma di aver letto come trattiamo l’estratto e di voler avviare l’analisi." }),
  consensoMarketing: z.boolean().default(false),
});

// ── Contatto ───────────────────────────────────────────────────────────────

export const contattoSchema = z.object({
  nome: nomeSchema,
  email: emailSchema,
  telefono: z.string().max(40).optional().or(z.literal("")),
  messaggio: z
    .string()
    .min(10, "Scrivi qualche riga in più: bastano due frasi sul progetto.")
    .max(4000),
  /**
   * «assistenza»: cliente con un progetto in corso, va all'area operativa.
   * «consulenza»: richiesta di un incontro (tipo in `consulenza`), va al commerciale.
   * «report-analisi»: chi ha usato l'analisi gratuita chiede il report via email.
   * «promozione»: proposta di promozione per un libro (anche già pubblicato), va al commerciale.
   */
  motivo: z.enum(["assistenza", "consulenza", "report-analisi", "promozione", "progetto"]).optional(),
  /** Con motivo «progetto»: progetto su misura senza prezzo automatico, va al commerciale. */
  progetto: z.enum(CUSTOM_PROJECT_KINDS).optional(),
  /** Volume di lavoro indicato dal cliente (0 piccolo, 1 medio, 2 ampio). */
  volume: z.number().int().min(0).max(2).optional(),
  /** Con motivo «promozione»: a che punto è il libro. */
  statoLibro: z.enum(["pubblicato", "in-uscita", "da-pubblicare"]).optional(),
  consulenza: z.enum(["conoscitivo", "editoriale", "manoscritto"]).optional(),
  /** Solo numeri calcolati nel browser: il testo dell'estratto non viene mai inviato. */
  statistiche: z
    .object({
      parole: z.number().int().min(0).max(10_000_000),
      frasi: z.number().int().min(0).max(10_000_000),
      parolePerFrase: z.number().min(0).max(10_000),
      gulpease: z.number().min(0).max(100),
      varietaLessicale: z.number().min(0).max(100),
      avverbiMentePerMille: z.number().min(0).max(1000),
      quotaDialogo: z.number().min(0).max(100),
      quotaFrasiLunghe: z.number().min(0).max(100),
    })
    .strict()
    .optional(),
  consensoPrivacy: consensoSchema,
  consensoMarketing: z.boolean().default(false),
  marketingWhatsapp: z.boolean().default(false),
  canalePreferito: canalePreferitoSchema,
  attribution: attributionSchema,
  sito: z.string().max(0).optional(),
});

// ── Agenzie (white label) ──────────────────────────────────────────────────

export const agenziaSchema = z.object({
  nomeAgenzia: z.string().min(2, "Indica il nome dell'agenzia.").max(200),
  referente: nomeSchema,
  email: emailSchema,
  telefono: z.string().max(40).optional().or(z.literal("")),
  sito: z.string().max(320).optional().or(z.literal("")),
  serviziEsternalizzati: z.string().max(1000).optional().or(z.literal("")),
  volumeStimato: z.string().max(120).optional().or(z.literal("")),
  consensoPrivacy: consensoSchema,
  // Honeypot (nome diverso dal campo "sito" reale di questo form).
  website: z.string().max(0).optional(),
});

// ── Lista d'attesa Strumenti AI ────────────────────────────────────────────

export const waitlistSchema = z.object({
  email: emailSchema,
  piano: z.enum(["free", "pro", "premium"]),
  periodo: z.enum(["monthly", "annual"]).default("monthly"),
  consensoPrivacy: consensoSchema,
  sito: z.string().max(0).optional(),
});

/** Primo messaggio d'errore leggibile da un esito Zod fallito. */
export function primoErrore(err: z.ZodError): string {
  return err.issues[0]?.message ?? "Dati non validi.";
}
