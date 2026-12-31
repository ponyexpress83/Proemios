/**
 * Sincronizzazione piattaforma → HubSpot, dal registro degli eventi stabili
 * (`crm_events`). Gira nel lavoro frequente e non è mai sul percorso di
 * pagamenti, registrazioni o contratti: se HubSpot non risponde, gli eventi
 * restano in attesa e si riprovano al giro successivo.
 *
 * - lead.created → contatto, trattativa nella prima fase, attività «primo contatto»;
 * - quote.accepted → fase «contratto accettato», importo, servizio e pacchetto;
 * - payment.confirmed → acconto: trattativa vinta con le righe e attività per la
 *   produzione; saldo e rate: incasso registrato sulla trattativa;
 * - project.handoff_ready → progetto e stato della produzione sulla trattativa;
 * - consent.changed → permessi di contatto sul contatto (letti dal registro);
 * - lead.feedback → motivo indicato dal cliente sulla trattativa.
 *
 * Al primo avvio parte da «adesso» (HUBSPOT_SYNC_FROM per recuperare il
 * passato): i dati di prova già nel database non finiscono in HubSpot. Nelle
 * anteprime resta spenta salvo HUBSPOT_SYNC_PREVIEW=1.
 */
import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, gte, inArray, lt } from "drizzle-orm";
import { getDb } from "@/db";
import { leads, quotes } from "@/db/schema";
import { crmDeals, crmEvents, jobLocks } from "@/db/crm-schema";
import { platformSettings, quoteRecords, paymentOrders, projects, commissions } from "@/db/platform-schema";
import type { QuotePackage } from "@/lib/pricing";
import type { LeadAttribution } from "@/lib/attribution";
import { describeLength, estimateFromWords } from "@/lib/length";
import { LEAD_BAND_LABELS } from "@/lib/crm-core/lead-score";
import { mappedOwnerId } from "./hubspot-owners";
import { verifiedCommercialOrder, compactProductionStatus, confirmedPaymentStatus, sellerCommissionSummary } from "./hubspot-commercial-status";
import { commercialFollowup } from "@/lib/quote-journey";
import { appOrigin, paymentPolicySchema } from "./config";
import { BUDGET_LABELS, euroCents, GENRES, JOURNEY_LABELS, COMMERCIAL_LANE_LABELS, PROCESSING, TIMING_LABELS, type QuoteRequestDetails } from "@/lib/service-catalog";
import { CONSENT_LABELS, consentState, promotionalAllowed, requestContactAllowed } from "./consent";
import {
  HubSpotError,
  HubSpotSchemaError,
  createDeal,
  authorizedPortalId,
  createHubSpotClient,
  ensureDealTask,
  ensureHubSpotProperties,
  ensureLineItems,
  findDealBy,
  findOpenDealForContact,
  hubSpotConfig,
  onlyAvailable,
  ownerIdByEmail,
  updateDeal,
  upsertContact,
  type HubSpotClient,
  type HubSpotFetch,
} from "./hubspot";

export const HUBSPOT_EVENT_TYPES = ["lead.created", "quote.accepted", "payment.confirmed", "checkout.status_changed", "project.handoff_ready", "project.ops_updated", "consent.changed", "lead.feedback", "lead.assigned", "deal.stage_changed"] as const;
const STATE_KEY = "hubspot-sync";
const MAX_ATTEMPTS = 5;

type Failure = { eventId: string; type: string; error: string; at: string };
export type HubSpotSyncState = { after: string | null; done: string[]; attempts: Record<string, number>; failed: Failure[]; lastRunAt?: string; lastSuccessAt?: string; lastError?: string | null };
type Event = typeof crmEvents.$inferSelect;
type Available = Record<"contacts" | "deals", Set<string>>;
type Ctx = { client: HubSpotClient; available: Available; now: Date };

export function hubSpotEnabled() {
  if (!process.env.HUBSPOT_ACCESS_TOKEN?.trim() || !authorizedPortalId()) return false;
  return process.env.VERCEL_ENV !== "preview" || process.env.HUBSPOT_SYNC_PREVIEW === "1";
}

