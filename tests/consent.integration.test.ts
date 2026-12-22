/**
 * Lead, consensi, recuperi e conservazione: i 20 controlli del §49 su un
 * database PGlite con le migrazioni reali. Dati fittizi (@example.test),
 * posta in una cartella temporanea, nessun servizio esterno: HubSpot e
 * Brevo non vengono chiamati (la sincronizzazione HubSpot ha il suo test).
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { and, eq } from "drizzle-orm";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdtemp, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as schema from "@/db/schema";
import * as platform from "@/db/platform-schema";
import * as crm from "@/db/crm-schema";
import * as identity from "@/db/auth-schema";
import { ROLE_GRANTS } from "@/lib/platform/permissions";
import type { Actor } from "@/lib/platform/access";

const shared = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("@/db", () => ({ getDb: () => shared.db, dbConfigurato: () => true }));
const origin = "http://localhost:3198";
let database: PGlite;
let db: ReturnType<typeof drizzle<typeof schema>>;
let owner: Actor;
const consent = () => import("@/lib/platform/consent");
let requestNumber = 0;
const quoteInput = { projectType: "romanzo", textState: "finito-revisionato", wordCount: 50000, requestedServices: ["proofreading"], singleService: "proofreading", urgency: "standard" };

async function postQuote(contatto: Record<string, unknown>) {
  await db.delete(platform.requestLimits);
  const { publicQuote } = await import("@/lib/platform/public-forms");
  const response = await publicQuote(new Request(`${origin}/api/preventivo`, { method: "POST", headers: { origin, "idempotency-key": randomUUID(), "content-type": "application/json", "x-forwarded-for": `198.51.100.${++requestNumber}` }, body: JSON.stringify({ input: quoteInput, contatto }) }));
  expect(response.status, await response.clone().text()).toBe(201);
  const body = await response.json();
  const [quote] = await db.select().from(schema.quotes).where(eq(schema.quotes.id, body.quoteId));
  return { quoteId: body.quoteId as string, leadId: quote!.leadId!, body };
}
async function preferences(token: string, body: Record<string, unknown>) {
  const { preferencesEndpoint } = await import("@/lib/platform/preferences");
  const { route } = await import("@/lib/platform/http");
  return route(preferencesEndpoint)(new Request(`${origin}/api/consensi/preferenze`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify({ t: token, ...body }) }));
}
async function activity(leadId: string, body: Record<string, unknown>) {
  const { leadActivity } = await import("@/lib/platform/crm");
  const { route } = await import("@/lib/platform/http");
  return route((r) => leadActivity(r, owner, leadId))(new Request(`${origin}/api/platform/leads/${leadId}/activities`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body) }));
}
/** Pagamento avviato e mai concluso, di `hours` ore fa: il caso del recupero. */
async function abandon(quoteId: string, hours = 30) {
  const [author] = await db.insert(identity.user).values({ id: randomUUID(), name: "Autore Prova", email: `autore-${randomUUID().slice(0, 8)}@example.test`, emailVerified: true }).returning();
  const [order] = await db.insert(platform.paymentOrders).values({ quoteId, authorId: author!.id, tier: "essenziale", amountCents: 10000, status: "pending", createdAt: new Date(Date.now() - hours * 3600_000) }).returning();
  // La richiesta è nata prima dell'abbandono: le sue attività iniziali non contano come risposta.
  const [quote] = await db.select().from(schema.quotes).where(eq(schema.quotes.id, quoteId));
  await db.update(platform.leadActivities).set({ createdAt: new Date(Date.now() - (hours + 1) * 3600_000) }).where(eq(platform.leadActivities.leadId, quote!.leadId!));
  return order!;
}
const outboxFor = async (recipient: string) => (await db.select().from(platform.emailOutbox)).filter((m) => m.recipient === recipient);

