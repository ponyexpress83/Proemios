/**
 * Redesign: test di accettazione J e K (e I sul salvataggio del preventivo).
 * PGlite con le migrazioni reali, dati fittizi (@example.test), posta in una
 * cartella temporanea. HubSpot non viene chiamato: qui si verifica l'evento
 * `lead.created` che la sincronizzazione legge; come HubSpot lo tratta è
 * provato con il servizio simulato in tests/hubspot-sync.test.ts.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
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
const outboxFor = async (recipient: string) => (await db.select().from(platform.emailOutbox)).filter((m) => m.recipient === recipient);

beforeAll(async () => {
  const directory = await mkdtemp(join(tmpdir(), "proemios-home-"));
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


async function postContact(payload: Record<string, unknown>) {
  await db.delete(platform.requestLimits);
  const { publicContact } = await import("@/lib/platform/public-forms");
  const response = await publicContact(new Request(`${origin}/api/contatto`, { method: "POST", headers: { origin, "idempotency-key": randomUUID(), "content-type": "application/json", "x-forwarded-for": `203.0.113.${++requestNumber}` }, body: JSON.stringify(payload) }));
  expect(response.status, await response.clone().text()).toBe(201);
  const { requestId } = (await response.json()) as { requestId: string };
  const [lead] = await db.select().from(schema.leads).where(eq(schema.leads.id, requestId));
  return lead!;
}
const eventsFor = async (leadId: string) => (await db.select().from(crm.crmEvents)).filter((e) => (e.payload as { leadId?: string }).leadId === leadId);
const stats = { parole: 2400, frasi: 130, parolePerFrase: 18.5, gulpease: 52, varietaLessicale: 71, avverbiMentePerMille: 3.2, quotaDialogo: 22, quotaFrasiLunghe: 6 };

describe("redesign: raccolta dei contatti", () => {
  it("I/J · il preventivatore salva preventivo e contatto e genera l'evento per HubSpot", async () => {
    const { leadId, body } = await postQuote({ nome: "Carla Stima", email: "carla.stima@example.test" });
    expect(body.quoteId).toBeTruthy();
    const [quote] = await db.select().from(schema.quotes).where(eq(schema.quotes.id, body.quoteId));
    const { computeQuote } = await import("@/lib/pricing");
    expect(quote!.pacchettiGenerati).toEqual(computeQuote(quote!.input as Parameters<typeof computeQuote>[0]).packages);
    expect((await eventsFor(leadId)).map((e) => e.type)).toContain("lead.created");
  });

  it("J · una richiesta di consulenza diventa un contatto per il commerciale, con l'evento per HubSpot", async () => {
    const lead = await postContact({ nome: "Dario Consulto", email: "dario.consulto@example.test", messaggio: "Vorrei un incontro per parlare del mio libro.", motivo: "consulenza", consulenza: "editoriale" });
    expect(lead.fonte).toBe("contatto");
    expect(lead.note).toContain("Richiesta di consulenza: Consulenza editoriale.");
    expect((await eventsFor(lead.id)).map((e) => e.type)).toContain("lead.created");
    const team = (await db.select().from(platform.emailOutbox)).find((m) => m.eventKey === `contact:${lead.id}:team`);
    expect(team?.subject).toBe("Richiesta di consulenza (Consulenza editoriale) · Proemios");
    const author = (await outboxFor("dario.consulto@example.test"))[0];
    expect(author?.subject).toBe("Richiesta di consulenza ricevuta · Proemios");
  });

  it("progetto su misura · briefing con tipo e volume, nessun prezzo, contatto per il commerciale", async () => {
    const lead = await postContact({ nome: "Gina Archivio", email: "gina.archivio@example.test", messaggio: "Lettere e foto del nonno, due scatole: vorremmo un libro di famiglia.", motivo: "progetto", progetto: "archivio", volume: 1 });
    expect(lead.note).toContain("Progetto su misura: Archivio familiare o aziendale");
    expect(lead.note).toContain("Volume indicato: Più scatole o un archivio piccolo");
    expect(lead.note).toContain("Nessun prezzo automatico");
    expect(lead.note).toContain("valutazione commerciale e operativa prima del preventivo definitivo");
    expect(lead.note).not.toMatch(/€/);
    const stampa = await postContact({ nome: "Ugo Stampa", email: "ugo.stampa@example.test", messaggio: "Esce il mio romanzo a marzo: cerco un ufficio stampa.", motivo: "progetto", progetto: "ufficio-stampa", volume: 1 });
    expect(stampa.note).toContain("Progetto su misura: Ufficio stampa. Volume indicato: Una campagna di lancio.");
    expect((await eventsFor(lead.id)).map((e) => e.type)).toContain("lead.created");
    // Un tipo inventato non passa: lo schema accetta solo il catalogo dei progetti su misura.
    await db.delete(platform.requestLimits);
    const { publicContact } = await import("@/lib/platform/public-forms");
    await expect(publicContact(new Request(`${origin}/api/contatto`, { method: "POST", headers: { origin, "content-type": "application/json", "x-forwarded-for": "203.0.113.250" }, body: JSON.stringify({ nome: "X", email: "x@example.test", messaggio: "Un progetto qualsiasi da valutare.", motivo: "progetto", progetto: "inventato" }) }))).rejects.toMatchObject({ status: 422 });
  });

  it("J/K · il report dell'analisi gratuita riceve solo numeri e rispetta le scelte di contatto", async () => {
    const lead = await postContact({ nome: "Elena Report", email: "elena.report@example.test", messaggio: "Vorrei ricevere il report delle statistiche del mio estratto.", motivo: "report-analisi", statistiche: stats });
    expect(lead.fonte).toBe("analisi");
    const mail = (await outboxFor("elena.report@example.test"))[0]!;
    expect(mail.subject).toBe("Il report del tuo estratto · Proemios");
    const { revealMailHtml } = await import("@/lib/platform/mail");
    const html = await revealMailHtml(mail.html);
    expect(html).toContain("2.400 parole");
    expect(html).toContain("52 su 100");
    expect(html).toContain("Il testo non ci è stato inviato");
    // Niente marketing scelto: nessuna promozione consentita, la risposta alla richiesta sì.
    const { consentState, promotionalAllowed, requestContactAllowed } = await consent();
    const state = await consentState("elena.report@example.test");
    expect(promotionalAllowed(state, "email")).toBe(false);
    expect(requestContactAllowed(state, "email")).toBe(true);
    // Il testo non può entrare: lo schema accetta solo numeri.
    const { publicContact } = await import("@/lib/platform/public-forms");
    const { route } = await import("@/lib/platform/http");
    await db.delete(platform.requestLimits);
    const withText = await route(publicContact)(new Request(`${origin}/api/contatto`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify({ nome: "Elena", email: "elena.report@example.test", messaggio: "Vorrei il report delle statistiche.", motivo: "report-analisi", statistiche: { ...stats, testo: "Capitolo primo…" } }) }));
    expect(withText.status).toBe(422);
  });

  it("K · con il consenso email la promozione è possibile; dopo la revoca è bloccata anche a mano", async () => {
    const lead = await postContact({ nome: "Franco Scelte", email: "franco.scelte@example.test", telefono: "+39 333 0000000", messaggio: "Vorrei un colloquio conoscitivo, grazie.", motivo: "consulenza", consulenza: "conoscitivo", consensoMarketing: true, marketingWhatsapp: false, canalePreferito: "telefono" });
    const { consentState, promotionalAllowed, requestContactAllowed, preferenceToken } = await consent();
    let state = await consentState("franco.scelte@example.test");
    expect(promotionalAllowed(state, "email")).toBe(true);
    expect(promotionalAllowed(state, "whatsapp")).toBe(false);
    expect(requestContactAllowed(state, "phone")).toBe(true);
    const response = await preferences(preferenceToken(lead.id), { action: "save", marketingEmail: false, marketingWhatsapp: false });
    expect(response.status).toBe(200);
    state = await consentState("franco.scelte@example.test");
    expect(promotionalAllowed(state, "email")).toBe(false);
    const blocked = await activity(lead.id, { kind: "email", direction: "outbound", purpose: "promotional", body: "Offerta" });
    expect(blocked.status).toBe(409);
  });
});