export async function hubSpotSyncState(): Promise<HubSpotSyncState | null> {
  const [row] = await getDb().select().from(platformSettings).where(eq(platformSettings.key, STATE_KEY));
  return (row?.value as HubSpotSyncState | undefined) ?? null;
}
async function saveState(state: HubSpotSyncState) {
  await getDb().insert(platformSettings).values({ key: STATE_KEY, value: state }).onConflictDoUpdate({ target: platformSettings.key, set: { value: state, updatedAt: new Date() } });
}

/** Errori da riprovare: limiti, errori del server, rete e tempi scaduti. */
function transient(error: unknown) {
  return !(error instanceof HubSpotError) || error.status === 429 || error.status >= 500;
}

/**
 * Un solo giro alla volta (blocco in job_locks): la sincronizzazione parte dal lavoro
 * frequente, da quello giornaliero e subito dopo ogni richiesta dal sito.
 */
export async function syncHubSpot(options: { limit?: number; fetchImpl?: HubSpotFetch; now?: Date; initialFrom?: Date } = {}) {
  if (!hubSpotEnabled()) return { skipped: "HubSpot non configurato" };
  const owner = randomUUID();
  const locked = await getDb()
    .insert(jobLocks)
    .values({ job: "hubspot-sync", owner, lockedUntil: new Date(Date.now() + 120_000) })
    .onConflictDoUpdate({ target: jobLocks.job, set: { owner, lockedUntil: new Date(Date.now() + 120_000) }, where: lt(jobLocks.lockedUntil, new Date()) })
    .returning();
  if (!locked.length) return { skipped: "sincronizzazione già in corso" };
  try {
    return await syncOnce(options);
  } finally {
    await getDb().delete(jobLocks).where(and(eq(jobLocks.job, "hubspot-sync"), eq(jobLocks.owner, owner)));
  }
}

async function syncOnce(options: { limit?: number; fetchImpl?: HubSpotFetch; now?: Date; initialFrom?: Date }) {
  const now = options.now ?? new Date();
  const limit = options.limit ?? 25;
  const stored = await hubSpotSyncState();
  const state: HubSpotSyncState = stored ?? { after: process.env.HUBSPOT_SYNC_FROM?.trim() || (options.initialFrom ?? now).toISOString(), done: [], attempts: {}, failed: [] };
  const from = new Date(state.after ?? 0);
  const rows = await getDb()
    .select()
    .from(crmEvents)
    .where(and(inArray(crmEvents.type, [...HUBSPOT_EVENT_TYPES]), gte(crmEvents.createdAt, from)))
    .orderBy(asc(crmEvents.createdAt), asc(crmEvents.id))
    .limit(limit + state.done.length);
  const pending = rows.filter((r) => !state.done.includes(r.id)).slice(0, limit);
  let processed = 0, failed = 0;
  state.lastRunAt = now.toISOString();
  const ctx: Ctx = { client: createHubSpotClient(process.env.HUBSPOT_ACCESS_TOKEN!.trim(), options.fetchImpl), available: { contacts: new Set(), deals: new Set() }, now };
  if (pending.length) {
    try {
      await ctx.client.verifyPortal();
    } catch (error) {
      // Portale sbagliato o non raggiungibile: nessun evento viene consumato, si riprova al prossimo giro.
      state.lastError = (error instanceof Error ? error.message : String(error)).slice(0, 300);
      await saveState(state);
      return { processed: 0, failed: 0, waiting: pending.length, blocked: state.lastError };
    }
  }
  for (const event of pending) {
    try {
      if (!ctx.available.deals.size) ctx.available = await ensureHubSpotProperties(ctx.client);
      await handleEvent(ctx, event);
      processed++;
      state.lastSuccessAt = new Date().toISOString();
      state.lastError = null;
      delete state.attempts[event.id];
    } catch (error) {
      const message = (error instanceof Error ? error.message : String(error)).slice(0, 300);
      state.lastError = message;
      // Errori di configurazione/scope non si risolvono consumando gli eventi:
      // fermiamo il cursore finché il titolare non corregge la configurazione.
      if (error instanceof HubSpotSchemaError || (error instanceof HubSpotError && [401, 403, 412].includes(error.status))) {
        await saveState(state);
        return { processed, failed, waiting: pending.length - processed - failed, blocked: message };
      }
      const attempts = (state.attempts[event.id] ?? 0) + 1;
      if (transient(error) && attempts < MAX_ATTEMPTS) {
        // Si riprova al prossimo giro, senza saltare l'ordine degli eventi.
        state.attempts[event.id] = attempts;
        break;
      }
      failed++;
      delete state.attempts[event.id];
      state.failed = [{ eventId: event.id, type: event.type, error: message, at: now.toISOString() }, ...state.failed].slice(0, 50);
      console.warn(`[HubSpot] evento ${event.type} ${event.id} non sincronizzato:`, message);
    }
    const at = event.createdAt.toISOString();
    if (state.after !== at) state.done = [];
    state.after = at;
    state.done.push(event.id);
  }
  await saveState(state);
  return { processed, failed, waiting: Math.max(0, pending.length - processed - failed) };
}

