/**
 * Sincronizzazione Proemios ↔ HubSpot (piano gratuito).
 *
 * Gli eventi stabili (`crm_events`) entrano in una coda persistente
 * (`hubspot_sync_jobs`), raggruppati per trattativa. Per ogni trattativa non si
 * ripete «che cosa è successo», ma si confronta lo stato attuale di Proemios
 * con quello attuale di HubSpot: ripetere, riordinare o riprendere un lavoro
 * dà sempre lo stesso risultato. `hubspot_links` ricorda l'id HubSpot di ogni
 * contatto e trattativa e l'ultimo valore scritto da Proemios.
 *
 * Chi decide, campo per campo (docs/PROEMIOS_HUBSPOT.md):
 * - permessi di contatto e stato Proemios: sempre Proemios;
 * - fase, importo confermato, responsabile: vince la modifica più recente di
 *   Proemios; se è più recente quella di HubSpot non si sovrascrive, si segnala;
 * - fase tra trattative aperte, riepilogo, prossimo passo, priorità: se il
 *   commerciale li cambia in HubSpot restano i suoi;
 * - titolo, nome e telefono già presenti in HubSpot: non si toccano.
 *
 * Una trattativa è «sincronizzata» solo dopo aver riletto da HubSpot ogni
 * informazione obbligatoria. Non è mai sul percorso di pagamenti,
 * registrazioni o contratti. Nelle anteprime resta spenta salvo
 * HUBSPOT_SYNC_PREVIEW=1; al primo avvio parte da «adesso» (HUBSPOT_SYNC_FROM
 * per recuperare il passato).
 */
import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, gte, inArray, isNull, lt, lte, ne, or, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { user } from "@/db/auth-schema";
import { leads } from "@/db/schema";
import { crmContacts, crmDeals, crmEvents, hubspotLinks, hubspotSyncJobs, jobLocks, type HubSpotDiscrepancy } from "@/db/crm-schema";
import { memberships, platformSettings, projects } from "@/db/platform-schema";
import type { QuotePackage } from "@/lib/pricing";
import { describeLength, estimateFromWords } from "@/lib/length";
import { BUDGET_LABELS, euroCents, GENRES, JOURNEY_LABELS, PROCESSING, TIMING_LABELS, type QuoteRequestDetails } from "@/lib/service-catalog";
import { retryDelaySeconds } from "@/lib/crm-core/webhooks";
import { mappedOwnerId } from "./hubspot-owners";
import { CONSENT_LABELS, consentState, promotionalAllowed, requestContactAllowed } from "./consent";
import { audit, demand, type Actor } from "./access";
import { appOrigin } from "./config";
import { dealFacts, dealStage, pipelineFor } from "./crm-relations";
import { lossReasons } from "./crm-deals";
import { notify } from "./crm-notify";
import { json, notFound, readBody } from "./http";
import { can, effectiveGrants } from "./permissions";
import { PAID_STATUSES, PIPELINE_LABELS, type PipelineState } from "./pipeline";
import {
  HubSpotError,
  authorizedPortalId,
  createContact,
  createDeal,
  createHubSpotClient,
  ensureDealTask,
  ensureHubSpotProperties,
  findContactDeals,
  findDealByKey,
  hubSpotConfig,
  linkDealContact,
  onlyAvailable,
  ownerIdByEmail,
  readContact,
  readDeal,
  updateContact,
  updateDeal,
  verifyStages,
  type HubSpotClient,
  type HubSpotFetch,
} from "./hubspot";

export const HUBSPOT_EVENT_TYPES = ["lead.created", "lead.assigned", "lead.feedback", "deal.stage_changed", "quote.updated", "quote.accepted", "payment.confirmed", "project.handoff_ready", "consent.changed"] as const;
/** Solo questi fatti portano in HubSpot una persona che non c'è ancora: gli altri aggiornano chi c'è già. */
const CREATING = ["lead.created", "quote.updated", "quote.accepted", "payment.confirmed"];
const STATE_KEY = "hubspot-sync";
const LOCK = "hubspot-sync";
const MAX_ATTEMPTS = 8;
const DAY = 86400_000;
/** Pronto da elaborare: una data passata, indipendente dallo scarto tra orologio del database e dell'app. */
const SUBITO = new Date(0);

export type HubSpotSyncState = { from: string; lastRunAt?: string; lastSuccessAt?: string; lastError?: string | null; blockedSince?: string | null; alertedAt?: string | null; missingProperties?: string[] };
type Lead = typeof leads.$inferSelect;
type Job = typeof hubspotSyncJobs.$inferSelect;
type Link = typeof hubspotLinks.$inferSelect;
type Ctx = { client: HubSpotClient; portal: string; available: Record<"contacts" | "deals", Set<string>>; now: Date };

/** Il record è stato eliminato in HubSpot da una persona: non si ricrea da soli. */
class RemovedInHubSpot extends HubSpotError {
  constructor(what: string) {
    super(410, `${what} eliminat${what.startsWith("Il") ? "o" : "a"} in HubSpot: Proemios non ricrea niente da solo. «Riprova» lo ricrea.`);
  }
}

export function hubSpotEnabled() {
  if (!process.env.HUBSPOT_ACCESS_TOKEN?.trim() || !authorizedPortalId()) return false;
  return process.env.VERCEL_ENV !== "preview" || process.env.HUBSPOT_SYNC_PREVIEW === "1";
}

