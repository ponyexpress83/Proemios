/**
 * Punteggio dei contatti: trasparente, configurabile e con i motivi.
 *
 * Funzione pura. I pesi e le soglie arrivano dalla regola versionata
 * «lead-score-rules»; i valori predefiniti sono una proposta da approvare.
 * Il punteggio ordina il lavoro commerciale: non esclude nessuno e non usa
 * dati personali irrilevanti (niente età, genere, luogo, nome).
 */
import { z } from "zod";

const weight = z.number().int().min(0).max(100);
export const leadScoreRulesSchema = z.object({
  version: z.string().min(1).max(60),
  weights: z.object({
    base: weight,
    phone: weight,
    callbackRequested: weight,
    projectComplete: weight,
    longText: weight,
    multipleServices: weight,
    urgent: weight,
    detailedNote: weight,
    quoteGenerated: weight,
    budgetCompatible: weight,
    quoteAccepted: weight,
    checkoutStarted: weight,
  }).strict(),
  /** Da quante parole un testo conta come progetto consistente. */
  longTextWords: z.number().int().min(1000).max(500_000),
  /** Da quanti servizi richiesti scatta il peso «più servizi». */
  multiServiceCount: z.number().int().min(2).max(12),
  /** Da quante battute una nota conta come descrizione dettagliata. */
  detailedNoteChars: z.number().int().min(20).max(3000),
  thresholds: z.object({ high: z.number().int().min(1).max(100), medium: z.number().int().min(0).max(99) }).strict().refine((t) => t.medium < t.high, { message: "La soglia media deve essere più bassa di quella alta." }),
  approvedAt: z.string().optional(),
  approvedBy: z.string().optional(),
}).strict();
export type LeadScoreRules = z.infer<typeof leadScoreRulesSchema>;

export const defaultLeadScoreRules: LeadScoreRules = {
  version: "punteggio-proposta-v1",
  weights: { base: 10, phone: 10, callbackRequested: 15, projectComplete: 10, longText: 10, multipleServices: 10, urgent: 10, detailedNote: 5, quoteGenerated: 10, budgetCompatible: 15, quoteAccepted: 20, checkoutStarted: 20 },
  longTextWords: 20_000,
  multiServiceCount: 3,
  detailedNoteChars: 120,
  thresholds: { high: 80, medium: 50 },
};

export const LEAD_SCORE_LABELS: Record<keyof LeadScoreRules["weights"], string> = {
  base: "Richiesta ricevuta",
  phone: "Ha lasciato un telefono",
  callbackRequested: "Chiede di essere ricontattato",
  projectComplete: "Progetto descritto in modo completo",
  longText: "Testo consistente",
  multipleServices: "Più servizi richiesti",
  urgent: "Tempi prioritari",
  detailedNote: "Ha descritto il progetto in una nota",
  quoteGenerated: "Preventivo generato e salvato",
  budgetCompatible: "Budget dichiarato compatibile con il preventivo",
  quoteAccepted: "Ha accettato il preventivo",
  checkoutStarted: "Ha avviato il pagamento",
};

export type LeadSignals = {
  hasPhone?: boolean;
  callbackRequested?: boolean;
  /** Tipo di progetto, stato del testo e lunghezza indicati. */
  projectComplete?: boolean;
  wordCount?: number;
  services?: number;
  urgent?: boolean;
  noteLength?: number;
  quoteGenerated?: boolean;
  quoteTotalCents?: number;
  declaredBudgetCents?: number;
  quoteAccepted?: boolean;
  checkoutStarted?: boolean;
};
export type LeadScoreBand = "high" | "medium" | "low";
export const LEAD_BAND_LABELS: Record<LeadScoreBand, string> = { high: "Priorità alta", medium: "Priorità media", low: "Da qualificare" };
export type LeadScore = { score: number; band: LeadScoreBand; reasons: Array<{ key: string; label: string; points: number }>; ruleVersion: string };

export function scoreLead(signals: LeadSignals, rules: LeadScoreRules = defaultLeadScoreRules): LeadScore {
  const w = rules.weights;
  const reasons: LeadScore["reasons"] = [];
  const add = (key: keyof LeadScoreRules["weights"], applies: boolean | undefined) => { if (applies && w[key] > 0) reasons.push({ key, label: LEAD_SCORE_LABELS[key], points: w[key] }); };
  add("base", true);
  add("phone", signals.hasPhone);
  add("callbackRequested", signals.callbackRequested);
  add("projectComplete", signals.projectComplete);
  add("longText", (signals.wordCount ?? 0) >= rules.longTextWords);
  add("multipleServices", (signals.services ?? 0) >= rules.multiServiceCount);
  add("urgent", signals.urgent);
  add("detailedNote", (signals.noteLength ?? 0) >= rules.detailedNoteChars);
  add("quoteGenerated", signals.quoteGenerated);
  const budget = signals.declaredBudgetCents, total = signals.quoteTotalCents;
  if (budget !== undefined && total !== undefined && total > 0) {
    if (budget >= total) add("budgetCompatible", true);
    // Un budget più basso non toglie punti e non esclude: indica solo come proseguire.
    else reasons.push({ key: "budgetBelowQuote", label: "Budget dichiarato sotto il preventivo: proporre una configurazione più contenuta", points: 0 });
  }
  add("quoteAccepted", signals.quoteAccepted);
  add("checkoutStarted", signals.checkoutStarted);
  const score = Math.min(100, reasons.reduce((sum, r) => sum + r.points, 0));
  const band: LeadScoreBand = score >= rules.thresholds.high ? "high" : score >= rules.thresholds.medium ? "medium" : "low";
  return { score, band, reasons, ruleVersion: rules.version };
}
