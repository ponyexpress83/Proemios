import { z } from "zod";

/** Regola di conservazione dei dati dei contatti (proposta da validare: docs/DATA_RETENTION_POLICY.md). */
export const retentionRulesSchema = z.object({
  version: z.string().min(1).max(60),
  enabled: z.boolean(),
  /** Richieste e preventivi non convertiti: mesi dall'ultima attività. */
  unconvertedLeadMonths: z.number().int().min(1).max(60),
  /** Email transazionali già inviate: giorni prima di cancellarne il contenuto. */
  sentMailDays: z.number().int().min(7).max(3650),
  /** Contatti con consenso promozionale: mesi senza interazione prima della revisione. */
  marketingReviewMonths: z.number().int().min(1).max(60),
  /** Chiave di sessione anonima degli eventi del preventivatore: giorni prima di toglierla (restano i conteggi). */
  anonymousSessionDays: z.number().int().min(1).max(365).default(30),
  approvedAt: z.string().optional(),
  approvedBy: z.string().optional(),
}).strict();
export type RetentionRules = z.infer<typeof retentionRulesSchema>;
export const defaultRetentionRules: RetentionRules = { version: "conservazione-proposta-v1", enabled: false, unconvertedLeadMonths: 6, sentMailDays: 180, marketingReviewMonths: 12, anonymousSessionDays: 30 };
