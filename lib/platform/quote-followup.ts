/**
 * Follow-up della richiesta aperta, non una campagna promozionale.
 * Un solo promemoria operativo; il secondo passo è un compito umano,
 * non un altro messaggio. Nessun invio WhatsApp/SMS automatico.
 */
import { and, eq, gte, inArray, isNull, lte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { leads, quotes } from "@/db/schema";
import { crmDeals } from "@/db/crm-schema";
import { contracts, emailOutbox, leadActivities, leadOwnership, paymentOrders, quoteRecords, tasks } from "@/db/platform-schema";
import { assignmentRules } from "./crm-routing";
import { addBusinessMinutes, type BusinessHours } from "@/lib/crm-core/hours";
import { consentState, preferencesFooter, requestContactAllowed } from "./consent";
import { impaginaEmail, esc } from "@/lib/email";
import { appOrigin } from "./config";
import { protectMailHtml } from "./mail";
import { notify } from "./crm-notify";

export function quoteFollowupEnabled() {
  const cutoff = process.env.QUOTE_FOLLOWUP_V2_FROM;
  return process.env.QUOTE_FOLLOWUP_V2_ENABLED === "1" &&
    (process.env.VERCEL_ENV !== "production" || Boolean(cutoff && Number.isFinite(Date.parse(cutoff))));
}
function followupFrom() {
  const parsed = Date.parse(process.env.QUOTE_FOLLOWUP_V2_FROM ?? "");
  return Number.isFinite(parsed) ? new Date(parsed) : new Date(0);
}
/** Ultimo controllo prima dell'invio dal provider: la revoca/risposta arrivata
 * dopo l'accodamento vince. Non riapre pratiche chiuse. */
export async function maySendQuoteFollowup(quoteId: string, email: string) {
  if (!quoteFollowupEnabled()) return false;
  const [row] = await getDb().select({ quote: quotes, record: quoteRecords, lead: leads }).from(quotes)
    .innerJoin(quoteRecords, eq(quoteRecords.quoteId, quotes.id)).innerJoin(leads, eq(leads.id, quotes.leadId))
    .where(eq(quotes.id, quoteId));
  if (!row || row.lead.email.toLowerCase() !== email.toLowerCase() || row.quote.createdAt < followupFrom() ||
      row.record.remindersPausedAt || row.record.acceptedAt || !["estimate", "offer"].includes(row.record.commercialState) ||
      ["won", "lost", "unreachable", "negotiation"].includes(row.lead.stage) || (row.record.expiresAt && row.record.expiresAt <= new Date())) return false;
  if (row.record.dealId) {
    const [deal] = await getDb().select().from(crmDeals).where(eq(crmDeals.id, row.record.dealId));
    if (deal?.closedAt) return false;
  }
  const newer = await getDb().select({ id: quotes.id }).from(quotes).innerJoin(leads, eq(leads.id, quotes.leadId))
    .where(and(eq(leads.email, row.lead.email), sql`${quotes.createdAt} > ${row.quote.createdAt}`)).limit(1);
  if (newer.length) return false;
  const order = await getDb().select({ id: paymentOrders.id }).from(paymentOrders).where(eq(paymentOrders.quoteId, quoteId)).limit(1);
  if (order.length) return false;
  const activity = await getDb().select().from(leadActivities).where(and(eq(leadActivities.leadId, row.lead.id), gte(leadActivities.createdAt, row.quote.createdAt)));
  if (activity.some(a => a.kind !== "consent" && a.kind !== "assignment" && a.kind !== "automation" && (a.direction === "inbound" || Boolean(a.actorId)))) return false;
  return row.lead.consensoPrivacy && requestContactAllowed(await consentState(email), "email");
}
export function followupDue(from: Date, businessDays: number, hours: BusinessHours) {
  const mins = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
  // Giorni equivalenti nell'orario di servizio, festivi e weekend esclusi.
  return addBusinessMinutes(from, Math.max(0, mins(hours.end) - mins(hours.start)) * businessDays, hours);
}
export async function runQuoteFollowup(now = new Date()) {
  const result = { sent: 0, tasks: 0 };
  if (!quoteFollowupEnabled()) return result;
  const { hours } = await assignmentRules();
  if (!hours.days.length || hours.start >= hours.end) return result;
  const candidates = await getDb().select({ id: quotes.id, email: leads.email }).from(quotes)
    .innerJoin(quoteRecords, eq(quoteRecords.quoteId, quotes.id))
    .innerJoin(leads, eq(leads.id, quotes.leadId))
    .where(and(isNull(quoteRecords.acceptedAt), isNull(quoteRecords.remindersPausedAt), inArray(quoteRecords.commercialState, ["estimate", "offer"]), lte(quotes.createdAt, now), gte(quotes.createdAt, followupFrom())))
    .orderBy(sql`${quotes.createdAt} desc`).limit(200);
  for (const candidate of candidates) {
    await getDb().transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`quote-followup:${candidate.email.toLowerCase()}`}))`);
      const [row] = await tx.select({ quote: quotes, record: quoteRecords, lead: leads, ownership: leadOwnership })
        .from(quotes).innerJoin(quoteRecords, eq(quoteRecords.quoteId, quotes.id)).innerJoin(leads, eq(leads.id, quotes.leadId)).leftJoin(leadOwnership, eq(leadOwnership.leadId, leads.id)).where(eq(quotes.id, candidate.id));
      if (!row || row.record.acceptedAt || row.record.remindersPausedAt || !["estimate", "offer"].includes(row.record.commercialState) ||
          ["won", "lost", "unreachable", "negotiation"].includes(row.lead.stage) ||
          (row.record.expiresAt && row.record.expiresAt <= now)) return;
      if (row.record.dealId) {
        const [deal] = await tx.select().from(crmDeals).where(eq(crmDeals.id, row.record.dealId));
        if (deal?.closedAt) return;
      }
      // Stop anche su altra pratica più recente dello stesso contatto.
      const newer = await tx.select({ id: quotes.id }).from(quotes).innerJoin(leads, eq(leads.id, quotes.leadId))
        .where(and(eq(leads.email, row.lead.email), sql`${quotes.createdAt} > ${row.quote.createdAt}`)).limit(1);
      if (newer.length) return;
      const orders = await tx.select({ id: paymentOrders.id }).from(paymentOrders).where(eq(paymentOrders.quoteId, row.quote.id)).limit(1);
      const contract = await tx.select({ id: contracts.id }).from(contracts).where(eq(contracts.quoteId, row.quote.id)).limit(1);
      if (orders.length || contract.length) return; // il checkout ha una sequenza diversa
      const activity = await tx.select().from(leadActivities).where(and(eq(leadActivities.leadId, row.lead.id), gte(leadActivities.createdAt, row.quote.createdAt)));
      if (activity.some(a => a.kind !== "consent" && a.kind !== "assignment" && a.kind !== "automation" && (a.direction === "inbound" || Boolean(a.actorId)))) return;
      const consent = await consentState(row.lead.email, tx);
      if (consent.doNotContact || !row.lead.consensoPrivacy) return;
      const emailKey = `quote-followup-v2:${row.quote.id}:email`, taskKey = `quote-followup-v2:${row.quote.id}:task`;
      const [prior] = await tx.select().from(leadActivities).where(eq(leadActivities.eventKey, emailKey));
      if (!prior) {
        if (now < followupDue(row.quote.createdAt, 2, hours) || !requestContactAllowed(consent, "email")) return;
        // I preventivi già entrati nella sequenza precedente non ricevono un'altra email.
        const old = await tx.select({ id: emailOutbox.id }).from(emailOutbox).where(sql`${emailOutbox.eventKey} like ${`reminder:unconfirmed:${row.quote.id}:%`}`).limit(1);
        if (old.length) return;
        // Frequenza conservativa per destinatario, anche con più richieste.
        const recent = await tx.select({ id: emailOutbox.id }).from(emailOutbox).where(and(eq(emailOutbox.recipient, row.lead.email), gte(emailOutbox.createdAt, new Date(now.getTime() - 7 * 86400_000)), sql`${emailOutbox.eventKey} like 'quote-followup-v2:%'`)).limit(1);
        if (recent.length) return;
        const href = row.ownership?.authorId ? `/area-autore/conferma/${row.quote.id}` : "/contatti";
        const inserted = await tx.insert(emailOutbox).values({
          eventKey: emailKey, recipient: row.lead.email, subject: "Ti serve un chiarimento sul preventivo? · Proemios",
          html: await protectMailHtml(impaginaEmail("Il tuo preventivo", `<p>Ciao ${esc(row.lead.nome)}, se hai bisogno di un chiarimento sulla richiesta che ci hai inviato, rispondi a questa email. Nessun impegno.</p><p><a href="${esc(appOrigin())}${esc(href)}">Parla con il team o consulta la richiesta</a></p>${preferencesFooter(row.lead.id)}`)),
        }).onConflictDoNothing().returning();
        if (inserted.length) {
          await tx.insert(leadActivities).values({ eventKey: emailKey, leadId: row.lead.id, dealId: row.record.dealId, kind: "automation", channel: "email", purpose: "assistance", outcome: "queued", body: "Promemoria operativo del preventivo accodato (non promozionale).", createdAt: now });
          result.sent++;
        }
        return;
      }
      if (now < followupDue(prior.createdAt, 4, hours)) return;
      const seller = row.ownership?.assignedTo;
      const channels = (["email", "phone", "whatsapp"] as const).filter(c => requestContactAllowed(consent, c));
      if (!seller || !channels.length) return; // resta nella coda commerciale già monitorata
      const inserted = await tx.insert(leadActivities).values({ eventKey: taskKey, leadId: row.lead.id, dealId: row.record.dealId, kind: "automation", channel: "task", purpose: "assistance", outcome: "assigned", body: "Valutare un contatto personale, non inviarlo automaticamente.", createdAt: now }).onConflictDoNothing().returning();
      if (!inserted.length) return;
      const title = `Valuta follow-up preventivo: ${row.lead.nome}`;
      await tx.insert(tasks).values({ leadId: row.lead.id, dealId: row.record.dealId, assignedTo: seller, createdBy: seller, title, internal: true, dueAt: now });
      await notify(tx, seller, "task_assigned", { title, body: `Canali ammessi: ${channels.join(", ")}. Verifica prima eventuali risposte e attività già registrate.`, href: `/spazio?lead=${row.lead.id}`, key: taskKey });
      result.tasks++;
    });
  }
  return result;
}
