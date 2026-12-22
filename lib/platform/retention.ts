import { and, eq, inArray, lt, notInArray, or, sql } from "drizzle-orm";
import { createHash } from "node:crypto";
import { z } from "zod";
import { retentionRulesSchema, type RetentionRules } from "@/lib/retention-rules";
import { getDb } from "@/db";
import { leads, quotes } from "@/db/schema";
import { crmContacts, hubspotLinks } from "@/db/crm-schema";
import { consentRecords, contracts, emailOutbox, funnelEvents, leadActivities, leadNotes, paymentOrders, quoteClaims, tasks } from "@/db/platform-schema";
import { getSetting } from "./crm";
import { audit, demand, demandAvailable, demandRecent, type Actor } from "./access";
import { json, notFound, readBody } from "./http";
import { changeConsent } from "./consent";
import { notifyIntegrations } from "./crm-notify";

/**
 * Conservazione dei dati dei contatti: un processo reale di anonimizzazione,
 * non un campo di scadenza.
 *
 * - Le richieste mai diventate contratto o pagamento, ferme da più dei mesi
 *   indicati, vengono anonimizzate: nome, email, telefono, note, provenienza,
 *   testi delle attività e delle note interne, email in coda o inviate,
 *   collegamenti di accesso al preventivo, scheda CRM se non usata altrove.
 * - Le prove di revoca e opposizione restano (solo email, finalità, canale,
 *   data): servono a rispettare la scelta. Le altre righe del registro dei
 *   consensi di quella persona si cancellano.
 * - Contratti, pagamenti e fatture restano: li regolano obblighi di legge.
 *
 * Gira solo con una regola approvata (`retention-rules`): i valori qui sotto
 * sono una proposta da validare (docs/DATA_RETENTION_POLICY.md).
 */
export { retentionRulesSchema, defaultRetentionRules, type RetentionRules } from "@/lib/retention-rules";

/** Regola approvata e attiva, oppure null: senza approvazione non si cancella nulla. */
export async function approvedRetentionRules(): Promise<RetentionRules | null> {
  const saved = retentionRulesSchema.safeParse(await getSetting("retention-rules"));
  return saved.success && saved.data.enabled && saved.data.approvedBy ? saved.data : null;
}
const MONTH = 30 * 86400_000;
const anonEmail = (id: string) => `anonimo-${id.slice(0, 8)}@anonimizzato.invalid`;