export async function hubSpotSyncState(): Promise<HubSpotSyncState | null> {
  const [row] = await getDb().select().from(platformSettings).where(eq(platformSettings.key, STATE_KEY));
  const value = row?.value as (HubSpotSyncState & { after?: string | null }) | undefined;
  // `after`: formato precedente, con la posizione nel registro degli eventi.
  return value ? { ...value, from: value.from ?? value.after ?? new Date().toISOString() } : null;
}
async function saveState(state: HubSpotSyncState) {
  await getDb().insert(platformSettings).values({ key: STATE_KEY, value: state }).onConflictDoUpdate({ target: platformSettings.key, set: { value: state, updatedAt: new Date() } });
}

/** Errori da riprovare: limiti, errori del server, rete e tempi scaduti. */
const transient = (error: unknown) => !(error instanceof HubSpotError) || error.status === 429 || error.status >= 500;
/** Chiave revocata, permesso o configurazione mancante: gli eventi aspettano, non si consumano tentativi. */
const configuration = (error: unknown) => error instanceof HubSpotError && [401, 403, 412].includes(error.status);
const text = (error: unknown) => (error instanceof Error ? error.message : String(error)).slice(0, 300);

/** Un solo giro alla volta: il blocco si rinnova a ogni trattativa e scade da solo se il processo muore. */
export async function syncHubSpot(options: { limit?: number; budgetMs?: number; fetchImpl?: HubSpotFetch; now?: Date } = {}) {
  if (!hubSpotEnabled()) return { skipped: "HubSpot non configurato" };
  const owner = randomUUID();
  const until = () => new Date(Date.now() + 120_000);
  const locked = await getDb().insert(jobLocks).values({ job: LOCK, owner, lockedUntil: until() }).onConflictDoUpdate({ target: jobLocks.job, set: { owner, lockedUntil: until() }, where: lt(jobLocks.lockedUntil, new Date()) }).returning();
  if (!locked.length) return { skipped: "sincronizzazione già in corso" };
  const mine = and(eq(jobLocks.job, LOCK), eq(jobLocks.owner, owner));
  try {
    return await syncOnce(options, async () => (await getDb().update(jobLocks).set({ lockedUntil: until() }).where(mine).returning()).length > 0);
  } finally {
    await getDb().delete(jobLocks).where(mine);
  }
}

/** Porta gli eventi nuovi nella coda. Un evento registrato in ritardo entra comunque: conta la chiave, non l'ordine. */
async function enqueueEvents(from: Date) {
  const rows = await getDb().select({ e: crmEvents }).from(crmEvents).leftJoin(hubspotSyncJobs, eq(hubspotSyncJobs.key, sql`${crmEvents.id}::text`)).where(and(inArray(crmEvents.type, [...HUBSPOT_EVENT_TYPES]), gte(crmEvents.createdAt, from), isNull(hubspotSyncJobs.key))).orderBy(asc(crmEvents.createdAt)).limit(500);
  if (!rows.length) return;
  const leadIds = [...new Set(rows.map((r) => r.e.payload.leadId).filter((v): v is string => typeof v === "string"))];
  const known = new Map(leadIds.length ? (await getDb().select({ id: leads.id, dealId: leads.dealId }).from(leads).where(inArray(leads.id, leadIds))).map((l) => [l.id, l.dealId]) : []);
  await getDb().insert(hubspotSyncJobs).values(rows.map(({ e }) => {
    const leadId = typeof e.payload.leadId === "string" ? e.payload.leadId : null;
    const dealKey = (e.payload.dealId as string | null | undefined) ?? (leadId ? known.get(leadId) : null) ?? null;
    return { key: e.id, type: e.type, dealKey, leadId, payload: e.payload, createdAt: e.createdAt, nextAttemptAt: SUBITO, ...(dealKey ? {} : { status: "skipped", note: "Nessuna trattativa collegata.", finishedAt: new Date() }) };
  })).onConflictDoNothing();
}

