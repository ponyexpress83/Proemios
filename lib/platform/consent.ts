import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { getDb } from "@/db";
import { leads, type ContactPreferences } from "@/db/schema";
import { consentRecords, leadActivities } from "@/db/platform-schema";
import { CONSENT_TEXTS, CONSENT_TEXT_VERSION, NOTICE_VERSION, type ConsentTextKey } from "@/config/consent-texts";
import { appOrigin } from "./config";
import { emitEvent, type Tx } from "./crm-relations";
import { syncBrevoContact } from "./brevo";
import { afterResponse } from "./http";

/**
 * Registro dei consensi e delle scelte di contatto.
 *
 * - Ogni scelta è una riga nuova (mai aggiornata): concessione, rifiuto,
 *   revoca, opposizione, con finalità, canale, versione dell'informativa e
 *   del testo mostrato, provenienza e data.
 * - Lo stato vale per persona (email): una revoca data su una richiesta vale
 *   per tutte le richieste della stessa persona.
 * - Vince la riga più recente; a parità vince la scelta più restrittiva.
 *   Una revoca non viene mai sovrascritta da dati precedenti.
 * - Prima del registro (richieste vecchie) valgono le colonne del contatto,
 *   lette nel modo più prudente.
 */
export const CONSENT_PURPOSES = ["contact_request", "marketing", "profiling", "cookies_analytics", "cookies_ads"] as const;
export const CONSENT_CHANNELS = ["email", "whatsapp", "phone", "sms", "web", "all"] as const;
export const CONSENT_STATUSES = ["granted", "declined", "revoked", "opposed"] as const;
export type ConsentPurpose = (typeof CONSENT_PURPOSES)[number];
export type ConsentChannel = (typeof CONSENT_CHANNELS)[number];
export type ConsentStatus = (typeof CONSENT_STATUSES)[number];
export type ContactChannel = "email" | "whatsapp" | "phone" | "sms";
const CONTACT_CHANNELS: ContactChannel[] = ["email", "whatsapp", "phone", "sms"];

