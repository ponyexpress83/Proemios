/**
 * Ernesto, parte deterministica: legge la trattativa con i permessi del venditore
 * e segnala priorità, promesse scadute, trattative ferme, tempi chiesti dal cliente,
 * budget sotto la proposta, progetti fuori standard e attribuzione. Funziona anche
 * con l'AI spenta: sono regole, non stime del modello.
 */
import { and, desc, eq, isNull, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { crmAttributions, crmContacts, crmDeals } from "@/db/crm-schema";
import { leadActivities } from "@/db/platform-schema";
import type { QuotePackage } from "@/lib/pricing";
import type { Actor } from "../access";
import { dealAccess } from "../crm-deals";
import { dealFacts, dealStage, pipelineFor, readSetting, DEFAULT_PIPELINE } from "../crm-relations";
import { defaultSellerRules, sellerRulesSchema } from "../crm-config";
import { PIPELINE_LABELS, type PipelineState } from "../pipeline";
import { CONSENT_LABELS, consentStates, promotionalAllowed, requestContactAllowed, type ContactChannel } from "../consent";

const DAY = 86400_000;
export type Signal = { key: string; level: "alta" | "media" | "bassa"; text: string; suggestion: string; date?: string };
export type AttributionClass = "seller_originated" | "assisted" | "self_service" | "uncertain" | "none";

const MONTHS = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const it = (d: Date) => d.toLocaleDateString("it-IT", { day: "numeric", month: "long", timeZone: "Europe/Rome" });

/** Primo giorno lavorativo del mese chiesto dal cliente, alle 10 (ora di Roma ≈ 9 UTC). */
export function firstWorkingDay(month: number, now: Date) {
  const year = month <= now.getUTCMonth() ? now.getUTCFullYear() + 1 : now.getUTCFullYear();
  const d = new Date(Date.UTC(year, month, month === 0 ? 7 : 1, 9));
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d.setUTCDate(d.getUTCDate() + 1);
  return d;
}
/** Mese in cui il cliente ha chiesto di risentirsi («ne riparliamo a gennaio», «dopo le feste»). */
export function askedLater(text: string, now: Date): Date | null {
  const t = text.toLowerCase();
  const m = MONTHS.findIndex((name) => new RegExp(`\\b(a|ad|da|in|per|entro|inizio|fine|dopo)\\s+(di\\s+)?${name}\\b`).test(t));
  if (m >= 0) return firstWorkingDay(m, now);
  if (/dopo le feste|anno nuovo|dopo natale/.test(t)) return firstWorkingDay(0, now);
  return null;
}
/** Budget dichiarato dal cliente in euro, se c'è. */
export function statedBudget(text: string): number | null {
  const t = text.toLowerCase().replace(/\u00a0/g, " ");
  if (!/budget|spendere|massimo|non più di|al massimo|posso permettermi/.test(t)) return null;
  const m = t.match(/(?:€\s*)?(\d{1,3}(?:[.\s]\d{3})+|\d{2,6})(?:[,.]\d{1,2})?\s*(?:€|euro)?/);
  return m ? Number(m[1]!.replace(/[.\s]/g, "")) : null;
}

type Row = { kind: string; direction: string | null; body: string | null; at: Date };
/** Fatti della trattativa letti con i permessi di chi chiede (nessun recapito, nessun manoscritto). */
export async function dealContext(actor: Actor, dealId: string) {
  const deal = await dealAccess(actor, dealId, "crm.read");
  const db = getDb();
  const [contact] = await db.select({ name: crmContacts.name, email: crmContacts.email, companyId: crmContacts.companyId }).from(crmContacts).where(eq(crmContacts.id, deal.contactId));
  const facts = await dealFacts(db, [deal.id]);
  const pipeline = await pipelineFor(deal.pipelineKey, db);
  const state = dealStage(deal, pipeline, facts);
  const found = facts.quotes.find((q) => q.quote.id === state.quoteId) ?? null;
  const activities: Row[] = await db.select({ kind: leadActivities.kind, direction: leadActivities.direction, body: leadActivities.body, at: leadActivities.createdAt }).from(leadActivities).where(or(eq(leadActivities.dealId, deal.id), and(isNull(leadActivities.dealId), deal.originLeadId ? eq(leadActivities.leadId, deal.originLeadId) : sql`false`))).orderBy(desc(leadActivities.createdAt)).limit(15);
  const [attribution] = found ? await db.select().from(crmAttributions).where(and(eq(crmAttributions.quoteId, found.quote.id), eq(crmAttributions.current, true))) : [];
  const consent = contact?.email ? (await consentStates([contact.email], db)).get(contact.email.toLowerCase()) : undefined;
  const rules = await readSetting("seller-rules", sellerRulesSchema, defaultSellerRules, db);
  return { deal, contact, state, quote: found?.quote ?? null, record: found?.record ?? null, activities, attribution: attribution ?? null, consent, rules, pipelineDefault: pipeline.key === DEFAULT_PIPELINE.key };
}
export type DealContext = Awaited<ReturnType<typeof dealContext>>;

export function attributionClass(ctx: DealContext, sellerId: string): AttributionClass {
  const a = ctx.attribution;
  if (!a) return "none";
  if (a.status === "conflict") return "uncertain";
  if (!a.creditedSellerId) return "self_service";
  if (a.creditedSellerId === sellerId && a.sourcerId === sellerId) return "seller_originated";
  return a.creditedSellerId === sellerId ? "assisted" : "uncertain";
}

/** Segnali con il motivo e un suggerimento. Nessuna data, prezzo o sconto inventato. */
export function analyze(ctx: DealContext, sellerId: string, now = new Date()): { signals: Signal[]; score: number; nextAction: { text: string; at: string } | null } {
  const { deal, state, quote, record, activities, rules } = ctx;
  const signals: Signal[] = [];
  const open = state.status === "open";
  if (open && deal.nextActionAt && deal.nextActionAt < now) {
    const days = Math.floor((now.getTime() - deal.nextActionAt.getTime()) / DAY);
    signals.push({ key: "promise_overdue", level: "alta", text: `Impegno scaduto${days ? ` da ${days} giorni` : " oggi"}: «${deal.nextAction ?? "prossima azione"}» era previsto per il ${it(deal.nextActionAt)}.`, suggestion: "Mantieni l'impegno oggi; se non è possibile, scrivi al cliente una nuova data concreta e aggiorna la prossima azione." });
  }
  if (open && (!deal.nextAction || !deal.nextActionAt)) signals.push({ key: "no_next_action", level: "media", text: "Trattativa aperta senza prossima azione.", suggestion: "Fissa una prossima azione con data: ogni trattativa aperta ne ha una." });
  const lastAt = (deal.lastActivityAt ?? deal.updatedAt).getTime();
  if (open && state.stage === "quote_sent" && lastAt < now.getTime() - rules.unansweredDays * DAY) signals.push({ key: "stalled", level: "media", text: `Proposta inviata e nessuna attività da almeno ${rules.unansweredDays} giorni.`, suggestion: "Un ricontatto breve, con una domanda precisa (dubbi sul pacchetto? tempi?), senza nuove condizioni." });
  const expires = record?.expiresAt ?? null;
  if (open && expires && expires > now && expires.getTime() < now.getTime() + rules.expiringDays * DAY) signals.push({ key: "expiring", level: "media", text: `La proposta scade il ${it(expires)}.`, suggestion: "Ricorda la scadenza al cliente; una proroga è una nuova versione della proposta." });
  const inbound = activities.filter((a) => a.direction === "inbound" && a.body);
  const lastInbound = inbound[0];
  const later = lastInbound?.body ? askedLater(lastInbound.body, now) : null;
  if (open && later && later > now) signals.push({ key: "asked_later", level: "bassa", text: `Il cliente ha chiesto di risentirsi più avanti (${it(later)}).`, suggestion: "Non insistere prima: programma il ricontatto per quella data e conferma al cliente che lo richiamerai.", date: later.toISOString() });
  const budget = inbound.map((a) => statedBudget(a.body!)).find((b) => b != null) ?? null;
  const price = quote?.prezzoTotale != null ? Number(quote.prezzoTotale) : null;
  if (open && budget != null && price != null && budget < price) {
    const packages = (quote?.pacchettiGenerati as QuotePackage[] | null) ?? [];
    const lighter = packages.filter((p) => p.total <= budget).sort((a, b) => b.total - a.total)[0];
    signals.push({ key: "budget_below", level: "alta", text: `Budget indicato dal cliente (€ ${budget.toLocaleString("it-IT")}) sotto la proposta (€ ${price.toLocaleString("it-IT")}, imponibile).`, suggestion: lighter ? `Proponi il pacchetto «${lighter.name}» (€ ${lighter.total.toLocaleString("it-IT")} dal listino) spiegando cosa cambia. Nessuno sconto fuori regola.` : "Nessun pacchetto di listino rientra: valuta con il cliente un perimetro ridotto (nuovo preventivo dal calcolatore) oppure chiedi un'eccezione a Valerio. Non promettere sconti." });
  }
  if (open && record?.commercialState === "estimate") signals.push({ key: "estimate_only", level: "media", text: "La proposta è una stima: progetto con elementi fuori standard o da verificare.", suggestion: "Raccogli le informazioni mancanti e chiedi la verifica del team prima di dare un prezzo definitivo." });
  if (open && record?.commercialState === "offer") signals.push({ key: "standard_price", level: "bassa", text: "Prezzo di listino, uguale per ogni cliente con gli stessi dati.", suggestion: "Non serve trattare sul prezzo: chiarisci cosa è incluso e i tempi, poi invia la proposta." });
  const cls = attributionClass(ctx, sellerId);
  if (cls === "self_service") signals.push({ key: "self_service", level: "bassa", text: "Acquisto autonomo: nessuna attribuzione automatica a un venditore.", suggestion: "Se hai contribuito alla vendita, chiedi una correzione motivata all'amministrazione: non cambia da sola." });
  if (cls === "uncertain") signals.push({ key: "attribution_uncertain", level: "media", text: "Attribuzione incerta o in conflitto.", suggestion: "La decide l'amministrazione con una nuova versione motivata." });
  const st = ctx.consent;
  if (st && (st.label === "revocato" || st.label === "non_contattare")) signals.push({ key: "consent", level: "alta", text: `Consenso: ${CONSENT_LABELS[st.label]}.`, suggestion: "Nessun messaggio promozionale; rispondi solo a richieste del cliente sui canali consentiti." });
  const weight = { alta: 30, media: 12, bassa: 3 } as const;
  const score = signals.reduce((t, s) => t + weight[s.level], 0) + (price ? Math.min(20, Math.round(price / 500)) : 0) + (["urgent", "high"].includes(deal.priority) ? 15 : 0);
  const nextAction = signals.find((s) => s.key === "asked_later")
    ? { text: "Ricontattare il cliente come concordato", at: signals.find((s) => s.key === "asked_later")!.date! }
    : signals.some((s) => ["promise_overdue", "no_next_action", "stalled"].includes(s.key))
      ? { text: state.stage === "quote_sent" ? "Ricontattare il cliente sulla proposta inviata" : "Contattare il cliente per il prossimo passo", at: new Date(now.getTime() + 2 * 3600_000).toISOString() }
      : null;
  return { signals, score, nextAction };
}

/** Canali consentiti per una bozza: risposta a una richiesta o messaggio promozionale. */
export function allowedChannels(ctx: DealContext, promotional: boolean): ContactChannel[] {
  const st = ctx.consent;
  const all: ContactChannel[] = ["email", "phone", "whatsapp", "sms"];
  if (!st) return promotional ? [] : ["email"];
  return all.filter((c) => (promotional ? promotionalAllowed(st, c) : requestContactAllowed(st, c)));
}

/** Panoramica di oggi: trattative aperte del venditore ordinate per priorità, con i motivi. */
export async function todayOverview(actor: Actor, now = new Date()) {
  const ids = await getDb().select({ id: crmDeals.id }).from(crmDeals).where(and(eq(crmDeals.ownerId, actor.id), isNull(crmDeals.closedAt), eq(crmDeals.pipelineKey, DEFAULT_PIPELINE.key))).limit(200);
  const out = [];
  for (const { id } of ids) {
    const ctx = await dealContext(actor, id);
    if (ctx.state.status !== "open") continue;
    const a = analyze(ctx, actor.id, now);
    out.push({ id, title: ctx.deal.title, contact: (ctx.contact?.name ?? "").split(" ")[0] || null, stage: PIPELINE_LABELS[ctx.state.stage as PipelineState] ?? ctx.state.stage, score: a.score, signals: a.signals.filter((s) => s.level !== "bassa").slice(0, 3) });
  }
  return out.sort((x, y) => y.score - x.score);
}
