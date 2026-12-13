/**
 * Punteggio dei contatti sul database: legge la regola approvata, salva il
 * punteggio insieme ai motivi e lo aggiorna quando arrivano fatti nuovi
 * (preventivo accettato, pagamento avviato). Il motore è in lib/crm-core.
 */
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { leads, quotes } from "@/db/schema";
import { defaultLeadScoreRules, leadScoreRulesSchema, scoreLead, type LeadScoreRules, type LeadSignals } from "@/lib/crm-core/lead-score";
import { readSetting } from "./crm-relations";

type Db = Pick<ReturnType<typeof getDb>, "select" | "update">;

export async function leadScoreRules(db: Db = getDb()): Promise<LeadScoreRules> {
  return readSetting("lead-score-rules", leadScoreRulesSchema, defaultLeadScoreRules, db as never);
}
/** Valori da salvare sulla richiesta: punteggio e dettaglio leggibile. */
export function scoreColumns(signals: LeadSignals, rules: LeadScoreRules, at = new Date()) {
  const result = scoreLead(signals, rules);
  return { leadScore: result.score, leadScoreDetail: { ruleVersion: result.ruleVersion, band: result.band, reasons: result.reasons, signals: signals as Record<string, unknown>, at: at.toISOString() } };
}
/** Aggiunge segnali a quelli già noti e ricalcola. Senza richiesta non fa nulla. */
export async function rescoreLead(db: Db, leadId: string, patch: LeadSignals) {
  const [lead] = await db.select({ id: leads.id, detail: leads.leadScoreDetail, telefono: leads.telefono, note: leads.note, priority: leads.priority }).from(leads).where(eq(leads.id, leadId));
  if (!lead) return null;
  const known = (lead.detail?.signals ?? { hasPhone: Boolean(lead.telefono), noteLength: lead.note?.length ?? 0, urgent: lead.priority === "high" || lead.priority === "urgent" }) as LeadSignals;
  const columns = scoreColumns({ ...known, ...patch }, await leadScoreRules(db));
  await db.update(leads).set({ ...columns, updatedAt: new Date() }).where(eq(leads.id, leadId));
  return columns;
}
export async function rescoreForQuote(db: Db, quoteId: string, patch: LeadSignals) {
  const [quote] = await db.select({ leadId: quotes.leadId }).from(quotes).where(eq(quotes.id, quoteId));
  return quote ? rescoreLead(db, quote.leadId, patch) : null;
}