async function handleEvent(ctx: Ctx, event: Event) {
  const p = event.payload as Record<string, unknown>;
  if (event.type === "lead.created") return leadCreated(ctx, String(p.leadId), (p.dealId as string | null) ?? null, (p.source as string | null) ?? null);
  if (event.type === "quote.accepted") return quoteAccepted(ctx, String(p.quoteId), (p.tier as string | null) ?? null);
  if (event.type === "checkout.status_changed") return checkoutStatus(ctx, String(p.quoteId), String(p.orderId), String(p.status));
  if (event.type === "payment.confirmed") return paymentConfirmed(ctx, String(p.quoteId), String(p.kind), Number(p.sequence ?? 1), Number(p.amountCents ?? 0), typeof p.provider === "string" ? p.provider : null);
  if (event.type === "project.handoff_ready" || event.type === "project.ops_updated") return handoffReady(ctx, String(p.projectId), (p.quoteId as string | null) ?? null);
  if (event.type === "consent.changed") return consentChanged(ctx, String(p.leadId));
  if (event.type === "lead.assigned") return ownerChanged(ctx, (p.dealId as string | null) ?? null, (p.leadId as string | null) ?? null, String(p.ownerId ?? ""));
  if (event.type === "deal.stage_changed") return stageChanged(ctx, String(p.dealId), String(p.to ?? ""), p.lost === true, p.reopened === true);
  if (event.type === "lead.feedback") return leadFeedback(ctx, String(p.leadId), String(p.reason ?? ""));
}

function splitName(full: string) {
  const parts = full.trim().split(/\s+/);
  return { firstname: parts[0] ?? "", lastname: parts.slice(1).join(" ") };
}
/** Contatto per email. L'origine si scrive solo alla nuova richiesta: gli eventi successivi non la sovrascrivono. */
async function contactFor(ctx: Ctx, lead: typeof leads.$inferSelect, source?: string | null) {
  const { firstname, lastname } = splitName(lead.nome);
  const first = source !== undefined;
  const origin = first ? source ?? lead.sourceKind ?? lead.fonte : null;
  // Provenienza della prima visita: solo alla nuova richiesta, mai sovrascritta dopo.
  const a = first ? ((lead.attribution ?? {}) as LeadAttribution) : {};
  return upsertContact(ctx.client, lead.email.toLowerCase(), onlyAvailable({ firstname, lastname, phone: lead.telefono, proemios_origine: origin, proemios_lead_id: lead.id, proemios_utm_source: a.utmSource, proemios_utm_medium: a.utmMedium, proemios_utm_campaign: a.utmCampaign, proemios_landing: a.landingPath, ...(await consentProps(lead)) }, ctx.available.contacts));
}
/**
 * Permessi letti dal registro al momento dell'invio, mai dal contenuto
 * dell'evento: un evento vecchio non può riportare in HubSpot un consenso
 * che nel frattempo è stato revocato.
 */