type RecordRow = Pick<typeof consentRecords.$inferSelect, "purpose" | "channel" | "status" | "source" | "createdAt">;
type LeadRow = Pick<typeof leads.$inferSelect, "consensoMarketing" | "marketingConsentAt" | "marketingRevokedAt" | "contactPreferences">;
export type ChannelState = ConsentStatus | "unknown";
export type ConsentState = {
  /** Comunicazioni promozionali per canale. Solo «granted» permette un invio. */
  marketing: Record<ContactChannel, ChannelState>;
  /** Contatto relativo alla richiesta (non promozionale) per canale. */
  request: Record<ContactChannel, boolean>;
  /** Opposizione a qualsiasi comunicazione promozionale. */
  opposed: boolean;
  /** La persona ha chiesto di non essere più contattata, nemmeno sulla richiesta. */
  doNotContact: boolean;
  profiling: ChannelState;
  /** Sintesi per la dashboard. */
  label: "non_contattare" | "revocato" | "marketing" | "solo_richiesta";
  lastChangeAt: string | null;
};
const RESTRICTIVE: Record<ConsentStatus, number> = { opposed: 3, revoked: 2, declined: 1, granted: 0 };
function latest(records: RecordRow[], purpose: ConsentPurpose, channel: ContactChannel | "web"): RecordRow | undefined {
  let best: RecordRow | undefined;
  for (const r of records) {
    if (r.purpose !== purpose || (r.channel !== channel && r.channel !== "all")) continue;
    if (!best) { best = r; continue; }
    const diff = r.createdAt.getTime() - best.createdAt.getTime();
    if (diff > 0 || (diff === 0 && RESTRICTIVE[r.status as ConsentStatus] > RESTRICTIVE[best.status as ConsentStatus])) best = r;
  }
  return best;
}
/** Funzione pura: stato dei permessi da registro e, in mancanza, dalle colonne dei contatti. */
export function computeConsentState(records: RecordRow[], leadRows: LeadRow[]): ConsentState {
  const legacyRevokedAt = Math.max(0, ...leadRows.map((l) => l.marketingRevokedAt?.getTime() ?? 0));
  const legacyGrantAt = Math.max(0, ...leadRows.filter((l) => l.consensoMarketing).map((l) => l.marketingConsentAt?.getTime() ?? 1));
  const legacyMarketing: ChannelState = legacyRevokedAt && legacyRevokedAt >= legacyGrantAt ? "revoked" : legacyGrantAt ? "granted" : "unknown";
  const prefs = leadRows.map((l) => l.contactPreferences).filter((p): p is ContactPreferences => Boolean(p));
  const marketing = {} as Record<ContactChannel, ChannelState>;
  for (const channel of CONTACT_CHANNELS) {
    const row = latest(records, "marketing", channel);
    marketing[channel] = row ? (row.status as ConsentStatus) : channel === "email" ? legacyMarketing : "unknown";
  }
  const opposedRow = records.filter((r) => r.purpose === "marketing" && r.status === "opposed").sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
  const opposed = Boolean(opposedRow && !records.some((r) => r.purpose === "marketing" && r.status === "granted" && r.createdAt > opposedRow.createdAt));
  const stopAll = latest(records.filter((r) => r.channel === "all"), "contact_request", "email");
  const doNotContact = Boolean(stopAll && (stopAll.status === "revoked" || stopAll.status === "opposed"));
  const request = {} as Record<ContactChannel, boolean>;
  for (const channel of CONTACT_CHANNELS) {
    const row = latest(records, "contact_request", channel);
    if (doNotContact || (row && row.status !== "granted")) { request[channel] = false; continue; }
    if (row) { request[channel] = true; continue; }
    // Email: chi fa una richiesta riceve la risposta per email, salvo canale escluso (es. rimbalzo).
    if (channel === "email") request.email = !prefs.some((p) => p.email === false);
    else request[channel] = prefs.some((p) => p[channel] === true);
  }
  const profilingRow = latest(records, "profiling", "web");
  const anyGranted = !opposed && CONTACT_CHANNELS.some((c) => marketing[c] === "granted");
  const anyRevoked = opposed || CONTACT_CHANNELS.some((c) => marketing[c] === "revoked" || marketing[c] === "opposed");
  const last = records.reduce<Date | null>((acc, r) => (!acc || r.createdAt > acc ? r.createdAt : acc), null);
  return {
    marketing: opposed ? { email: "opposed", whatsapp: "opposed", phone: "opposed", sms: "opposed" } : marketing,
    request,
    opposed,
    doNotContact,
    profiling: profilingRow ? (profilingRow.status as ConsentStatus) : "unknown",
    label: doNotContact ? "non_contattare" : anyGranted ? "marketing" : anyRevoked ? "revocato" : "solo_richiesta",
    lastChangeAt: last?.toISOString() ?? null,
  };
}
/** Un messaggio promozionale si può mandare solo con consenso esplicito, non revocato, sul canale usato. */
export function promotionalAllowed(state: ConsentState, channel: ContactChannel): boolean {
  return !state.doNotContact && !state.opposed && state.marketing[channel] === "granted";
}
/** Un messaggio relativo alla richiesta (non promozionale) sul canale indicato. */
export function requestContactAllowed(state: ConsentState, channel: ContactChannel): boolean {
  return !state.doNotContact && state.request[channel];
}
export const CONSENT_LABELS: Record<ConsentState["label"], string> = {
  non_contattare: "Non contattare",
  revocato: "Consenso promozionale revocato",
  marketing: "Promozioni autorizzate",
  solo_richiesta: "Solo contatti sulla richiesta",
};

type Reader = Pick<ReturnType<typeof getDb>, "select">;
export async function consentStates(emails: string[], db: Reader = getDb()): Promise<Map<string, ConsentState>> {
  const list = [...new Set(emails.map((e) => e.toLowerCase()))];
  const out = new Map<string, ConsentState>();
  if (!list.length) return out;
  const [records, rows] = await Promise.all([
    db.select({ email: consentRecords.email, purpose: consentRecords.purpose, channel: consentRecords.channel, status: consentRecords.status, source: consentRecords.source, createdAt: consentRecords.createdAt }).from(consentRecords).where(inArray(consentRecords.email, list)),
    db.select({ email: leads.email, consensoMarketing: leads.consensoMarketing, marketingConsentAt: leads.marketingConsentAt, marketingRevokedAt: leads.marketingRevokedAt, contactPreferences: leads.contactPreferences }).from(leads).where(inArray(sql`lower(${leads.email})`, list)),
  ]);
  for (const email of list) out.set(email, computeConsentState(records.filter((r) => r.email === email), rows.filter((r) => r.email.toLowerCase() === email)));
  return out;
}
/** Stato riletto dal database: da chiamare subito prima di ogni invio. */
export async function consentState(email: string, db: Reader = getDb()): Promise<ConsentState> {
  return (await consentStates([email], db)).get(email.toLowerCase())!;
}
export async function consentHistory(email: string, db: Reader = getDb()) {
  return db.select({ purpose: consentRecords.purpose, channel: consentRecords.channel, status: consentRecords.status, source: consentRecords.source, noticeVersion: consentRecords.noticeVersion, textVersion: consentRecords.textVersion, createdAt: consentRecords.createdAt }).from(consentRecords).where(eq(consentRecords.email, email.toLowerCase())).orderBy(desc(consentRecords.createdAt)).limit(50);
}