beforeAll(async () => {
  const directory = await mkdtemp(join(tmpdir(), "proemios-consent-"));
  process.env.NEXT_PUBLIC_CRM_MODE = "platform";
  process.env.DATABASE_URL = "postgresql://test-only@localhost/test-only";
  process.env.APP_URL = origin;
  process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("hex");
  process.env.PROEMIOS_TEST_RUN = "1";
  process.env.PROEMIOS_TEST_MAIL_DIR = join(directory, "mail");
  process.env.PROEMIOS_TEST_FILE_DIR = join(directory, "files");
  process.env.DEMO_MODE = "off";
  delete process.env.VERCEL; delete process.env.VERCEL_ENV; delete process.env.BREVO_API_KEY; delete process.env.HUBSPOT_ACCESS_TOKEN;
  database = await PGlite.create({ dataDir: join(directory, "db") });
  for (const name of (await readdir("drizzle")).filter((n) => n.endsWith(".sql")).sort()) await database.exec(await readFile(join("drizzle", name), "utf8"));
  db = drizzle(database, { schema }); shared.db = db;
  const [row] = await db.insert(identity.user).values({ id: randomUUID(), name: "Titolare Prova", email: "titolare@example.test", emailVerified: true }).returning();
  owner = { id: row!.id, name: row!.name, email: row!.email, roles: ["owner"], grants: ROLE_GRANTS.owner, staff: true, mfaEnabled: true, sessionCreatedAt: new Date() };
  // Recupero con un passo promozionale («cart») e uno di assistenza, entrambi via email.
  await db.insert(platform.platformSettings).values({ key: "recovery-rules", value: { version: "test-recupero-v1", enabled: true, triggers: ["checkout_started", "payment_failed"], steps: [{ key: "assist", afterHours: 2, channel: "email", purpose: "assistance", subject: "Serve una mano? · Proemios", body: "se qualcosa non ha funzionato, rispondi a questa email." }, { key: "offer", afterHours: 24, channel: "email", purpose: "cart", subject: "La tua proposta · Proemios", body: "la tua proposta è ancora disponibile quando vuoi." }], maxPerWeek: 5, stopOnSellerActivity: true, approvedAt: "2026-12-01T00:00:00.000Z", approvedBy: "test" } });
}, 120000);
afterAll(async () => { if (database) await database.close(); });