async function consentProps(lead: typeof leads.$inferSelect) {
  const state = await consentState(lead.email);
  const yes = (v: boolean) => (v ? "sì" : "no");
  const promo = (c: "email" | "whatsapp") => (promotionalAllowed(state, c) ? "sì" : state.marketing[c] === "revoked" || state.marketing[c] === "opposed" ? "revocato" : "no");
  const preferred = lead.contactPreferences?.preferred;
  return {
    proemios_consenso_marketing: promo("email"),
    proemios_stato_consensi: CONSENT_LABELS[state.label],
    proemios_marketing_email: promo("email"),
    proemios_marketing_whatsapp: promo("whatsapp"),
    proemios_ricontatto_telefono: yes(requestContactAllowed(state, "phone")),
    proemios_opposizione: yes(state.opposed),
    proemios_non_contattare: yes(state.doNotContact),
    proemios_canale_preferito: preferred ? { email: "email", phone: "telefono", whatsapp: "WhatsApp" }[preferred] : null,
    proemios_consensi_aggiornati: state.lastChangeAt,
  };
}
async function consentChanged(ctx: Ctx, leadId: string) {
  const [lead] = await getDb().select().from(leads).where(eq(leads.id, leadId));
  if (!lead) return;
  await upsertContact(ctx.client, lead.email.toLowerCase(), onlyAvailable(await consentProps(lead), ctx.available.contacts));
}
/** Motivo indicato volontariamente dal cliente: sulla trattativa, senza cambiarne la fase. */
async function leadFeedback(ctx: Ctx, leadId: string, reason: string) {
  const [lead] = await getDb().select().from(leads).where(eq(leads.id, leadId));
  if (!lead) return;
  const contactId = await contactFor(ctx, lead);
  const deal = await ensureDeal(ctx, lead, lead.dealId ?? null, contactId);
  await updateDeal(ctx.client, deal.id, onlyAvailable({ proemios_motivo_mancato_acquisto: reason.slice(0, 300) }, ctx.available.deals), null);
}
/** Punteggio aggiornato: cambia quando il cliente accetta o avvia il pagamento. */
function scoreProps(lead: typeof leads.$inferSelect) {
  const detail = lead.leadScoreDetail;
  return { proemios_punteggio: lead.leadScore, proemios_priorita: detail ? LEAD_BAND_LABELS[detail.band] : null, proemios_motivi_punteggio: detail ? detail.reasons.map((r) => r.label).join("; ").slice(0, 900) : null };
}
/** Dati commerciali della richiesta per la trattativa: cosa chiede, quanto è lungo il testo, quanto vale e con che priorità. */
async function commercialProps(lead: typeof leads.$inferSelect) {
  const [quote] = await getDb().select().from(quotes).where(eq(quotes.leadId, lead.id)).orderBy(desc(quotes.createdAt)).limit(1);
  const input = (quote?.input ?? {}) as { projectType?: string; singleService?: string; requestedServices?: string[]; wordCount?: number; urgency?: string };
  const detail = lead.leadScoreDetail;
  const request = (quote?.requestDetails ?? null) as QuoteRequestDetails | null;
  // Il percorso deciso dal preventivo (senza videocall o con colloquio) indica il primo passo del venditore.
  const step = request ? commercialFollowup(request).nextAction : null;
  const next = step ? `${detail?.band === "high" ? "Oggi: " : ""}${step}`.replace(/^./, (c) => c.toUpperCase()) : detail?.band === "high" ? "Chiamare o scrivere oggi: il contatto è pronto a decidere" : detail?.band === "medium" ? "Scrivere entro la scadenza e proporre il passo successivo" : "Qualificare: capire progetto, tempi e budget";
  // Valore del preventivo: percorso consigliato più i servizi aggiuntivi a prezzo fisso, come mostrato al cliente.
  const total = quote?.prezzoTotale != null ? (request ? request.totals.netCents / 100 : quote.prezzoTotale) : null;
  return {
    proemios_tipo_progetto: input.projectType,
    proemios_servizi_richiesti: input.singleService ?? (input.requestedServices?.length ? input.requestedServices.join(", ") : null),
    proemios_lunghezza: input.wordCount ? describeLength(estimateFromWords(input.wordCount)) : null,
    proemios_urgenza: input.urgency,
    proemios_preventivo_totale: total != null ? total.toFixed(2) : null,
    ...(total != null ? { amount: total.toFixed(2) } : {}),
    ...(request ? {
      proemios_servizi_aggiuntivi: request.extrasSummary.lines.length ? request.extrasSummary.lines.map((l) => `${l.name} (${l.amountCents === null ? "su preventivo" : euroCents(l.amountCents)})`).join(", ") : "nessuno",
      proemios_genere: request.genre ? GENRES[request.genre] : null,
      proemios_lavorazione: PROCESSING[request.processing],
      proemios_percorso: request.commercialLane ? COMMERCIAL_LANE_LABELS[request.commercialLane] : JOURNEY_LABELS[request.journey],
      proemios_budget: request.budget ? BUDGET_LABELS[request.budget] : null,
      proemios_tempi_partenza: request.timing ? TIMING_LABELS[request.timing] : null,
    } : {}),
    proemios_quote_id: quote?.id,
    ...scoreProps(lead),
    proemios_prossima_azione: lead.nextAction ?? (detail ? next : null),
  };
}
/** Responsabile in HubSpot: il collegamento verificato di chi segue la trattativa, altrimenti il responsabile commerciale configurato. */
async function salesOwner(ctx: Ctx, crmDealId: string | null) {
  const [deal] = crmDealId ? await getDb().select({ ownerId: crmDeals.ownerId }).from(crmDeals).where(eq(crmDeals.id, crmDealId)) : [];
  return (await mappedOwnerId(deal?.ownerId)) ?? (await ownerIdByEmail(ctx.client, hubSpotConfig().salesOwnerEmail));
}

