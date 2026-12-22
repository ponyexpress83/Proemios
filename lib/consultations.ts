/**
 * Consulenze: tre tipi di incontro, amministrabili dalla regola versionata
 * «consultation-catalog» (Impostazioni CRM). Senza dipendenze dal database:
 * la usano sia la homepage sia il server.
 *
 * Nessun prezzo predefinito: un costo compare sul sito solo se qualcuno lo
 * inserisce e approva la regola con «published» vero. Finché manca, la
 * consulenza è «su richiesta» e la gestisce il commerciale come contatto.
 */
import { z } from "zod";

export const CONSULTATION_KINDS = ["conoscitivo", "editoriale", "manoscritto"] as const;
export type ConsultationKind = (typeof CONSULTATION_KINDS)[number];

const itemSchema = z
  .object({
    key: z.enum(CONSULTATION_KINDS),
    title: z.string().min(3).max(80),
    description: z.string().min(10).max(400),
    who: z.string().min(3).max(120),
    /** Testo libero, es. «30 minuti». Vuoto: non si mostra. */
    duration: z.string().max(40).optional(),
    /** Centesimi IVA esclusa; null = non pubblicato, «su richiesta». */
    priceCents: z.number().int().min(0).max(1_000_000).nullable(),
    free: z.boolean().default(false),
    active: z.boolean().default(true),
  })
  .strict();

export const consultationCatalogSchema = z
  .object({
    version: z.string().min(1).max(60),
    /** Falso: anche le voci con prezzo non mostrano importi sul sito. */
    published: z.boolean().default(false),
    items: z.array(itemSchema).min(1).max(3),
    approvedAt: z.string().optional(),
    approvedBy: z.string().optional(),
  })
  .strict();
export type ConsultationCatalog = z.infer<typeof consultationCatalogSchema>;
export type Consultation = ConsultationCatalog["items"][number];

export const defaultConsultationCatalog: ConsultationCatalog = {
  version: "consulenze-proposta-v1",
  published: false,
  items: [
    {
      key: "conoscitivo",
      title: "Colloquio conoscitivo",
      description: "Ci racconti il progetto, capiamo insieme il percorso adatto e i passi successivi. Non è una valutazione del testo.",
      who: "Con il nostro consulente commerciale",
      priceCents: null,
      free: true,
      active: true,
    },
    {
      key: "editoriale",
      title: "Consulenza editoriale",
      description: "Un editor risponde alle tue domande su struttura, genere, pubblicazione o scelte da fare prima di iniziare.",
      who: "Con un editor professionista",
      priceCents: null,
      free: false,
      active: true,
    },
    {
      key: "manoscritto",
      title: "Sessione sul manoscritto",
      description: "L'editor legge una parte del testo prima dell'incontro e ne discute con te: punti di forza, criticità, prossimi passi.",
      who: "Con un editor, su un estratto concordato",
      priceCents: null,
      free: false,
      active: true,
    },
  ],
};

/** Cosa mostrare sul costo: «Gratuito», l'importo pubblicato o «Costo e durata nella proposta». */
export function consultationPriceLabel(item: Consultation, catalog: Pick<ConsultationCatalog, "published">): string {
  if (item.free) return "Gratuito";
  if (catalog.published && item.priceCents !== null)
    return `${new Intl.NumberFormat("it-IT", { useGrouping: "always", style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(item.priceCents / 100)} + IVA`;
  return "Costo e durata indicati prima di confermare";
}

export const CONSULTATION_LABELS: Record<ConsultationKind, string> = Object.fromEntries(
  defaultConsultationCatalog.items.map((i) => [i.key, i.title]),
) as Record<ConsultationKind, string>;