async function syncOnce(options: { limit?: number; budgetMs?: number; fetchImpl?: HubSpotFetch; now?: Date }, stillMine: () => Promise<boolean>) {
  const now = options.now ?? new Date(), started = Date.now();
  const state: HubSpotSyncState = (await hubSpotSyncState()) ?? { from: process.env.HUBSPOT_SYNC_FROM?.trim() || now.toISOString() };
  state.lastRunAt = now.toISOString();
  await enqueueEvents(new Date(state.from));
  const due = await getDb().select({ dealKey: hubspotSyncJobs.dealKey }).from(hubspotSyncJobs).where(and(eq(hubspotSyncJobs.status, "pending"), lte(hubspotSyncJobs.nextAttemptAt, now))).groupBy(hubspotSyncJobs.dealKey).orderBy(sql`min(${hubspotSyncJobs.createdAt})`).limit(options.limit ?? 25);
  const count = { deals: due.length, synced: 0, incomplete: 0, failed: 0, retry: 0, skipped: 0 };
  if (!due.length) { await saveState(state); return count; }
  const ctx: Ctx = { client: createHubSpotClient(process.env.HUBSPOT_ACCESS_TOKEN!.trim(), options.fetchImpl), portal: authorizedPortalId()!, available: { contacts: new Set(), deals: new Set() }, now };
  try {
    await ctx.client.verifyPortal();
    await verifyStages(ctx.client);
    const properties = await ensureHubSpotProperties(ctx.client);
    ctx.available = properties.available;
    state.missingProperties = properties.missing;
  } catch (error) {
    return { ...count, waiting: due.length, blocked: await block(state, error, now) };
  }
  for (const [index, { dealKey }] of due.entries()) {
    if (Date.now() - started > (options.budgetMs ?? 40_000) || !(await stillMine())) return { ...count, waiting: due.length - index };
    const open = inArray(hubspotSyncJobs.status, ["pending", "failed", "incomplete"]);
    const jobs = await getDb().select().from(hubspotSyncJobs).where(and(eq(hubspotSyncJobs.dealKey, dealKey!), open)).orderBy(asc(hubspotSyncJobs.createdAt));
    const mine = and(inArray(hubspotSyncJobs.key, jobs.map((j) => j.key)), open);
    try {
      const result = await syncDeal(ctx, dealKey!, jobs);
      await getDb().update(hubspotSyncJobs).set({ status: result.status, note: result.note, attempts: 0, finishedAt: new Date() }).where(mine);
      count[result.status]++;
      Object.assign(state, { lastSuccessAt: new Date().toISOString(), lastError: null, blockedSince: null });
    } catch (error) {
      if (configuration(error)) return { ...count, waiting: due.length - index, blocked: await block(state, error, now) };
      const attempts = Math.max(...jobs.map((j) => j.attempts)) + 1;
      const again = transient(error) && attempts < MAX_ATTEMPTS;
      state.lastError = text(error);
      const pending = and(mine, eq(hubspotSyncJobs.status, "pending"));
      await getDb().update(hubspotSyncJobs).set(again ? { attempts, note: text(error), nextAttemptAt: new Date(now.getTime() + retryDelaySeconds(attempts) * 1000) } : { status: "failed", attempts, note: text(error), finishedAt: new Date() }).where(pending);
      count[again ? "retry" : "failed"]++;
      if (!again) await alert(`deal:${dealKey}:${now.getTime()}`, `Una trattativa non arriva in HubSpot: ${text(error)}`);
    }
  }
  await saveState(state);
  return count;
}

/** HubSpot non raggiungibile o non pronto: tutto resta in coda. Si avvisa subito se serve una persona, dopo un'ora se è un'interruzione; al massimo una volta al giorno. */
async function block(state: HubSpotSyncState, error: unknown, now: Date) {
  state.lastError = text(error);
  state.blockedSince ??= now.toISOString();
  const urgent = !transient(error) || now.getTime() - Date.parse(state.blockedSince) > 3600_000;
  if (urgent && (!state.alertedAt || now.getTime() - Date.parse(state.alertedAt) > DAY)) {
    state.alertedAt = now.toISOString();
    await alert(`blocked:${now.toISOString()}`, `La sincronizzazione con HubSpot è ferma: ${state.lastError} Le richieste restano in Proemios e partiranno appena si risolve.`);
  }
  await saveState(state);
  return state.lastError;
}
/** Avvisa gli amministratori dei collegamenti e, se indicato, chi segue la trattativa. */
async function alert(key: string, body: string, sellerId?: string | null, leadId?: string | null) {
  const rows = await getDb().select().from(memberships).where(eq(memberships.active, true));
  const admins = [...new Set(rows.map((r) => r.userId))].filter((id) => can(effectiveGrants(rows.filter((r) => r.userId === id)), "integrations.manage"));
  await getDb().transaction(async (tx) => {
    for (const id of new Set([...admins, ...(sellerId ? [sellerId] : [])]))
      await notify(tx, id, "hubspot_problem", { key, title: "HubSpot: dato da controllare", body, href: leadId ? `/spazio?lead=${leadId}` : "/spazio?tab=crm-settings" });
  });
}

// ── Collegamenti permanenti ────────────────────────────────────────────────
async function readLink(ctx: Ctx, kind: Link["kind"], localKey: string) {
  const [row] = await getDb().select().from(hubspotLinks).where(and(eq(hubspotLinks.portalId, ctx.portal), eq(hubspotLinks.kind, kind), eq(hubspotLinks.localKey, localKey)));
  return row ?? null;
}
async function saveLink(ctx: Ctx, kind: Link["kind"], localKey: string, values: Partial<Omit<Link, "portalId" | "kind" | "localKey">> & { hubspotId: string }) {
  const set = { ...values, updatedAt: new Date() };
  await getDb().insert(hubspotLinks).values({ portalId: ctx.portal, kind, localKey, ...set }).onConflictDoUpdate({ target: [hubspotLinks.portalId, hubspotLinks.kind, hubspotLinks.localKey], set });
}

// ── Contatto ───────────────────────────────────────────────────────────────
function splitName(full: string) {
  const parts = full.trim().split(/\s+/);
  return { firstname: parts[0] ?? "", lastname: parts.slice(1).join(" ") };
}
/**
 * Permessi letti dal registro al momento dell'invio, mai dal contenuto
 * dell'evento: un evento vecchio non può riportare in HubSpot un consenso
 * che nel frattempo è stato revocato.
 */