export type Choice = { purpose: ConsentPurpose; channel: ConsentChannel; status: ConsentStatus; text?: ConsentTextKey };
/** Scrive le scelte nel registro, nella stessa transazione della richiesta. */
export async function recordChoices(tx: Pick<Tx, "insert">, input: { email: string; leadId?: string | null; userId?: string | null; source: string; actorId?: string | null; evidence?: string | null; choices: Choice[] }) {
  if (!input.choices.length) return;
  await tx.insert(consentRecords).values(input.choices.map((c) => ({
    email: input.email.toLowerCase(),
    leadId: input.leadId ?? null,
    userId: input.userId ?? null,
    purpose: c.purpose,
    channel: c.channel,
    status: c.status,
    noticeVersion: NOTICE_VERSION,
    textVersion: CONSENT_TEXT_VERSION,
    textShown: c.text ? CONSENT_TEXTS[c.text] : null,
    source: input.source,
    actorId: input.actorId ?? null,
    evidence: input.evidence ?? null,
  })));
}
/** Scelte di un modulo pubblico: ogni opzione facoltativa diventa una riga, anche se non data. */
export function formChoices(input: { marketingEmail: boolean; marketingWhatsapp?: boolean; phone?: boolean; callback?: boolean; whatsappContact?: boolean }): Choice[] {
  const choices: Choice[] = [
    { purpose: "contact_request", channel: "email", status: "granted" },
    { purpose: "marketing", channel: "email", status: input.marketingEmail ? "granted" : "declined", text: "marketingEmail" },
  ];
  if (input.phone) {
    choices.push({ purpose: "marketing", channel: "whatsapp", status: input.marketingWhatsapp ? "granted" : "declined", text: "marketingWhatsapp" });
    if (input.callback) choices.push({ purpose: "contact_request", channel: "phone", status: "granted", text: "ricontattoTelefono" });
    if (input.whatsappContact) choices.push({ purpose: "contact_request", channel: "whatsapp", status: "granted", text: "ricontattoWhatsapp" });
  }
  return choices;
}

/**
 * Cambio di una scelta dopo la richiesta: revoca, opposizione o nuovo consenso.
 * Vale per tutte le richieste della stessa email; aggiorna le colonne dei
 * contatti, lascia traccia sul contatto, informa HubSpot e Brevo.
 */