/** Anonimizza le richieste indicate (nessun controllo: chi chiama ha già escluso contratti e pagamenti). */
async function anonymizeLeads(ids: string[], reason: string) {
  if (!ids.length) return 0;
  return getDb().transaction(async (tx) => {
    const rows = await tx.select({ id: leads.id, email: leads.email, dealId: leads.dealId }).from(leads).where(inArray(leads.id, ids));
    const emails = [...new Set(rows.map((r) => r.email.toLowerCase()))];
    for (const r of rows) {
      await tx.update(leads).set({ nome: "Contatto anonimizzato", email: anonEmail(r.id), telefono: null, note: null, attribution: null, sourceDetail: null, externalRef: null, contactPreferences: { email: false, phone: false, whatsapp: false, sms: false }, consensoMarketing: false, nextAction: null, lostReason: null, updatedAt: new Date() }).where(eq(leads.id, r.id));
      await tx.update(leadActivities).set({ body: null, structured: null }).where(eq(leadActivities.leadId, r.id));
      await tx.delete(leadNotes).where(eq(leadNotes.leadId, r.id));
      await tx.update(tasks).set({ title: "Attività su contatto anonimizzato" }).where(eq(tasks.leadId, r.id));
      if (r.dealId) await tx.update(hubspotLinks).set({ sent: {}, discrepancies: [] }).where(eq(hubspotLinks.localKey, r.dealId));
      await tx.insert(leadActivities).values({ leadId: r.id, kind: "retention", body: `Dati personali anonimizzati (${reason}).`, outcome: "anonymized" });
    }
    const quoteIds = (await tx.select({ id: quotes.id }).from(quotes).where(inArray(quotes.leadId, ids))).map((q) => q.id);
    if (quoteIds.length) await tx.delete(quoteClaims).where(inArray(quoteClaims.quoteId, quoteIds));
    for (const email of emails) {
      // Ancora altre richieste attive della stessa persona: la scheda e il registro restano per quelle.
      const [other] = await tx.select({ id: leads.id }).from(leads).where(and(eq(leads.email, email), notInArray(leads.id, ids))).limit(1);
      if (other) continue;
      await tx.update(emailOutbox).set({ recipient: "anonimizzato@anonimizzato.invalid", eventKey: sql`'anonimizzato:' || ${emailOutbox.id}`, lastError: null, html: "<p>Contenuto rimosso per la conservazione dei dati.</p>", subject: "Contenuto rimosso", replyTo: null }).where(and(eq(emailOutbox.recipient, email), notInArray(emailOutbox.status, ["pending", "retry"])));
      await tx.delete(emailOutbox).where(and(eq(emailOutbox.recipient, email), inArray(emailOutbox.status, ["pending", "retry"])));
      await tx.delete(consentRecords).where(and(eq(consentRecords.email, email), notInArray(consentRecords.status, ["revoked", "opposed"])));
      await tx.update(consentRecords).set({ leadId: null, userId: null, textShown: null, evidence: null }).where(eq(consentRecords.email, email));
      const inHubSpot = await tx.select({ hubspotId: hubspotLinks.hubspotId }).from(hubspotLinks).innerJoin(crmContacts, eq(sql`${crmContacts.id}::text`, hubspotLinks.localKey)).where(and(eq(hubspotLinks.kind, "contact"), eq(crmContacts.emailNormalized, email)));
      // HubSpot è un archivio separato: la cancellazione là la fa una persona, e qui resta scritto quale scheda.
      for (const h of inHubSpot) await notifyIntegrations(tx, "hubspot_problem", { key: `cancellazione:${h.hubspotId}`, title: "HubSpot: contatto da cancellare", body: `I dati di una persona sono stati cancellati in Proemios (${reason}). Elimina definitivamente anche il contatto HubSpot n. ${h.hubspotId}: Contatti → apri la scheda → Azioni → Elimina → eliminazione definitiva (GDPR).`, href: "/spazio?tab=crm-settings&section=diagnostics" });
      await tx.update(crmContacts).set({ name: "Contatto anonimizzato", email: anonEmail(createHash("sha256").update(email).digest("hex")), emailNormalized: anonEmail(createHash("sha256").update(email).digest("hex")), phone: null, phoneNormalized: null, custom: {} }).where(and(eq(crmContacts.emailNormalized, email), sql`${crmContacts.userId} is null`));
    }
    return rows.length;
  });
}
/** Richieste con contratto o pagamento: si conservano per obblighi di legge. */
async function contractual(ids: string[]) {
  if (!ids.length) return new Set<string>();
  const rows = await getDb().select({ leadId: quotes.leadId }).from(quotes).leftJoin(contracts, eq(contracts.quoteId, quotes.id)).leftJoin(paymentOrders, eq(paymentOrders.quoteId, quotes.id)).where(and(inArray(quotes.leadId, ids), or(sql`${contracts.id} is not null`, sql`${paymentOrders.id} is not null`)));
  return new Set(rows.map((r) => r.leadId!).filter(Boolean));
}