/** Trattativa HubSpot di una trattativa Proemios: la ritrova, collega quella aperta dal commerciale o la crea. */
async function ensureDeal(ctx: Ctx, lead: typeof leads.$inferSelect, crmDealId: string | null, contactId: string, assignSales = true) {
  const cfg = hubSpotConfig();
  const key = crmDealId ?? lead.id;
  const found = (await findDealBy(ctx.client, "proemios_deal_id", key, ctx.available.deals))?.id ?? null;
  if (found) return { id: found, created: false };
  const props = onlyAvailable({ proemios_deal_id: key, proemios_lead_id: lead.id }, ctx.available.deals);
  const open = await findOpenDealForContact(ctx.client, contactId, cfg.pipeline);
  if (open) {
    await updateDeal(ctx.client, open, props, contactId);
    return { id: open, created: false };
  }
  const [deal] = crmDealId ? await getDb().select({ title: crmDeals.title }).from(crmDeals).where(eq(crmDeals.id, crmDealId)) : [];
  const owner = assignSales ? await salesOwner(ctx, crmDealId) : null;
  const id = await createDeal(ctx.client, { ...props, dealname: `Proemios · ${deal?.title ?? lead.nome}`.slice(0, 250), pipeline: cfg.pipeline, dealstage: cfg.leadStage, ...(owner ? { hubspot_owner_id: owner } : {}) }, contactId);
  return { id, created: true };
}

/** Trattativa HubSpot già collegata (nessuna creazione: se manca, la crea l'evento della richiesta con il responsabile corrente). */
async function linkedDeal(ctx: Ctx, crmDealId: string | null, leadId: string | null) {
  for (const key of [crmDealId, leadId]) if (key) { const found = await findDealBy(ctx.client, "proemios_deal_id", key, ctx.available.deals); if (found) return found.id; }
  return null;
}
/** Nuovo responsabile in Proemios → responsabile in HubSpot, solo con un collegamento verificato: senza, non si sovrascrive niente. */
async function ownerChanged(ctx: Ctx, crmDealId: string | null, leadId: string | null, userId: string) {
  const owner = await mappedOwnerId(userId);
  if (!owner) return;
  const dealId = await linkedDeal(ctx, crmDealId, leadId);
  if (dealId) await updateDeal(ctx.client, dealId, { hubspot_owner_id: owner }, null);
}
/** Fase di Proemios sulla trattativa HubSpot. «Vinta» resta solo dall'incasso verificato; la perdita chiude la trattativa. */
async function stageChanged(ctx: Ctx, crmDealId: string, stage: string, lost: boolean, reopened: boolean) {
  const dealId = await linkedDeal(ctx, crmDealId, null);
  if (!dealId) return;
  const cfg = hubSpotConfig();
  const [deal] = await getDb().select({ lostReasonKey: crmDeals.lostReasonKey }).from(crmDeals).where(eq(crmDeals.id, crmDealId));
  await updateDeal(ctx.client, dealId, {
    ...onlyAvailable({ proemios_stato: lost ? `persa${deal?.lostReasonKey ? ` · ${deal.lostReasonKey}` : ""}` : `fase: ${stage}` }, ctx.available.deals),
    ...(lost ? { dealstage: cfg.lostStage, closedate: ctx.now.toISOString() } : reopened ? { dealstage: cfg.leadStage } : {}),
  }, null);
}