export async function changeConsent(input: { email: string; purpose: ConsentPurpose; channel: ConsentChannel; status: ConsentStatus; source: string; actorId?: string | null; evidence?: string | null }): Promise<{ leads: number }> {
  const email = input.email.toLowerCase();
  const now = new Date();
  const rows = await getDb().transaction(async (tx) => {
    const found = await tx.select({ id: leads.id, prefs: leads.contactPreferences }).from(leads).where(eq(sql`lower(${leads.email})`, email));
    await recordChoices(tx, { email, leadId: found[0]?.id ?? null, source: input.source, actorId: input.actorId, evidence: input.evidence, choices: [{ purpose: input.purpose, channel: input.channel, status: input.status }] });
    const withdrawing = input.status !== "granted";
    for (const lead of found) {
      const prefs: ContactPreferences = { email: lead.prefs?.email ?? true, phone: lead.prefs?.phone ?? false, whatsapp: lead.prefs?.whatsapp ?? false, sms: lead.prefs?.sms ?? false, note: lead.prefs?.note ?? null, ...(lead.prefs?.preferred ? { preferred: lead.prefs.preferred } : {}) };
      const set: Partial<typeof leads.$inferInsert> = { updatedAt: now };
      if (input.purpose === "marketing" && (input.channel === "email" || input.channel === "all"))
        Object.assign(set, withdrawing ? { consensoMarketing: false, marketingRevokedAt: now } : { consensoMarketing: true, marketingConsentAt: now });
      if (input.purpose === "contact_request" && withdrawing) {
        if (input.channel === "all") Object.assign(set, { contactPreferences: { ...prefs, email: false, phone: false, whatsapp: false, sms: false }, consensoMarketing: false, marketingRevokedAt: now });
        else if (input.channel !== "web") Object.assign(set, { contactPreferences: { ...prefs, [input.channel]: false } });
      }
      await tx.update(leads).set(set).where(eq(leads.id, lead.id));
      await tx.insert(leadActivities).values({ leadId: lead.id, actorId: input.actorId ?? null, kind: "consent", channel: input.channel, direction: input.actorId ? "outbound" : "inbound", purpose: input.purpose, body: describeChange(input), outcome: input.status });
    }
    if (found[0]) await emitEvent(tx, "consent.changed", `${found[0].id}:${now.getTime()}:${input.purpose}:${input.channel}`, found[0].id, { leadId: found[0].id, purpose: input.purpose, channel: input.channel, status: input.status });
    return found;
  });
  afterResponse(() => Promise.all(rows.map((r) => syncBrevoContact(r.id))).then(() => undefined).catch(() => undefined));
  return { leads: rows.length };
}
const PURPOSE_LABELS: Record<ConsentPurpose, string> = { contact_request: "contatti sulla richiesta", marketing: "comunicazioni promozionali", profiling: "profilazione", cookies_analytics: "statistiche", cookies_ads: "pubblicità" };
const STATUS_LABELS: Record<ConsentStatus, string> = { granted: "consenso dato", declined: "non dato", revoked: "revocato", opposed: "opposizione" };
function describeChange(input: { purpose: ConsentPurpose; channel: ConsentChannel; status: ConsentStatus; source: string }) {
  return `${PURPOSE_LABELS[input.purpose]} (${input.channel === "all" ? "tutti i canali" : input.channel}): ${STATUS_LABELS[input.status]} · ${input.source}.`;
}

// ── Link firmato alle preferenze ───────────────────────────────────────────
// Nessun dato personale nell'URL: identificativo della richiesta, scadenza e firma.
const PREF_DAYS = 365;
function sign(payload: string) {
  return createHmac("sha256", process.env.BETTER_AUTH_SECRET ?? "").update(`preferences:${payload}`).digest("base64url").slice(0, 32);
}
export function preferenceToken(leadId: string, now = new Date()): string {
  const exp = Math.floor(now.getTime() / 1000) + PREF_DAYS * 86400;
  return `${leadId}.${exp}.${sign(`${leadId}.${exp}`)}`;
}
export function preferenceLink(leadId: string): string {
  return `${appOrigin()}/preferenze?t=${encodeURIComponent(preferenceToken(leadId))}`;
}
/** Piede delle email alla persona: link alle preferenze (firmato, senza dati personali). */
export function preferencesFooter(leadId: string, promotional = false): string {
  const href = preferenceLink(leadId).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  return promotional
    ? `<p><small>Ricevi questo messaggio perché hai acconsentito alle comunicazioni di Proemios su questo canale. <a href="${href}">Gestisci o revoca le tue preferenze</a>.</small></p>`
    : `<p><small>Puoi scegliere in ogni momento come essere contattato: <a href="${href}">gestisci le tue preferenze</a>.</small></p>`;
}
/** Restituisce l'identificativo della richiesta se il link è valido e non scaduto. */
export function verifyPreferenceToken(token: string, now = new Date()): string | null {
  const [leadId, exp, mac] = token.split(".");
  if (!leadId || !exp || !mac || !z.string().uuid().safeParse(leadId).success || !/^\d{1,12}$/.test(exp)) return null;
  if (Number(exp) * 1000 < now.getTime() || !process.env.BETTER_AUTH_SECRET) return null;
  const a = Buffer.from(mac), b = Buffer.from(sign(`${leadId}.${exp}`));
  return a.length === b.length && timingSafeEqual(a, b) ? leadId : null;
}
export async function emailOfLead(leadId: string): Promise<string | null> {
  const [row] = await getDb().select({ email: leads.email }).from(leads).where(and(eq(leads.id, leadId)));
  return row?.email.toLowerCase() ?? null;
}