async function consentProps(lead: Lead) {
  const state = await consentState(lead.email);
  const yes = (v: boolean) => (v ? "sì" : "no");
  const promo = (c: "email" | "whatsapp") => (promotionalAllowed(state, c) ? "sì" : state.marketing[c] === "revoked" || state.marketing[c] === "opposed" ? "revocato" : "no");
  const preferred = lead.contactPreferences?.preferred;
  return {
    proemios_stato_consensi: [
      ...(state.doNotContact ? ["NON CONTATTARE"] : []),
      CONSENT_LABELS[state.label],
      `promozioni via email: ${promo("email")}`,
      `promozioni su WhatsApp: ${promo("whatsapp")}`,
      `ricontatto telefonico sulla richiesta: ${yes(requestContactAllowed(state, "phone"))}`,
      ...(state.opposed ? ["opposizione alle promozioni"] : []),
      ...(preferred ? [`preferisce: ${{ email: "email", phone: "telefono", whatsapp: "WhatsApp" }[preferred]}`] : []),
      ...(state.lastChangeAt ? [`aggiornato: ${String(state.lastChangeAt).slice(0, 10)}`] : []),
    ].join(" · "),
  };
}
/** Contatto collegato: si ritrova per id, poi per email. Nome e telefono si completano solo se mancano; i permessi sono sempre quelli di Proemios. */
async function syncContact(ctx: Ctx, lead: Lead, contactKey: string, create: boolean, recreate: boolean) {
  const email = lead.email.toLowerCase();
  const link = await readLink(ctx, "contact", contactKey);
  let remote = link ? await readContact(ctx.client, { id: link.hubspotId }) : null;
  if (link && !remote && !recreate) throw new RemovedInHubSpot("Il contatto è stato");
  remote ??= await readContact(ctx.client, { email });
  const consents = await consentProps(lead);
  const names = { ...splitName(lead.nome), phone: lead.telefono };
  if (!remote) {
    if (!create) return null;
    const id = await createContact(ctx.client, email, onlyAvailable({ ...names, ...consents }, ctx.available.contacts));
    await saveLink(ctx, "contact", contactKey, { hubspotId: id, syncedAt: new Date(), checkedAt: new Date() });
    return id;
  }
  const missing = Object.fromEntries(Object.entries(names).filter(([k]) => !remote.properties[k]));
  const changes = Object.fromEntries(Object.entries(onlyAvailable({ ...missing, ...consents }, ctx.available.contacts)).filter(([k, v]) => remote.properties[k] !== v));
  if (Object.keys(changes).length) {
    await updateContact(ctx.client, remote.id, changes);
    const after = await readContact(ctx.client, { id: remote.id });
    if (after?.properties.proemios_stato_consensi !== consents.proemios_stato_consensi) throw new HubSpotError(502, "HubSpot non ha confermato i permessi di contatto: si riprova.");
  }
  await saveLink(ctx, "contact", contactKey, { hubspotId: remote.id, syncedAt: new Date(), checkedAt: new Date() });
  return remote.id;
}

// ── Trattativa ─────────────────────────────────────────────────────────────
/** Riepilogo per chi vende: cosa chiede e quanto vale. Il dettaglio resta in Proemios, dietro accesso. */
function requestSummary(lead: Lead, quote: { input: unknown; requestDetails: unknown } | null, total: number | null, feedback: string | null) {
  const input = (quote?.input ?? {}) as { projectType?: string; singleService?: string; requestedServices?: string[]; wordCount?: number; urgency?: string };
  const request = (quote?.requestDetails ?? null) as QuoteRequestDetails | null;
  return ([
    ["Progetto", input.projectType],
    ["Servizi", input.singleService ?? input.requestedServices?.join(", ")],
    ["Lunghezza", input.wordCount ? describeLength(estimateFromWords(input.wordCount)) : null],
    ["Tempi", input.urgency],
    ["Preventivo (IVA esclusa)", total != null ? euroCents(Math.round(total * 100)) : null],
    ["Servizi aggiuntivi", request?.extrasSummary.lines.map((l) => `${l.name} (${l.amountCents === null ? "su preventivo" : euroCents(l.amountCents)})`).join(", ")],
    ["Genere", request?.genre ? GENRES[request.genre] : null],
    ["Lavorazione", request ? PROCESSING[request.processing] : null],
    ["Percorso", request ? JOURNEY_LABELS[request.journey] : null],
    ["Budget indicato", request?.budget ? BUDGET_LABELS[request.budget] : null],
    ["Vorrebbe partire", request?.timing ? TIMING_LABELS[request.timing] : null],
    ["Origine", lead.sourceKind ?? lead.fonte],
    ["Motivo indicato dal cliente", feedback],
  ] as Array<[string, string | null | undefined]>).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
}
function nextStep(lead: Lead, quote: { requestDetails: unknown } | null) {
  if (lead.nextAction) return lead.nextAction;
  const journey = (quote?.requestDetails as QuoteRequestDetails | null)?.journey;
  if (journey === "consultation") return "Fissare il colloquio di approfondimento";
  if (journey === "direct") return "Verificare la fattibilità e inviare la proposta da confermare, senza videocall";
  return "Qualificare: capire progetto, tempi e budget";
}