async function leadCreated(ctx: Ctx, leadId: string, crmDealId: string | null, source: string | null) {
  const [lead] = await getDb().select().from(leads).where(eq(leads.id, leadId));
  if (!lead) return;
  const [latest] = await getDb().select({ requestDetails: quotes.requestDetails }).from(quotes).where(eq(quotes.leadId, leadId)).orderBy(desc(quotes.createdAt)).limit(1);
  const request = latest?.requestDetails as QuoteRequestDetails | null | undefined;
  // Le stime autonome sotto 1.000 € restano nel CRM senza occupare il
  // commerciale. La call richiesta e i progetti complessi hanno precedenza.
  const requiresSales = !request || Boolean(request.introCallRequested) ||
    request.totals.grossCents >= 100_000 || request.journey === "consultation" ||
    request.commercialLane === "sales" || request.commercialLane === "strategic";
  const contactId = await contactFor(ctx, lead, source);
  const deal = await ensureDeal(ctx, lead, crmDealId, contactId, requiresSales);
  const props = await commercialProps(lead);
  await updateDeal(ctx.client, deal.id, onlyAvailable(props, ctx.available.deals), null);
  if (!requiresSales) return;
  const owner = await salesOwner(ctx, crmDealId);
  const attribution = (lead.attribution ?? {}) as LeadAttribution;
  const permissions = await consentProps(lead);
  const brief = [
    props.amount ? `Preventivo: € ${Number(props.amount).toLocaleString("it-IT")} (IVA esclusa)` : "",
    props.proemios_percorso ? `Percorso: ${props.proemios_percorso}` : "",
    props.proemios_servizi_aggiuntivi && props.proemios_servizi_aggiuntivi !== "nessuno" ? `Servizi aggiuntivi: ${props.proemios_servizi_aggiuntivi}` : "",
    props.proemios_lavorazione ? `Lavorazione: ${props.proemios_lavorazione}` : "",
    props.proemios_servizi_richiesti ? `Servizi: ${props.proemios_servizi_richiesti}` : "",
    props.proemios_lunghezza ? `Lunghezza: ${props.proemios_lunghezza}` : "",
    props.proemios_priorita ? `Priorità: ${props.proemios_priorita}` : "",
    props.proemios_prossima_azione ? `Passo suggerito: ${props.proemios_prossima_azione}` : "",
    attribution.utmSource ? `Fonte: ${attribution.utmSource}` : "",
    attribution.utmMedium ? `Mezzo: ${attribution.utmMedium}` : "",
    attribution.utmCampaign ? `Campagna: ${attribution.utmCampaign}` : "",
    attribution.landingPath ? `Pagina: ${attribution.landingPath}` : "",
    `Permessi alla richiesta: ${permissions.proemios_stato_consensi}; non contattare: ${permissions.proemios_non_contattare}; telefono: ${permissions.proemios_ricontatto_telefono}. Verificare sempre i permessi aggiornati in Proemios prima di contattare; nessuna promozione automatica`,
  ].filter(Boolean).join(". ");
  await ensureDealTask(ctx.client, deal.id, contactId, owner, { subject: `Primo contatto: ${lead.nome}`, body: `Nuova richiesta da ${source ?? lead.sourceKind ?? lead.fonte}. ${brief ? `${brief}. ` : ""}La proposta con prezzo e il briefing si preparano nella scheda riservata: ${appOrigin()}/area-team?lead=${encodeURIComponent(lead.id)}.`, marker: `[richiesta ${lead.id}]` }, 4, ctx.now);
}