describe("§49 lead, consensi e recuperi", () => {
  it("1-2 · preventivo senza consenso promozionale: la richiesta passa e la persona riceve il preventivo", async () => {
    const { leadId, body } = await postQuote({ nome: "Anna Senza", email: "anna.senza@example.test" });
    expect(body.quoteId).toBeTruthy();
    const lead = (await db.select().from(schema.leads).where(eq(schema.leads.id, leadId)))[0]!;
    expect(lead.consensoMarketing).toBe(false);
    const mails = await outboxFor("anna.senza@example.test");
    expect(mails.map((m) => m.subject)).toContain("Il tuo preventivo · Proemios");
    // Un solo servizio: il titolo non parla di tre percorsi.
    const { revealMailHtml } = await import("@/lib/platform/mail");
    const html = await revealMailHtml(mails.find((m) => m.subject === "Il tuo preventivo · Proemios")!.html);
    expect(html).toContain("La stima per il tuo libro"); expect(html).not.toContain("Tre percorsi");
    const rows = await db.select().from(platform.consentRecords).where(eq(platform.consentRecords.email, "anna.senza@example.test"));
    expect(rows.find((r) => r.purpose === "marketing" && r.channel === "email")?.status).toBe("declined");
    expect(rows.every((r) => r.noticeVersion && r.textVersion && r.source === "preventivo")).toBe(true);
    // Nessuna casella preselezionata o obbligatoria: senza scelte la persona riceve comunque il servizio.
    const { contattoPreventivoSchema } = await import("@/lib/validation");
    expect(contattoPreventivoSchema.parse({ nome: "Anna", email: "a@example.test" })).toMatchObject({ consensoMarketing: false, marketingWhatsapp: false, ricontatto: false });
  });

  it("3 · nessuna comunicazione promozionale senza autorizzazione", async () => {
    const { consentState, promotionalAllowed, requestContactAllowed } = await consent();
    const state = await consentState("anna.senza@example.test");
    expect(promotionalAllowed(state, "email")).toBe(false);
    expect(requestContactAllowed(state, "email")).toBe(true);
    expect(state.label).toBe("solo_richiesta");
  });

  it("4 · ricontatto telefonico solo se chiesto esplicitamente, separato dalle promozioni", async () => {
    await postQuote({ nome: "Bruno Chiama", email: "bruno.chiama@example.test", telefono: "+39 333 1111111", canalePreferito: "telefono" });
    await postQuote({ nome: "Carla Numero", email: "carla.numero@example.test", telefono: "+39 333 2222222" });
    const { consentState, requestContactAllowed, promotionalAllowed } = await consent();
    const bruno = await consentState("bruno.chiama@example.test"), carla = await consentState("carla.numero@example.test");
    expect(requestContactAllowed(bruno, "phone")).toBe(true);
    expect(promotionalAllowed(bruno, "phone")).toBe(false);
    // Il numero da solo non autorizza la telefonata.
    expect(requestContactAllowed(carla, "phone")).toBe(false);
  });

  it("5-6 · sì alle email promozionali, no a WhatsApp: WhatsApp promozionale bloccato anche a mano", async () => {
    const { leadId } = await postQuote({ nome: "Dario Email", email: "dario.email@example.test", telefono: "+39 333 3333333", consensoMarketing: true, marketingWhatsapp: false, canalePreferito: "whatsapp" });
    const { consentState, promotionalAllowed, requestContactAllowed } = await consent();
    const state = await consentState("dario.email@example.test");
    expect(promotionalAllowed(state, "email")).toBe(true);
    expect(promotionalAllowed(state, "whatsapp")).toBe(false);
    // WhatsApp ammesso per la richiesta (canale preferito), non per le offerte.
    expect(requestContactAllowed(state, "whatsapp")).toBe(true);
    const blocked = await activity(leadId, { kind: "whatsapp", direction: "outbound", purpose: "promotional", body: "Offerta di prova" });
    expect(blocked.status).toBe(409);
    expect((await blocked.json()).code).toBe("PROMOTION_NOT_ALLOWED");
    const allowed = await activity(leadId, { kind: "whatsapp", direction: "outbound", purpose: "request", body: "Risposta sulla richiesta" });
    expect(allowed.status).toBe(201);
    expect((await activity(leadId, { kind: "email", direction: "outbound", purpose: "promotional", body: "Novità" })).status).toBe(201);
  });

  it("7-8 · revoca prima di un invio programmato: l'invio viene annullato", async () => {
    const { quoteId, leadId } = await postQuote({ nome: "Elena Revoca", email: "elena.revoca@example.test", consensoMarketing: true });
    await abandon(quoteId, 30);
    const { preferenceToken, consentState, promotionalAllowed } = await consent();
    expect(promotionalAllowed(await consentState("elena.revoca@example.test"), "email")).toBe(true);
    const revoked = await preferences(preferenceToken(leadId), { action: "save", marketingEmail: false });
    expect(revoked.status).toBe(200);
    const { runRecovery } = await import("@/lib/platform/recovery");
    await runRecovery();
    const sent = (await outboxFor("elena.revoca@example.test")).filter((m) => m.eventKey.startsWith("recovery:"));
    // Passa solo l'assistenza sulla pratica aperta, non l'offerta.
    expect(sent.map((m) => m.subject)).toEqual(["Serve una mano? · Proemios"]);
    const skipped = await db.select().from(platform.leadActivities).where(and(eq(platform.leadActivities.leadId, leadId), eq(platform.leadActivities.outcome, "skipped")));
    expect(skipped.some((a) => a.purpose === "cart")).toBe(true);
  });

  it("9-10 · statistiche gratuite senza registrazione e senza inviare il testo", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const { localStats } = await import("@/lib/local-stats");
    const result = localStats("Il mare era calmo quella mattina. ".repeat(20));
    expect(result.ok).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it("11 · report personalizzato: richiesta esplicita dell'analisi, promozioni facoltative", async () => {
    const { gateAnalisiSchema } = await import("@/lib/validation");
    expect(gateAnalisiSchema.safeParse({ nome: "Fabio", email: "fabio@example.test", consensoMarketing: false }).success).toBe(false);
    expect(gateAnalisiSchema.parse({ nome: "Fabio", email: "fabio@example.test", consensoPrivacy: true }).consensoMarketing).toBe(false);
  });

  it("12 · contatto salvato una volta e pronto per HubSpot, senza doppioni tra richieste", async () => {
    await postQuote({ nome: "Gina Due", email: "gina.due@example.test" });
    await postQuote({ nome: "Gina Due", email: "Gina.Due@example.test" });
    const contacts = (await db.select().from(crm.crmContacts)).filter((c) => c.emailNormalized === "gina.due@example.test");
    expect(contacts).toHaveLength(1);
    const events = (await db.select().from(crm.crmEvents)).filter((e) => e.type === "lead.created");
    expect(events.length).toBeGreaterThanOrEqual(2);
  });

  it("13-14, 20 · tracciamenti: rifiuto rispettato, eventi senza email né testi", async () => {
    const store = new Map<string, string>();
    const gtag = vi.fn();
    vi.stubGlobal("window", { gtag });
    vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
    vi.stubGlobal("navigator", { doNotTrack: "0" });
    const { writeConsent, trackEvent, analyticsAllowed } = await import("@/lib/analytics");
    writeConsent(false);
    expect(analyticsAllowed()).toBe(false);
    trackEvent("quote_generated", { value: 100 });
    trackEvent("lead_submitted", {});
    expect(gtag.mock.calls.filter((c) => c[0] === "event")).toHaveLength(0);
    writeConsent(true);
    trackEvent("lead_submitted", { email: "persona@example.test", estratto: "Il mare era calmo quella mattina e nessuno sapeva ancora cosa sarebbe successo al porto.", ok: true });
    const sent = gtag.mock.calls.filter((c) => c[0] === "event");
    expect(sent).toHaveLength(1);
    expect(sent[0]![2]).toEqual({ ok: true });
    vi.unstubAllGlobals();
  });

  it("15-17 · preventivo abbandonato: recupero solo con permessi riletti, stop all'acquisto", async () => {
    const { quoteId, leadId } = await postQuote({ nome: "Ivo Acquista", email: "ivo.acquista@example.test", consensoMarketing: true });
    const order = await abandon(quoteId, 3);
    const { runRecovery } = await import("@/lib/platform/recovery");
    await runRecovery();
    let sent = (await outboxFor("ivo.acquista@example.test")).filter((m) => m.eventKey.startsWith("recovery:"));
    expect(sent).toHaveLength(1);
    // Acquisto verificato: nessun altro messaggio di recupero, nemmeno quando il passo successivo è maturo.
    await db.update(platform.paymentOrders).set({ status: "paid" }).where(eq(platform.paymentOrders.id, order.id));
    await db.update(platform.paymentOrders).set({ createdAt: new Date(Date.now() - 48 * 3600_000) }).where(eq(platform.paymentOrders.id, order.id));
    await runRecovery();
    sent = (await outboxFor("ivo.acquista@example.test")).filter((m) => m.eventKey.startsWith("recovery:"));
    expect(sent).toHaveLength(1);
    // «Non contattatemi più» dal link: si ferma anche l'assistenza su un nuovo abbandono.
    const { preferenceToken } = await consent();
    const other = await postQuote({ nome: "Lia Stop", email: "lia.stop@example.test" });
    await abandon(other.quoteId, 30);
    expect((await preferences(preferenceToken(other.leadId), { action: "stop" })).status).toBe(200);
    await runRecovery();
    expect((await outboxFor("lia.stop@example.test")).filter((m) => m.eventKey.startsWith("recovery:"))).toHaveLength(0);
    expect((await activity(other.leadId, { kind: "email", direction: "outbound", body: "Ti scrivo" })).status).toBe(409);
    expect(leadId).toBeTruthy();
  });

  it("revoca per persona: vale per tutte le richieste e non viene sovrascritta da dati vecchi", async () => {
    const first = await postQuote({ nome: "Mara Due", email: "mara.due@example.test", consensoMarketing: true });
    await postQuote({ nome: "Mara Due", email: "mara.due@example.test", consensoMarketing: true });
    const { preferenceToken, consentState, promotionalAllowed, computeConsentState } = await consent();
    await preferences(preferenceToken(first.leadId), { action: "oppose" });
    const state = await consentState("mara.due@example.test");
    expect(state.opposed).toBe(true);
    expect(promotionalAllowed(state, "email")).toBe(false);
    const leads = await db.select().from(schema.leads).where(eq(schema.leads.email, "mara.due@example.test"));
    expect(leads.every((l) => !l.consensoMarketing && l.marketingRevokedAt)).toBe(true);
    // Dati vecchi del contatto con consenso «sì» non riportano indietro una revoca registrata.
    const now = new Date();
    const pure = computeConsentState([{ purpose: "marketing", channel: "email", status: "revoked", source: "x", createdAt: now }], [{ consensoMarketing: true, marketingConsentAt: new Date(now.getTime() + 1000), marketingRevokedAt: null, contactPreferences: null }]);
    expect(pure.marketing.email).toBe("revoked");
    expect((await db.select().from(crm.crmEvents)).some((e) => e.type === "consent.changed")).toBe(true);
    // Link non valido o scaduto: nessuna modifica.
    expect((await preferences(`${first.leadId}.1.${"x".repeat(32)}`, { action: "stop" })).status).toBe(400);
    expect(await verifyExpired(preferenceToken)).toBe(true);
  });

  it("18-19 · richiesta di cancellazione: dati anonimizzati, revoca conservata, passaggi manuali indicati", async () => {
    const { leadId } = await postQuote({ nome: "Nino Cancella", email: "nino.cancella@example.test", telefono: "+39 333 4444444", consensoMarketing: true, note: "Romanzo storico" });
    // Un'email già spedita conserva indirizzo e testo: la cancellazione deve raggiungere anche quella.
    const [sentMail] = await outboxFor("nino.cancella@example.test");
    await db.update(platform.emailOutbox).set({ status: "delivered", providerId: "re_18" }).where(eq(platform.emailOutbox.id, sentMail!.id));
    const [before] = await db.select().from(schema.leads).where(eq(schema.leads.id, leadId));
    await db.insert(platform.memberships).values({ userId: owner.id, role: "owner" }).onConflictDoNothing();
    await db.insert(crm.hubspotLinks).values({ portalId: "12345", kind: "contact", localKey: before!.contactId!, hubspotId: "9001" });
    const { erasureRequest } = await import("@/lib/platform/retention");
    const { route } = await import("@/lib/platform/http");
    const response = await route((r) => erasureRequest(r, owner))(new Request(`${origin}/api/platform/privacy/erasure`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify({ email: "Nino.Cancella@example.test", confirm: true }) }));
    expect(response.status, await response.clone().text()).toBe(200);
    const result = await response.json();
    expect(result.anonymized).toBe(1);
    expect(result.manualSteps.join(" ")).toContain("HubSpot");
    const lead = (await db.select().from(schema.leads).where(eq(schema.leads.id, leadId)))[0]!;
    expect(lead.email).not.toContain("nino");
    expect(lead.telefono).toBeNull();
    expect(lead.note).toBeNull();
    expect((await outboxFor("nino.cancella@example.test"))).toHaveLength(0);
    const [kept] = await db.select().from(platform.emailOutbox).where(eq(platform.emailOutbox.id, sentMail!.id));
    expect(JSON.stringify(kept)).not.toContain("nino"); expect(kept!.subject).toBe("Contenuto rimosso");
    expect((await db.select().from(platform.notifications)).some((x) => x.body.includes("contatto HubSpot n. 9001"))).toBe(true);
    const remaining = await db.select().from(platform.consentRecords).where(eq(platform.consentRecords.email, "nino.cancella@example.test"));
    expect(remaining.length).toBeGreaterThan(0);
    expect(remaining.every((r) => r.status === "revoked" || r.status === "opposed")).toBe(true);
    const { consentState } = await consent();
    expect((await consentState("nino.cancella@example.test")).doNotContact).toBe(true);
    // Senza un accesso verificato di recente la cancellazione non parte.
    const stale = await route((r) => erasureRequest(r, { ...owner, sessionCreatedAt: new Date(Date.now() - 3600_000) }))(new Request(`${origin}/api/platform/privacy/erasure`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify({ email: "x@example.test", confirm: true }) }));
    expect(stale.status).toBe(428);
  });

  it("conservazione: senza regola approvata non si cancella nulla; con la regola si anonimizzano solo le richieste non convertite", async () => {
    const { runRetention } = await import("@/lib/platform/retention");
    expect(await runRetention()).toEqual({ skipped: "regola di conservazione non approvata" });
    const old = await postQuote({ nome: "Olga Vecchia", email: "olga.vecchia@example.test" });
    const kept = await postQuote({ nome: "Pino Contratto", email: "pino.contratto@example.test" });
    await abandon(kept.quoteId, 1);
    const past = new Date(Date.now() - 400 * 86400_000);
    await db.update(schema.leads).set({ updatedAt: past, lastContactAt: null }).where(eq(schema.leads.id, old.leadId));
    await db.update(schema.leads).set({ updatedAt: past, lastContactAt: null }).where(eq(schema.leads.id, kept.leadId));
    await db.insert(platform.platformSettings).values({ key: "retention-rules", value: { version: "test-conservazione-v1", enabled: true, unconvertedLeadMonths: 6, sentMailDays: 180, marketingReviewMonths: 12, anonymousSessionDays: 30, approvedAt: new Date().toISOString(), approvedBy: owner.id } });
    const result = await runRetention();
    expect(result).toMatchObject({ rule: "test-conservazione-v1" });
    const [olga] = await db.select().from(schema.leads).where(eq(schema.leads.id, old.leadId));
    const [pino] = await db.select().from(schema.leads).where(eq(schema.leads.id, kept.leadId));
    expect(olga!.email).toContain("anonimizzato.invalid");
    // Con un ordine di pagamento la richiesta resta: obblighi di legge.
    expect(pino!.email).toBe("pino.contratto@example.test");
  });

  it("motivo del mancato acquisto: solo se indicato, senza cambiare prezzo o fase", async () => {
    const { quoteId, leadId } = await postQuote({ nome: "Rita Motivo", email: "rita.motivo@example.test" });
    const before = (await db.select().from(schema.quotes).where(eq(schema.quotes.id, quoteId)))[0]!;
    const { publicQuoteFeedback } = await import("@/lib/platform/public-forms");
    const send = (reason: string) => publicQuoteFeedback(new Request(`${origin}/api/preventivo/motivo`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify({ quoteId, reason }) }));
    expect((await send("prezzo")).status).toBe(200);
    expect((await send("prezzo")).status).toBe(200);
    const feedback = await db.select().from(platform.leadActivities).where(and(eq(platform.leadActivities.leadId, leadId), eq(platform.leadActivities.kind, "feedback")));
    expect(feedback).toHaveLength(1);
    const after = (await db.select().from(schema.quotes).where(eq(schema.quotes.id, quoteId)))[0]!;
    expect(after.prezzoTotale).toBe(before.prezzoTotale);
    expect((await db.select().from(crm.crmEvents)).filter((e) => e.type === "lead.feedback")).toHaveLength(1);
  });
});

/** Un link scaduto non vale più. */
async function verifyExpired(make: (id: string, now?: Date) => string) {
  const id = randomUUID();
  const old = make(id, new Date(Date.now() - 400 * 86400_000));
  const { verifyPreferenceToken } = await import("@/lib/platform/consent");
  return verifyPreferenceToken(old) === null && verifyPreferenceToken(make(id)) === id;
}