/** Stato attuale della trattativa in Proemios, come dovrebbe apparire in HubSpot. `null` = Proemios non ha niente da imporre. */
async function desiredDeal(ctx: Ctx, dealKey: string) {
  const db = getDb(), cfg = hubSpotConfig();
  const [deal] = await db.select().from(crmDeals).where(eq(crmDeals.id, dealKey));
  if (!deal) return null;
  const facts = await dealFacts(db, [deal.id]);
  const { stage, status, quoteId } = dealStage(deal, await pipelineFor(deal.pipelineKey), facts);
  const current = facts.quotes.find((q) => q.quote.id === quoteId) ?? null;
  const requests = await db.select().from(leads).where(or(eq(leads.dealId, deal.id), ...(deal.originLeadId ? [eq(leads.id, deal.originLeadId)] : []))).orderBy(desc(leads.createdAt));
  const lead = requests.find((l) => l.id === current?.quote.leadId) ?? requests[0];
  if (!lead) return null;
  const [contact] = await db.select().from(crmContacts).where(eq(crmContacts.id, deal.contactId));
  // Contatto anonimizzato in Proemios: niente di suo deve ripartire verso HubSpot.
  if (lead.email.endsWith("@anonimizzato.invalid") || contact?.email.endsWith("@anonimizzato.invalid")) return null;
  const details = (current?.quote.requestDetails ?? null) as QuoteRequestDetails | null;
  const pkg = ((current?.quote.pacchettiGenerati as QuotePackage[] | null) ?? []).find((p) => p.tier === current?.record.selectedTier) ?? null;
  const total = pkg ? pkg.total : current?.quote.prezzoTotale == null ? null : details ? (details.totals.baseCents + details.totals.extrasCents) / 100 : current.quote.prezzoTotale;
  const paid = facts.orders.filter((o) => o.quoteId === quoteId && PAID_STATUSES.includes(o.status));
  const [project] = quoteId ? await db.select({ opsStatus: projects.opsStatus }).from(projects).where(eq(projects.quoteId, quoteId)) : [];
  const { OPS_LABELS } = await import("./crm-handoff");
  const reason = status !== "lost" ? null : stage === "unreachable" ? "Non contattabile" : (await lossReasons()).reasons.find((r) => r.key === deal.lostReasonKey)?.label ?? "Chiusa in Proemios";
  const [feedback] = await db.select({ payload: hubspotSyncJobs.payload }).from(hubspotSyncJobs).where(and(eq(hubspotSyncJobs.dealKey, dealKey), eq(hubspotSyncJobs.type, "lead.feedback"))).orderBy(desc(hubspotSyncJobs.createdAt)).limit(1);
  const summary = requestSummary(lead, current?.quote ?? null, total, typeof feedback?.payload.reason === "string" ? feedback.payload.reason : null);
  const [seller] = deal.ownerId ? await db.select({ name: user.name, email: user.email }).from(user).where(eq(user.id, deal.ownerId)) : [];
  const mapped = await mappedOwnerId(deal.ownerId);
  const fallback = mapped ? null : await ownerIdByEmail(ctx.client, cfg.salesOwnerEmail);
  // Senza collegamento verificato vale il responsabile predefinito solo se è la stessa persona o se nessuno segue la trattativa.
  const samePerson = seller?.email.toLowerCase() === cfg.salesOwnerEmail?.toLowerCase();
  const won = status === "won", lost = status === "lost";
  const stageId = won ? cfg.wonStage : lost ? cfg.lostStage : ({ received: cfg.leadStage, quote_in_progress: cfg.leadStage, quote_ready: cfg.readyStage, quote_sent: cfg.sentStage, accepted: cfg.acceptedStage, checkout_started: cfg.acceptedStage, payment_failed: cfg.acceptedStage } as Record<string, string>)[stage] ?? null;
  return {
    deal, lead, contactKey: contact?.id ?? deal.contactId, summary, seller, closed: won || lost,
    /** Prezzo di una proposta vera: non è più una stima e deve coincidere. */
    firm: Boolean(current && ["offer", "accepted"].includes(current.record.commercialState)),
    unmapped: Boolean(deal.ownerId && !mapped && !(samePerson && fallback)),
    fallbackOwner: fallback,
    closing: { closedate: (deal.closedAt ?? ctx.now).toISOString(), ...(reason ? { closed_lost_reason: reason } : {}) },
    fields: {
      proemios_deal_id: deal.id,
      proemios_stato: [PIPELINE_LABELS[stage as PipelineState] ?? stage, reason, paid.length ? (paid.length === 1 && paid[0]!.kind === "deposit" ? "acconto incassato" : `${paid.length} pagamenti incassati`) : null, pkg?.name, project ? `produzione: ${(OPS_LABELS as Record<string, string>)[project.opsStatus] ?? project.opsStatus}` : null].filter(Boolean).join(" · "),
      dealstage: stageId,
      amount: total != null ? total.toFixed(2) : null,
      hubspot_owner_id: mapped ?? (samePerson ? fallback : null),
      description: [...summary, `Dettaglio in Proemios (serve l'accesso): ${appOrigin()}/spazio?lead=${lead.id}`].join("\n"),
      hs_next_step: won || lost ? null : nextStep(lead, current?.quote ?? null),
      hs_priority: lead.leadScoreDetail?.band ?? null,
    } as Record<string, string | null>,
  };
}
type Desired = NonNullable<Awaited<ReturnType<typeof desiredDeal>>>;