async function quoteContext(quoteId: string) {
  const [quote] = await getDb().select().from(quotes).where(eq(quotes.id, quoteId));
  if (!quote?.leadId) return null;
  const [lead] = await getDb().select().from(leads).where(eq(leads.id, quote.leadId));
  const [record] = await getDb().select().from(quoteRecords).where(eq(quoteRecords.quoteId, quoteId));
  if (!lead) return null;
  const packages = (quote.pacchettiGenerati as QuotePackage[] | null) ?? [];
  const pkg = packages.find((p) => p.tier === record?.selectedTier) ?? null;
  const input = (quote.input ?? {}) as { singleService?: string; projectType?: string };
  return { quote, lead, record, pkg, service: input.singleService ?? input.projectType ?? null };
}

async function quoteAccepted(ctx: Ctx, quoteId: string, tier: string | null) {
  const q = await quoteContext(quoteId);
  if (!q) return;
  const pkg = q.pkg ?? ((q.quote.pacchettiGenerati as QuotePackage[] | null) ?? []).find((p) => p.tier === tier) ?? null;
  const contactId = await contactFor(ctx, q.lead);
  const deal = await ensureDeal(ctx, q.lead, q.record?.dealId ?? q.lead.dealId ?? null, contactId);
  const policy = paymentPolicySchema.safeParse(q.record?.taxPolicy);
  const full = policy.success && policy.data.checkoutMode === "paypal_full";
  await updateDeal(ctx.client, deal.id, onlyAvailable({ dealstage: hubSpotConfig().acceptedStage, ...(pkg ? { amount: pkg.total.toFixed(2) } : {}), proemios_quote_id: quoteId, proemios_servizio: q.service, proemios_pacchetto: pkg?.name ?? tier, proemios_stato: full ? "contratto accettato, pagamento integrale da effettuare" : "contratto accettato, acconto da pagare", ...scoreProps(q.lead), proemios_prossima_azione: full ? "Seguire il pagamento integrale" : "Seguire il pagamento dell'acconto" }, ctx.available.deals), contactId);
}

/** Rilegge l'ordine: un evento vecchio non può far apparire un incasso confermato come carrello abbandonato. */
async function checkoutStatus(ctx: Ctx, quoteId: string, orderId: string, status: string) {
  const q = await quoteContext(quoteId);
  if (!q) return;
  const [order] = await getDb().select().from(paymentOrders).where(and(eq(paymentOrders.id, orderId), eq(paymentOrders.quoteId, quoteId)));
  if (!order) return;
  const orders = await getDb().select().from(paymentOrders).where(eq(paymentOrders.quoteId, quoteId)).orderBy(desc(paymentOrders.createdAt));
  if (orders[0]?.id !== orderId || orders.some(o => o.status === "paid")) return;
  const label = order.status === "expired" ? "Sessione scaduta" : order.status === "failed" ? "Pagamento fallito" : order.status === "pending" ? (status === "abandoned" ? "In sospeso oltre 24 ore" : "Checkout avviato") : null;
  if (!label) return;
  const contactId = await contactFor(ctx, q.lead);
  const deal = await ensureDeal(ctx, q.lead, q.record?.dealId ?? q.lead.dealId ?? null, contactId);
  await updateDeal(ctx.client, deal.id, onlyAvailable({ proemios_checkout_stato: label, proemios_checkout_aggiornato: ctx.now.toISOString() }, ctx.available.deals), null);
}