export async function runRetention(now = new Date()) {
  const rules = await approvedRetentionRules();
  if (!rules) return { skipped: "regola di conservazione non approvata" };
  const cutoff = new Date(now.getTime() - rules.unconvertedLeadMonths * MONTH);
  const stale = await getDb().select({ id: leads.id }).from(leads).where(and(lt(leads.updatedAt, cutoff), or(sql`${leads.lastContactAt} is null`, lt(leads.lastContactAt, cutoff)), sql`${leads.email} not like '%@anonimizzato.invalid'`, sql`${leads.userId} is null`, sql`${leads.stage} <> 'won'`)).limit(200);
  const keep = await contractual(stale.map((s) => s.id));
  const anonymized = await anonymizeLeads(stale.map((s) => s.id).filter((id) => !keep.has(id)), `richiesta non convertita oltre ${rules.unconvertedLeadMonths} mesi, regola ${rules.version}`);
  // Contenuto delle email già inviate: resta solo che l'invio c'è stato.
  const mails = await getDb().update(emailOutbox).set({ html: "<p>Contenuto rimosso per la conservazione dei dati.</p>" }).where(and(notInArray(emailOutbox.status, ["pending", "retry"]), lt(emailOutbox.createdAt, new Date(now.getTime() - rules.sentMailDays * 86400_000)), sql`${emailOutbox.html} <> '<p>Contenuto rimosso per la conservazione dei dati.</p>'`)).returning({ id: emailOutbox.id });
  // Eventi anonimi del preventivatore: via la chiave di sessione, restano i conteggi.
  const sessions = await getDb().update(funnelEvents).set({ visitorKey: null }).where(and(sql`${funnelEvents.visitorKey} is not null`, lt(funnelEvents.createdAt, new Date(now.getTime() - rules.anonymousSessionDays * 86400_000)))).returning({ id: funnelEvents.id });
  return { anonymized, keptForLegalObligations: keep.size, mailContentsRemoved: mails.length, sessionKeysRemoved: sessions.length, rule: rules.version };
}

/**
 * Richiesta di cancellazione di una persona (art. 17 GDPR), gestita da chi ha
 * `settings.manage` con verifica recente dell'accesso. Senza contratti né
 * pagamenti si anonimizza tutto; altrimenti restano i dati necessari agli
 * obblighi di legge e la persona non riceve più nulla di facoltativo.
 * HubSpot e Brevo: la revoca parte da sola; la cancellazione là va fatta a
 * mano (docs/DATA_RETENTION_POLICY.md).
 */
export async function erasureRequest(request: Request, actor: Actor) {
  if (request.method !== "POST") throw notFound();
  demandAvailable(actor, "settings.manage");
  demand(actor, "settings.manage");
  demandRecent(actor);
  const body = await readBody(request, z.object({ email: z.string().trim().email().max(320), confirm: z.literal(true), note: z.string().trim().max(500).optional() }).strict());
  const email = body.email.toLowerCase();
  const rows = await getDb().select({ id: leads.id }).from(leads).where(eq(leads.email, email));
  // Prima la revoca: vale subito per automazioni, HubSpot e Brevo.
  if (rows.length) {
    await changeConsent({ email, purpose: "marketing", channel: "all", status: "revoked", source: "richiesta-cancellazione", actorId: actor.id, evidence: body.note ?? null });
    await changeConsent({ email, purpose: "contact_request", channel: "all", status: "revoked", source: "richiesta-cancellazione", actorId: actor.id, evidence: body.note ?? null });
  }
  const keep = await contractual(rows.map((r) => r.id));
  const anonymized = await anonymizeLeads(rows.map((r) => r.id).filter((id) => !keep.has(id)), "richiesta di cancellazione");
  await audit(actor, "privacy.erasure", "lead", undefined, { requests: rows.length, anonymized, kept: keep.size });
  return json({ requests: rows.length, anonymized, keptForLegalObligations: keep.size, manualSteps: ["Cancellare il contatto in HubSpot (Contatti → Elimina definitivamente / richiesta GDPR)", ...(process.env.BREVO_API_KEY ? ["Cancellare il contatto in Brevo"] : []), "Rispondere alla persona entro un mese"] });
}