const same = (field: string, a: string | null | undefined, b: string | null | undefined) => (field === "amount" && a && b ? Number(a) === Number(b) : (a ?? "").trim() === (b ?? "").trim());
/** Fatti di Proemios che cambiano ogni campo condiviso: danno la data da confrontare con quella di HubSpot. */
const CHANGED_BY: Record<string, string[]> = {
  dealstage: ["lead.created", "deal.stage_changed", "quote.updated", "quote.accepted", "payment.confirmed"],
  amount: ["lead.created", "quote.updated", "quote.accepted", "payment.confirmed"],
  hubspot_owner_id: ["lead.created", "lead.assigned"],
};
const FIELD_LABELS: Record<string, string> = { dealstage: "Fase", amount: "Importo", hubspot_owner_id: "Responsabile" };

/** Confronto a tre: valore di Proemios, ultimo scritto da Proemios, valore attuale di HubSpot. */
async function compare(ctx: Ctx, want: Desired, link: Pick<Link, "sent">, remote: NonNullable<Awaited<ReturnType<typeof readDeal>>>) {
  const cfg = hubSpotConfig();
  const write: Record<string, string> = {}, sent = { ...link.sent };
  const discrepancies: HubSpotDiscrepancy[] = [];
  const history = await getDb().select({ type: hubspotSyncJobs.type, at: hubspotSyncJobs.createdAt }).from(hubspotSyncJobs).where(eq(hubspotSyncJobs.dealKey, want.deal.id));
  const closes = (stage: string | null | undefined) => stage === cfg.wonStage || stage === cfg.lostStage;
  for (const [field, target] of Object.entries(want.fields)) {
    const now = remote.properties[field] ?? null;
    // Negoziazione e recupero non hanno una fase loro in HubSpot, ma la trattativa lì deve restare aperta.
    const value = target ?? (field === "dealstage" && closes(now) ? cfg.sentStage : null);
    if (value === null || !ctx.available.deals.has(field)) continue;
    if (same(field, now, value)) { sent[field] = value; continue; }
    const untouched = !now || same(field, now, link.sent[field]);
    if (field.startsWith("proemios_") || untouched) { write[field] = value; continue; }
    // Da qui in poi in HubSpot c'è un valore scritto da una persona.
    const shared = CHANGED_BY[field];
    if (!shared) continue;
    const ours = Math.max(0, ...history.filter((h) => shared.includes(h.type)).map((h) => h.at.getTime()));
    const theirs = Date.parse(remote.propertiesWithHistory?.[field]?.[0]?.timestamp ?? "") || Infinity;
    if (!same(field, value, link.sent[field]) && ours > theirs) { write[field] = value; continue; }
    sent[field] = value;
    const free = field === "dealstage" ? !want.closed && !closes(now) : field === "amount" ? !want.firm : false;
    if (!free) discrepancies.push({ field, proemios: value, hubspot: now, at: ctx.now.toISOString(), message: `${FIELD_LABELS[field]}: in HubSpot c'è un valore diverso e più recente di quello di Proemios. Non è stato sovrascritto: correggi in Proemios, oppure riporta il valore di Proemios.` });
  }
  if (want.unmapped) discrepancies.push({ field: "hubspot_owner_id", proemios: want.seller?.name ?? "", hubspot: remote.properties.hubspot_owner_id ?? "", at: ctx.now.toISOString(), message: `Responsabile: ${want.seller?.name ?? "chi segue la trattativa"} non è collegato a un responsabile HubSpot.` });
  if (write.dealstage && want.closed) Object.assign(write, onlyAvailable(want.closing, ctx.available.deals));
  return { write, sent, discrepancies };
}