async function paymentConfirmed(ctx: Ctx, quoteId: string, kind: string, sequence: number, amountCents: number, provider: string | null) {
  // Solo incassi effettivamente verificati nel registro ordini, mai Sandbox.
  if (provider === "paypal_sandbox") return;
  const orders = await getDb().select().from(paymentOrders).where(and(eq(paymentOrders.quoteId, quoteId), eq(paymentOrders.kind, kind), eq(paymentOrders.sequence, sequence)));
  const order = orders.find(o => verifiedCommercialOrder(o, provider, amountCents));
  if (!order) return;
  provider = order.paymentProvider;
  const q = await quoteContext(quoteId);
  if (!q) return;
  const cfg = hubSpotConfig();
  const contactId = await contactFor(ctx, q.lead);
  const deal = await ensureDeal(ctx, q.lead, q.record?.dealId ?? q.lead.dealId ?? null, contactId);
  const euro = (amountCents / 100).toLocaleString("it-IT", { minimumFractionDigits: 2 });
  const full = kind === "full";
  const initialPayment = kind === "deposit" || full;
  const label = full ? "pagamento integrale" : kind === "deposit" ? "acconto" : `saldo${sequence > 1 ? ` (rata ${sequence})` : ""}`;
  const providerName = provider === "paypal_live" ? "PayPal" : "Stripe";
  const props: Record<string, string | number | null> = { ...scoreProps(q.lead), proemios_quote_id: quoteId, proemios_incassi: `${label}: € ${euro} verificato da ${providerName}`, proemios_checkout_stato: confirmedPaymentStatus(order.amountCents, provider), proemios_checkout_aggiornato: ctx.now.toISOString(), proemios_stato: full ? "pagamento integrale incassato" : kind === "deposit" ? "acconto incassato" : "saldo incassato" };
  if (initialPayment) Object.assign(props, { dealstage: cfg.wonStage, closedate: ctx.now.toISOString(), ...(q.pkg ? { amount: q.pkg.total.toFixed(2), proemios_pacchetto: q.pkg.name } : {}), proemios_servizio: q.service });
  await updateDeal(ctx.client, deal.id, onlyAvailable(props, ctx.available.deals), contactId);
  if (!initialPayment) return;
  // Le provvigioni sono lette dal registro reale: non dedurle dal valore della trattativa.
  const payouts = await getDb().select({ eventKey: commissions.eventKey, status: commissions.status, amountCents: commissions.amountCents }).from(commissions).where(eq(commissions.orderId, order.id));
  const commission = sellerCommissionSummary(payouts);
  if (q.pkg) await ensureLineItems(ctx.client, deal.id, q.pkg.lineItems.map((l) => ({ name: l.label, priceCents: Math.round(l.amount * 100), quantity: 1, sku: l.key })), quoteId);
  const ops = (await ownerIdByEmail(ctx.client, cfg.opsOwnerEmail)) ?? (await salesOwner(ctx, q.record?.dealId ?? null));
  await ensureDealTask(ctx.client, deal.id, contactId, ops, { subject: `${full ? "Pagamento integrale" : "Acconto"} incassato: avvia la produzione · ${q.lead.nome}`, body: `${q.pkg?.name ?? "Servizio"} per ${q.lead.nome}. Incasso lordo: € ${euro} (${providerName}). ${commission ? `${commission}. ` : ""}In Proemios: apri la proposta e verifica l’assegnazione operativa: ${appOrigin()}/area-team?preventivo=${encodeURIComponent(quoteId)}.`, marker: `[${full ? "pagamento-integrale" : "acconto"} ${quoteId}]` }, 4, ctx.now);
}

async function handoffReady(ctx: Ctx, projectId: string, quoteId: string | null) {
  if (!quoteId) return;
  // Rileggi lo stato attuale; eventi vecchi non devono riportare indietro la produzione.
  const [project] = await getDb().select({ opsStatus: projects.opsStatus }).from(projects).where(and(eq(projects.id, projectId), eq(projects.quoteId, quoteId))).limit(1);
  if (!project) return;
  const paid = await getDb().select().from(paymentOrders).where(and(eq(paymentOrders.quoteId, quoteId), eq(paymentOrders.status, "paid")));
  if (!paid.some(p => verifiedCommercialOrder(p, null, p.amountCents))) return;
  const opsStatus = project.opsStatus;
  const q = await quoteContext(quoteId);
  if (!q) return;
  const { OPS_LABELS } = await import("./crm-handoff");
  const contactId = await contactFor(ctx, q.lead);
  const deal = await ensureDeal(ctx, q.lead, q.record?.dealId ?? q.lead.dealId ?? null, contactId);
  const label = opsStatus ? (OPS_LABELS as Record<string, string>)[opsStatus] ?? opsStatus : null;
  await updateDeal(ctx.client, deal.id, onlyAvailable({ proemios_project_id: projectId, ...compactProductionStatus(label, ctx.available.deals) }, ctx.available.deals), null);
}