/** Allinea una trattativa. Ripeterla non cambia niente: tutto parte dallo stato attuale dei due sistemi. */
async function syncDeal(ctx: Ctx, dealKey: string, jobs: Job[]): Promise<{ status: "synced" | "incomplete" | "skipped"; note: string | null }> {
  const cfg = hubSpotConfig();
  const want = await desiredDeal(ctx, dealKey);
  if (!want) return { status: "skipped", note: "Trattativa non più presente in Proemios." };
  const recreate = jobs.some((j) => j.payload.recreate === true);
  let link = await readLink(ctx, "deal", dealKey);
  const [born] = link ? [true] : await getDb().select({ key: hubspotSyncJobs.key }).from(hubspotSyncJobs).where(and(eq(hubspotSyncJobs.dealKey, dealKey), inArray(hubspotSyncJobs.type, CREATING))).limit(1);
  const contactId = await syncContact(ctx, want.lead, want.contactKey, Boolean(born), recreate);
  if (!contactId || !born) return { status: "skipped", note: contactId ? null : "La persona non è in HubSpot: niente da aggiornare." };

  let remote = link ? await readDeal(ctx.client, link.hubspotId, ctx.available.deals) : null;
  if (link && !remote && !recreate) throw new RemovedInHubSpot("La trattativa è stata");
  if (!remote) {
    // Un tentativo interrotto può averla già creata: si cerca prima tra quelle del contatto, poi per id Proemios.
    const { linked, open } = await findContactDeals(ctx.client, contactId, cfg.pipeline, dealKey);
    const found = linked ?? (await findDealByKey(ctx.client, dealKey));
    if (found ?? open) {
      const id = (found ?? open)!;
      if (found && !linked) await linkDealContact(ctx.client, id, contactId);
      remote = await readDeal(ctx.client, id, ctx.available.deals);
      if (!remote) throw new HubSpotError(502, "HubSpot: trattativa trovata ma non leggibile.");
      // Aperta dal commerciale: i suoi valori non sono «vecchi valori di Proemios». Solo una chiusura di Proemios la muove.
      const known = found ? {} : Object.fromEntries(Object.entries(want.fields).filter(([k, v]) => v !== null && !k.startsWith("proemios_"))) as Record<string, string>;
      if (want.closed && remote.properties.dealstage) known.dealstage = remote.properties.dealstage;
      link = { ...(link ?? ({} as Link)), hubspotId: id, sent: known, adopted: !found };
    } else {
      const props = onlyAvailable({ ...want.fields, dealname: `Proemios · ${want.deal.title}`.slice(0, 250), pipeline: cfg.pipeline, dealstage: want.fields.dealstage ?? cfg.leadStage, hubspot_owner_id: want.fields.hubspot_owner_id ?? want.fallbackOwner, ...(want.closed ? want.closing : {}) }, ctx.available.deals);
      const id = await createDeal(ctx.client, props, contactId);
      link = { ...(link ?? ({} as Link)), hubspotId: id, sent: props, adopted: false };
      remote = await readDeal(ctx.client, id, ctx.available.deals);
      if (!remote) throw new HubSpotError(502, "HubSpot non ha confermato la nuova trattativa: si riprova.");
    }
    await saveLink(ctx, "deal", dealKey, { hubspotId: link.hubspotId, sent: link.sent, adopted: link.adopted, discrepancies: [] });
  }
  const before = await readLink(ctx, "deal", dealKey);
  const { write, sent, discrepancies } = await compare(ctx, want, before!, remote);
  if (Object.keys(write).length) {
    await updateDeal(ctx.client, remote.id, write);
    // Non basta che HubSpot risponda «ok»: si rilegge e si controlla ogni informazione obbligatoria.
    const after = await readDeal(ctx.client, remote.id, ctx.available.deals);
    const lost = Object.keys(write).filter((f) => (f.startsWith("proemios_") || CHANGED_BY[f]) && !same(f, after?.properties[f], write[f]));
    if (lost.length) throw new HubSpotError(502, `HubSpot non ha confermato: ${lost.map((f) => FIELD_LABELS[f] ?? f).join(", ")}. Si riprova.`);
    Object.assign(sent, write);
  }
  for (const job of jobs.filter((j) => j.type === "lead.created")) {
    const [request] = job.leadId && job.leadId !== want.lead.id ? await getDb().select().from(leads).where(eq(leads.id, job.leadId)) : [want.lead];
    if (request) await ensureDealTask(ctx.client, remote.id, contactId, want.fields.hubspot_owner_id ?? want.fallbackOwner, { subject: `Primo contatto: ${request.nome}`, body: `Nuova richiesta da ${String(job.payload.source ?? request.sourceKind ?? request.fonte)}. ${want.summary.join(". ")}. La proposta con prezzo si prepara in Proemios.`, marker: `[richiesta ${request.id}]` }, 4, ctx.now);
  }
  const fresh = discrepancies.filter((d) => !before!.discrepancies.some((b) => b.field === d.field && b.hubspot === d.hubspot && b.proemios === d.proemios));
  await saveLink(ctx, "deal", dealKey, { hubspotId: remote.id, sent, discrepancies, checkedAt: new Date(), ...(discrepancies.length ? {} : { syncedAt: new Date() }) });
  if (fresh.length) await alert(`diff:${dealKey}:${ctx.now.getTime()}`, `${want.deal.title}. ${fresh.map((d) => d.message).join(" ")}`, want.deal.ownerId, want.lead.id);
  return discrepancies.length ? { status: "incomplete", note: discrepancies.map((d) => d.message).join(" ").slice(0, 500) } : { status: "synced", note: null };
}

// ── Riconciliazione ────────────────────────────────────────────────────────
async function enqueueCheck(dealKeys: string[], payload: Record<string, unknown> = {}) {
  for (const dealKey of dealKeys)
    await getDb().insert(hubspotSyncJobs).values({ key: `check:${dealKey}`, type: "check", dealKey, payload, nextAttemptAt: SUBITO }).onConflictDoUpdate({ target: hubspotSyncJobs.key, set: { status: "pending", attempts: 0, nextAttemptAt: SUBITO, payload, note: null, finishedAt: null } });
}
/**
 * Ogni giorno si rilegge ogni trattativa aperta o chiusa da meno di 30 giorni,
 * anche senza eventi nuovi. Quelle ferme per un errore definitivo aspettano una persona.
 * shortcut: una lettura per trattativa, passare a deals/batch/read oltre qualche centinaio di trattative aperte.
 */
export async function reconcileHubSpot(now = new Date()) {
  if (!hubSpotEnabled()) return 0;
  const stuck = getDb().select({ k: hubspotSyncJobs.dealKey }).from(hubspotSyncJobs).where(and(eq(hubspotSyncJobs.status, "failed"), lt(hubspotSyncJobs.attempts, MAX_ATTEMPTS)));
  const rows = await getDb().select({ id: crmDeals.id }).from(crmDeals).innerJoin(hubspotLinks, and(eq(hubspotLinks.localKey, sql`${crmDeals.id}::text`), eq(hubspotLinks.kind, "deal"), eq(hubspotLinks.portalId, authorizedPortalId()!))).where(and(or(isNull(crmDeals.closedAt), gte(crmDeals.closedAt, new Date(now.getTime() - 30 * DAY))), sql`${crmDeals.id}::text not in (${stuck})`));
  const retry = await getDb().selectDistinct({ id: hubspotSyncJobs.dealKey }).from(hubspotSyncJobs).where(and(eq(hubspotSyncJobs.status, "failed"), gte(hubspotSyncJobs.attempts, MAX_ATTEMPTS)));
  const keys = [...new Set([...rows, ...retry].map((r) => r.id!))];
  await enqueueCheck(keys);
  return keys.length;
}

/** Stato per la diagnostica e per il pannello: quante trattative sono allineate e quali no. */
export async function hubSpotOverview() {
  const db = getDb(), portal = authorizedPortalId() ?? "";
  const jobs = await db.select({ status: hubspotSyncJobs.status, n: sql<number>`count(distinct ${hubspotSyncJobs.dealKey})::int` }).from(hubspotSyncJobs).groupBy(hubspotSyncJobs.status);
  const problems = await db.select({ key: hubspotSyncJobs.dealKey, status: hubspotSyncJobs.status, attempts: hubspotSyncJobs.attempts, note: hubspotSyncJobs.note, nextAttemptAt: hubspotSyncJobs.nextAttemptAt, title: crmDeals.title }).from(hubspotSyncJobs).innerJoin(crmDeals, eq(sql`${crmDeals.id}::text`, hubspotSyncJobs.dealKey)).where(or(inArray(hubspotSyncJobs.status, ["failed", "incomplete"]), and(eq(hubspotSyncJobs.status, "pending"), ne(hubspotSyncJobs.attempts, 0)))).orderBy(desc(hubspotSyncJobs.createdAt)).limit(200);
  const links = await db.select().from(hubspotLinks).where(and(eq(hubspotLinks.portalId, portal), eq(hubspotLinks.kind, "deal")));
  const seen = new Set<string>();
  return {
    enabled: hubSpotEnabled(),
    portal: portal || null,
    counts: Object.fromEntries(jobs.map((j) => [j.status, j.n])) as Record<string, number>,
    linked: links.length,
    aligned: links.filter((l) => l.syncedAt && !l.discrepancies.length).length,
    problems: problems.filter((p) => !seen.has(p.key!) && seen.add(p.key!)).map((p) => {
      const link = links.find((l) => l.localKey === p.key);
      return { dealId: p.key!, title: p.title, status: p.status, attempts: p.attempts, note: p.note, nextAttemptAt: p.status === "pending" ? p.nextAttemptAt : null, hubspotId: link?.hubspotId ?? null, syncedAt: link?.syncedAt ?? null, discrepancies: link?.discrepancies ?? [] };
    }),
  };
}
/** Pannello di riconciliazione, solo per chi gestisce i collegamenti esterni. */
export async function hubSpotSyncRoute(request: Request, actor: Actor) {
  demand(actor, "integrations.manage");
  if (request.method === "GET") return json({ ...(await hubSpotOverview()), state: await hubSpotSyncState() });
  if (request.method !== "POST") throw notFound();
  const body = await readBody(request, z.discriminatedUnion("action", [
    z.object({ action: z.literal("reconcile") }).strict(),
    z.object({ action: z.literal("retry"), dealId: z.string().uuid() }).strict(),
    z.object({ action: z.literal("use_proemios"), dealId: z.string().uuid(), field: z.enum(["dealstage", "amount", "hubspot_owner_id"]) }).strict(),
  ]));
  if (body.action === "reconcile") await reconcileHubSpot();
  else {
    const [link] = await getDb().select().from(hubspotLinks).where(and(eq(hubspotLinks.portalId, authorizedPortalId() ?? ""), eq(hubspotLinks.kind, "deal"), eq(hubspotLinks.localKey, body.dealId)));
    if (body.action === "use_proemios") {
      const found = link?.discrepancies.find((d) => d.field === body.field);
      if (!found) throw notFound();
      // Il valore di HubSpot è stato visto da una persona: ora conta come «precedente» e Proemios può sostituirlo.
      await getDb().update(hubspotLinks).set({ sent: { ...link!.sent, [body.field]: found.hubspot }, updatedAt: new Date() }).where(and(eq(hubspotLinks.portalId, link!.portalId), eq(hubspotLinks.kind, "deal"), eq(hubspotLinks.localKey, body.dealId)));
    }
    await enqueueCheck([body.dealId], body.action === "retry" ? { recreate: true } : {});
  }
  await audit(actor, `hubspot.${body.action}`, "deal", "dealId" in body ? body.dealId : "all", "field" in body ? { field: body.field } : {});
  return json({ ok: true, result: await syncHubSpot() });
}
