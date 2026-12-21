/**
 * Sincronizzazione verso HubSpot su un database PGlite con le migrazioni reali
 * e un HubSpot simulato in memoria. Nessuna chiamata reale: il servizio vero
 * resta da verificare con il token della app privata.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { and, eq } from "drizzle-orm";
import { mkdtemp, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as schema from "@/db/schema";
import * as platform from "@/db/platform-schema";
import * as crm from "@/db/crm-schema";
import * as identity from "@/db/auth-schema";
import { businessDue, clearOwnerCache, CUSTOM_PROPERTIES, HUBSPOT_FREE_PROPERTY_LIMIT } from "@/lib/platform/hubspot";

const shared = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("@/db", () => ({ getDb: () => shared.db, dbConfigurato: () => true }));
import { syncHubSpot, hubSpotSyncState, hubSpotSyncRoute, reconcileHubSpot } from "@/lib/platform/hubspot-sync";
import { hubspotOwnerMapping, setHubSpotOwnersFetch } from "@/lib/platform/hubspot-owners";
import { leadDetail } from "@/lib/platform/crm";
import { quoteLines } from "@/lib/platform/crm-quotes";
import { ROLE_GRANTS } from "@/lib/platform/permissions";
import type { Actor } from "@/lib/platform/access";

let database: PGlite;
let db: ReturnType<typeof drizzle<typeof schema>>;

/** Fasi vere del portale 149747518, lette il 21/12/2026. */
const STAGES: Array<[string, string, string?]> = [["6611107035", "Nuovi lead"], ["6611107036", "In attesa di risposta"], ["appointmentscheduled", "Appuntamento pianificato"], ["qualifiedtobuy", "Qualifica all'acquisto"], ["decisionmakerboughtin", "Responsabile delle decisioni coinvolto"], ["contractsent", "Preventivo inviato"], ["6611107037", "Non risponde"], ["closedwon", "Chiusura vinta", "1.0"], ["closedlost", "Chiusura persa", "0.0"], ["6616470728", "Esito AddLance da verificare"]];
const NEW = "6611107035", LOST = "closedlost", WON = "closedwon", SENT = "contractsent";
type Rec = { id: string; properties: Record<string, string>; at: Record<string, number>; contacts: Set<string>; tasks: string[] };

/** HubSpot in memoria: solo gli endpoint usati, con la data di modifica di ogni campo. */
function fakeHubSpot() {
  const s = {
    props: { contacts: new Set(["email", "firstname", "lastname", "phone"]), deals: new Set(["dealname", "amount", "pipeline", "dealstage", "hubspot_owner_id", "description", "hs_next_step", "hs_priority", "closed_lost_reason", "closedate"]) } as Record<string, Set<string>>,
    contacts: new Map<string, Rec>(), deals: new Map<string, Rec>(), tasks: new Map<string, Record<string, string>>(),
    owners: [{ id: "77", email: "vendite@example.test" }, { id: "4242", email: "edgar@example.test" }],
    portalId: 12345, calls: [] as string[], customLimit: 10,
    stages: STAGES.map(([id, label, p]) => ({ id, label, metadata: { isClosed: String(Boolean(p)), probability: p ?? "0.4" } })),
    /** Risposta di errore per le chiamate che corrispondono; `times` = quante volte. */
    fail: null as null | { match: RegExp; status: number; times: number; after?: boolean },
    /** Scritture accettate con «ok» ma non applicate, o letture parziali. */
    ignoreField: null as null | string, partialRead: false, searchLag: false, clock: Date.now(), seq: 500,
  };
  const id = () => String(++s.seq);
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  const view = (d: Rec) => ({ id: d.id, properties: { ...d.properties, hs_is_closed: String([WON, LOST].includes(d.properties.dealstage!)) }, propertiesWithHistory: Object.fromEntries(Object.entries(d.properties).map(([k, v]) => [k, [{ value: v, timestamp: new Date(d.at[k] ?? 0).toISOString() }]])) });
  const set = (d: Rec, props: Record<string, string>, at: number) => { for (const [k, v] of Object.entries(props)) if (k !== s.ignoreField && d.properties[k] !== v) { d.properties[k] = v; d.at[k] = at; } };
  const rec = (props: Record<string, string>, contacts: string[] = []): Rec => { const r: Rec = { id: id(), properties: {}, at: {}, contacts: new Set(contacts), tasks: [] }; set(r, props, s.clock); return r; };
  const handle = (method: string, url: URL, body: any): Response => { // eslint-disable-line @typescript-eslint/no-explicit-any
    const path = url.pathname;
    let m: RegExpMatchArray | null;
    if (path === "/account-info/v3/details") return reply({ portalId: s.portalId });
    if (path === "/crm/v3/pipelines/deals/default") return reply({ label: "Vendite", stages: s.stages });
    if (method === "GET" && path === "/crm/v3/objects/tasks") return reply({ results: [] });
    if ((m = path.match(/^\/crm\/v3\/owners\/(\w+)$/))) { const o = s.owners.find((x) => x.id === m![1]); return o ? reply(o) : reply({ message: "not found" }, 404); }
    if (path === "/crm/v3/owners") return reply({ results: s.owners.filter((o) => o.email === url.searchParams.get("email")) });
    if (/\/groups$/.test(path)) return reply({}, 201);
    if ((m = path.match(/^\/crm\/v3\/properties\/(contacts|deals)$/))) {
      const own = (n: string) => n.startsWith("proemios_") || n.startsWith("altra_");
      if (method === "GET") return reply({ results: [...s.props[m[1]!]!].map((name) => ({ name, hubspotDefined: !own(name) })) });
      if ([...s.props.contacts!, ...s.props.deals!].filter(own).length >= s.customLimit) return reply({ message: "property limit reached" }, 400);
      s.props[m[1]!]!.add(body.name); return reply({}, 201);
    }
    if (path === "/crm/v3/objects/contacts/batch/upsert") {
      const email = body.inputs[0].id; const found = [...s.contacts.values()].find((c) => c.properties.email === email);
      const c = found ?? rec({}); set(c, body.inputs[0].properties, s.clock); s.contacts.set(c.id, c);
      return reply({ results: [{ id: c.id }] });
    }
    if ((m = path.match(/^\/crm\/v3\/objects\/(contacts|deals)\/([^/]+)$/)) && ["GET", "PATCH"].includes(method)) {
      const key = decodeURIComponent(m[2]!), all = m[1] === "contacts" ? s.contacts : s.deals;
      const r = url.searchParams.get("idProperty") === "email" ? [...all.values()].find((c) => c.properties.email === key) : all.get(key);
      if (!r) return reply({ message: "not found" }, 404);
      const unknown = Object.keys(body?.properties ?? {}).find((k) => !s.props[m![1]!]!.has(k));
      if (unknown) return reply({ message: `PROPERTY_DOESNT_EXIST ${unknown}` }, 400);
      if (method === "PATCH") set(r, body.properties, s.clock);
      return reply(view(r));
    }
    if (path === "/crm/v3/objects/deals/search") { const f = body.filterGroups[0].filters[0]; return reply({ results: s.searchLag ? [] : [...s.deals.values()].filter((d) => d.properties[f.propertyName] === f.value).map(view) }); }
    if ((m = path.match(/^\/crm\/v4\/objects\/contacts\/(\w+)\/associations\/deals$/))) return reply({ results: [...s.deals.values()].filter((d) => d.contacts.has(m![1]!)).map((d) => ({ toObjectId: d.id })) });
    if (path === "/crm/v3/objects/deals/batch/read") { const rows = body.inputs.map((i: { id: string }) => view(s.deals.get(i.id)!)); return s.partialRead ? reply({ results: rows.slice(1), errors: [{ message: "uno non letto" }] }, 207) : reply({ results: rows }); }
    if (method === "POST" && path === "/crm/v3/objects/deals") { const d = rec(body.properties, body.associations.map((a: { to: { id: string } }) => a.to.id)); s.deals.set(d.id, d); return reply({ id: d.id }, 201); }
    if ((m = path.match(/^\/crm\/v4\/objects\/deals\/(\w+)\/associations\/default\/contacts\/(\w+)$/))) { s.deals.get(m[1]!)!.contacts.add(m[2]!); return reply({}); }
    if ((m = path.match(/^\/crm\/v4\/objects\/deals\/(\w+)\/associations\/tasks$/))) return reply({ results: s.deals.get(m[1]!)!.tasks.map((x) => ({ toObjectId: x })) });
    if (path === "/crm/v3/objects/tasks/batch/read") return reply({ results: body.inputs.map((i: { id: string }) => ({ properties: s.tasks.get(i.id) })) });
    if (method === "POST" && path === "/crm/v3/objects/tasks") { const t = id(); s.tasks.set(t, body.properties); s.deals.get(body.associations[0].to.id)!.tasks.push(t); return reply({ id: t }, 201); }
    return reply({ message: `non simulato: ${method} ${path}` }, 400);
  };
  const impl = async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input)), method = init?.method ?? "GET", call = `${method} ${url.pathname}`;
    s.calls.push(call);
    const f = s.fail?.match.test(call) && s.fail.times > 0 ? s.fail : null;
    if (f) { f.times--; if (!f.after) return reply({ message: "non disponibile" }, f.status); }
    const out = handle(method, url, init?.body ? JSON.parse(String(init.body)) : undefined);
    // `after`: HubSpot ha eseguito, ma la risposta si è persa.
    return f ? reply({ message: "tempo scaduto" }, f.status) : out;
  };
  return { s, rec, set, fetch: impl as unknown as typeof fetch, deals: () => [...s.deals.values()] };
}

const pkg = { tier: "consigliato", name: "Consigliato", headline: "", recommended: true, lineItems: [{ key: "editing", label: "Editing professionale", amount: 1800 }], includes: [], excludes: [], subtotal: 2200, total: 2200, deposit: 880 };
let n = 0;
/** Una persona con richiesta, preventivo e trattativa, tutti sintetici. */
async function scene(over: { ownerId?: string | null; commercialState?: string; requestDetails?: unknown } = {}) {
  const email = `persona${++n}@example.test`;
  const [contact] = await db.insert(crm.crmContacts).values({ name: "Marta Rossi", email, emailNormalized: email }).returning();
  const [lead] = await db.insert(schema.leads).values({ nome: "Marta Rossi", email, telefono: "+39 333 0000000", fonte: "preventivo", sourceKind: "preventivatore", consensoMarketing: true, contactId: contact!.id, leadScore: 55, leadScoreDetail: { ruleVersion: "test", band: "medium", reasons: [], signals: {}, at: "2026-12-12T00:00:00.000Z" } }).returning();
  const [deal] = await db.insert(crm.crmDeals).values({ contactId: contact!.id, originLeadId: lead!.id, title: "Romanzo di Marta", ownerId: over.ownerId === undefined ? "seller-1" : over.ownerId }).returning();
  await db.update(schema.leads).set({ dealId: deal!.id }).where(eq(schema.leads.id, lead!.id));
  const [quote] = await db.insert(schema.quotes).values({ leadId: lead!.id, input: { projectType: "romanzo", requestedServices: ["editing"], wordCount: 52000, urgency: "standard" }, pacchettiGenerati: [pkg], prezzoTotale: 2200, requestDetails: over.requestDetails as never }).returning();
  await db.insert(platform.quoteRecords).values({ quoteId: quote!.id, pricingVersion: "test", dealId: deal!.id, commercialState: over.commercialState ?? "estimate" });
  return { leadId: lead!.id, dealId: deal!.id, quoteId: quote!.id, contactId: contact!.id, email };
}
type Scene = Awaited<ReturnType<typeof scene>>;
let seq = 0;
const emit = (type: string, x: Scene, extra: Record<string, unknown> = {}, at = new Date()) => db.insert(crm.crmEvents).values({ type, eventKey: `${type}:${++seq}`, entityId: x.leadId, payload: { leadId: x.leadId, dealId: x.dealId, quoteId: x.quoteId, source: "preventivatore", ...extra }, createdAt: at });
const jobsOf = (x: Scene) => db.select().from(crm.hubspotSyncJobs).where(eq(crm.hubspotSyncJobs.dealKey, x.dealId));
const linkOf = async (x: Scene) => (await db.select().from(crm.hubspotLinks).where(and(eq(crm.hubspotLinks.kind, "deal"), eq(crm.hubspotLinks.localKey, x.dealId))))[0];
const alerts = async () => (await db.select().from(platform.notifications)).filter((a) => a.title.startsWith("HubSpot"));
const later = (minutes: number) => new Date(Date.now() + minutes * 60_000);
const actor = (role: "owner" | "seller"): Actor => ({ id: role === "owner" ? "admin-1" : "seller-1", name: "Prova", email: "x@example.test", roles: [role], grants: ROLE_GRANTS[role], staff: true, mfaEnabled: true, sessionCreatedAt: new Date() });
const post = (body: unknown, method = "POST") => new Request("http://x", { method, body: JSON.stringify(body), headers: { "content-type": "application/json" } });

beforeAll(async () => {
  const directory = await mkdtemp(join(tmpdir(), "proemios-hubspot-"));
  database = await PGlite.create({ dataDir: join(directory, "db") });
  for (const name of (await readdir("drizzle")).filter((f) => f.endsWith(".sql")).sort()) await database.exec(await readFile(join("drizzle", name), "utf8"));
  db = drizzle(database, { schema }); shared.db = db;
  delete process.env.VERCEL_ENV;
  Object.assign(process.env, { HUBSPOT_ACCESS_TOKEN: "synthetic-hubspot-token", HUBSPOT_PORTAL_ID: "12345", HUBSPOT_SYNC_FROM: "2000-01-01T00:00:00.000Z", HUBSPOT_SALES_OWNER_EMAIL: "vendite@example.test", APP_URL: "https://proemios.example", BETTER_AUTH_SECRET: "synthetic-secret-synthetic-secret-1234" });
  await db.insert(identity.user).values([{ id: "seller-1", name: "Venditrice", email: "vendite@example.test", emailVerified: true }, { id: "seller-2", name: "Edgar di prova", email: "edgar@example.test", emailVerified: true }, { id: "admin-1", name: "Amministratore", email: "admin@example.test", emailVerified: true }]);
  await db.insert(platform.memberships).values([{ userId: "admin-1", role: "owner" }, { userId: "seller-1", role: "seller" }, { userId: "seller-2", role: "seller" }]);
});
afterAll(async () => { await database.close(); });
beforeEach(async () => {
  clearOwnerCache();
  await db.delete(platform.platformSettings).where(eq(platform.platformSettings.key, "hubspot-sync"));
  for (const t of [crm.crmEvents, crm.hubspotSyncJobs, crm.hubspotLinks, crm.crmHubspotOwners, platform.notifications]) await db.delete(t);
});

describe("HubSpot: i dodici casi della sincronizzazione", () => {
  it("1-2. crea contatto e trattativa in «Nuovi lead», con riepilogo, collegamento protetto e attività; poi risulta allineata", async () => {
    const x = await scene(), hs = fakeHubSpot();
    await emit("lead.created", x);
    expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ synced: 1, failed: 0, incomplete: 0 });
    const [contact] = [...hs.s.contacts.values()], [deal] = hs.deals();
    expect(contact!.properties).toMatchObject({ email: x.email, firstname: "Marta", lastname: "Rossi", phone: "+39 333 0000000" });
    expect(contact!.properties.proemios_stato_consensi).toContain("promozioni via email: sì");
    expect(deal!.properties).toMatchObject({ dealname: "Proemios · Romanzo di Marta", pipeline: "default", dealstage: NEW, amount: "2200.00", hubspot_owner_id: "77", hs_priority: "medium", proemios_deal_id: x.dealId });
    for (const line of ["Progetto: romanzo", "Lunghezza: 52.000 parole", `https://proemios.example/spazio?lead=${x.leadId}`]) expect(deal!.properties.description).toContain(line);
    expect(deal!.properties.description).not.toContain(x.email);
    expect([...hs.s.tasks.values()].map((t) => t.hs_task_subject)).toEqual(["Primo contatto: Marta Rossi"]);
    expect(await linkOf(x)).toMatchObject({ portalId: "12345", hubspotId: deal!.id, discrepancies: [], adopted: false });
    expect((await linkOf(x))!.syncedAt).toBeInstanceOf(Date);
    // Solo tre proprietà personalizzate, entro le dieci del piano gratuito.
    expect(CUSTOM_PROPERTIES.length).toBe(3); expect(CUSTOM_PROPERTIES.length).toBeLessThanOrEqual(HUBSPOT_FREE_PROPERTY_LIMIT);
  });

  it("3. una nuova richiesta dello stesso contatto aggiunge un'attività, non un doppione", async () => {
    const x = await scene(), hs = fakeHubSpot();
    await emit("lead.created", x); await syncHubSpot({ fetchImpl: hs.fetch });
    const [again] = await db.insert(schema.leads).values({ nome: "Marta Rossi", email: x.email, fonte: "contatto", contactId: x.contactId, dealId: x.dealId }).returning();
    await emit("lead.created", { ...x, leadId: again!.id }, { source: "contatti" });
    await syncHubSpot({ fetchImpl: hs.fetch });
    expect([hs.s.contacts.size, hs.s.deals.size, hs.s.tasks.size]).toEqual([1, 1, 2]);
  });

  it("4. il preventivo modificato in Proemios aggiorna importo e fase", async () => {
    const x = await scene({ commercialState: "offer" }), hs = fakeHubSpot();
    await emit("lead.created", x); await syncHubSpot({ fetchImpl: hs.fetch });
    expect(hs.deals()[0]!.properties.dealstage).toBe("qualifiedtobuy");
    expect((await quoteLines(post({ label: "Revisione aggiuntiva", amount: 100 }), actor("owner"), x.quoteId)).status).toBe(201);
    await db.update(schema.quotes).set({ stato: "sent" }).where(eq(schema.quotes.id, x.quoteId));
    const [quote] = await db.select().from(schema.quotes).where(eq(schema.quotes.id, x.quoteId));
    expect(quote!.prezzoTotale).not.toBe(2200);
    expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ synced: 1 });
    expect(hs.deals()[0]!.properties).toMatchObject({ dealstage: SENT, amount: quote!.prezzoTotale!.toFixed(2) });
  });

  it("5. la riassegnazione cambia responsabile solo con un collegamento verificato; senza, lo segnala e non dichiara allineata la trattativa", async () => {
    const x = await scene(), hs = fakeHubSpot();
    await emit("lead.created", x); await syncHubSpot({ fetchImpl: hs.fetch });
    const reassign = () => leadDetail(post({ assignedTo: "seller-2" }, "PATCH"), actor("owner"), x.leadId);
    await reassign();
    expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ incomplete: 1, synced: 0 });
    expect(hs.deals()[0]!.properties.hubspot_owner_id).toBe("77");
    expect((await linkOf(x))!.discrepancies[0]!.message).toContain("Edgar di prova non è collegato");
    await db.insert(crm.crmHubspotOwners).values({ userId: "seller-2", portalId: "12345", ownerId: "4242", active: true, verifiedAt: new Date(), updatedBy: "admin-1" });
    await emit("lead.assigned", x, { ownerId: "seller-2" });
    expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ synced: 1, incomplete: 0 });
    expect(hs.deals()[0]!.properties.hubspot_owner_id).toBe("4242");
  });

  it("6-8. fase, vinta solo con incasso verificato, persa con il motivo; la perdita dalla scheda della richiesta arriva davvero", async () => {
    const x = await scene({ commercialState: "offer" }), hs = fakeHubSpot();
    await emit("lead.created", x); await syncHubSpot({ fetchImpl: hs.fetch });
    await leadDetail(post({ stage: "lost", lostReason: "Troppo caro" }, "PATCH"), actor("owner"), x.leadId);
    expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ synced: 1 });
    expect(hs.deals()[0]!.properties).toMatchObject({ dealstage: LOST, closed_lost_reason: "Chiusa in Proemios" });
    expect(hs.deals()[0]!.properties.closedate).toBeTruthy();
    await leadDetail(post({ stage: "received" }, "PATCH"), actor("owner"), x.leadId);
    await syncHubSpot({ fetchImpl: hs.fetch });
    expect(hs.deals()[0]!.properties.dealstage).toBe("qualifiedtobuy");
    // Accettata ma non pagata: non è vinta. Con l'acconto verificato sì.
    await db.update(platform.quoteRecords).set({ commercialState: "accepted", acceptedAt: new Date(), selectedTier: "consigliato" }).where(eq(platform.quoteRecords.quoteId, x.quoteId));
    await emit("quote.accepted", x); await syncHubSpot({ fetchImpl: hs.fetch });
    expect(hs.deals()[0]!.properties.dealstage).toBe(SENT);
    await db.insert(platform.paymentOrders).values({ quoteId: x.quoteId, authorId: "admin-1", tier: "consigliato", amountCents: 88000, status: "paid" });
    await emit("payment.confirmed", x); await syncHubSpot({ fetchImpl: hs.fetch });
    expect(hs.deals()[0]!.properties).toMatchObject({ dealstage: WON, amount: "2200.00", proemios_stato: "Acquisto concluso · acconto incassato · Consigliato" });
    expect(hs.s.deals.size).toBe(1);
  });

  it("9. HubSpot fermo: niente si perde e niente si consuma; dopo un'ora si avvisa una volta sola", async () => {
    const x = await scene(), hs = fakeHubSpot();
    await emit("lead.created", x);
    hs.s.fail = { match: /./, status: 503, times: 1000 };
    for (const m of [0, 10, 70, 80]) expect(await syncHubSpot({ fetchImpl: hs.fetch, now: later(m) })).toMatchObject({ waiting: 1, synced: 0, failed: 0 });
    expect((await jobsOf(x))[0]).toMatchObject({ status: "pending", attempts: 0 });
    expect(await alerts()).toHaveLength(1);
    hs.s.fail = null;
    expect(await syncHubSpot({ fetchImpl: hs.fetch, now: later(90) })).toMatchObject({ synced: 1 });
    expect((await hubSpotSyncState())!.lastError).toBeNull();
  });

  it("10. riparte dopo un errore a metà senza doppioni, anche se la risposta si è persa e la ricerca è in ritardo", async () => {
    const x = await scene(), hs = fakeHubSpot();
    hs.s.searchLag = true;
    await emit("lead.created", x);
    // HubSpot crea la trattativa ma la risposta non arriva.
    hs.s.fail = { match: /^POST \/crm\/v3\/objects\/deals$/, status: 504, times: 1, after: true };
    expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ retry: 1, synced: 0 });
    expect(hs.s.deals.size).toBe(1); expect(await linkOf(x)).toBeUndefined();
    // Prima dell'attesa prevista non si riprova.
    expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ deals: 0 });
    // Lettura parziale: decidere ora creerebbe un doppione, quindi si aspetta ancora.
    hs.s.partialRead = true;
    expect(await syncHubSpot({ fetchImpl: hs.fetch, now: later(1) })).toMatchObject({ retry: 1 });
    expect((await jobsOf(x))[0]!.attempts).toBe(2);
    hs.s.partialRead = false;
    // L'attività è l'ultimo passo: se cade lì, la trattativa resta quella.
    hs.s.fail = { match: /^POST \/crm\/v3\/objects\/tasks$/, status: 500, times: 1 };
    expect(await syncHubSpot({ fetchImpl: hs.fetch, now: later(5) })).toMatchObject({ retry: 1 });
    expect(await syncHubSpot({ fetchImpl: hs.fetch, now: later(60) })).toMatchObject({ synced: 1 });
    expect([hs.s.contacts.size, hs.s.deals.size, hs.s.tasks.size]).toEqual([1, 1, 1]);
  });

  it("11. la stessa richiesta ripetuta, anche ripartendo da zero, non cambia niente", async () => {
    const x = await scene(), hs = fakeHubSpot();
    await emit("lead.created", x); await emit("lead.created", x);
    await syncHubSpot({ fetchImpl: hs.fetch });
    const before = JSON.stringify(hs.deals()[0]!.properties);
    // Perdita totale dello stato locale (coda e collegamenti): si ritrova la stessa trattativa.
    await db.delete(crm.hubspotSyncJobs); await db.delete(crm.hubspotLinks);
    expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ synced: 1 });
    expect([hs.s.contacts.size, hs.s.deals.size, hs.s.tasks.size]).toEqual([1, 1, 1]);
    expect(JSON.stringify(hs.deals()[0]!.properties)).toBe(before);
  });

  it("12. modifiche nei due sistemi: la più recente in HubSpot non si sovrascrive in silenzio, la più recente in Proemios passa", async () => {
    const x = await scene(), hs = fakeHubSpot();
    await emit("lead.created", x); await syncHubSpot({ fetchImpl: hs.fetch });
    const deal = hs.deals()[0]!;
    // Il commerciale sposta tra fasi aperte e scrive un suo prossimo passo: restano i suoi.
    hs.set(deal, { dealstage: "decisionmakerboughtin", hs_next_step: "Sentire giovedì" }, Date.now());
    await reconcileHubSpot();
    expect(await syncHubSpot({ fetchImpl: hs.fetch, now: later(1) })).toMatchObject({ synced: 1 });
    expect(deal.properties).toMatchObject({ dealstage: "decisionmakerboughtin", hs_next_step: "Sentire giovedì" });
    // Persa in Proemios, ma nel frattempo (dopo) spostata in HubSpot: nessuna sovrascrittura, si segnala.
    await leadDetail(post({ stage: "lost", lostReason: "Rinuncia" }, "PATCH"), actor("owner"), x.leadId);
    hs.set(deal, { dealstage: SENT }, Date.now() + 3600_000);
    expect(await syncHubSpot({ fetchImpl: hs.fetch, now: later(2) })).toMatchObject({ incomplete: 1, synced: 0 });
    expect(deal.properties.dealstage).toBe(SENT);
    expect((await linkOf(x))!.discrepancies).toMatchObject([{ field: "dealstage", proemios: LOST, hubspot: SENT }]);
    expect((await alerts()).map((a) => a.userId).sort()).toEqual(["admin-1", "seller-1"]);
    // Il controllo successivo la tiene «da controllare» senza ripetere l'avviso.
    await reconcileHubSpot();
    expect(await syncHubSpot({ fetchImpl: hs.fetch, now: later(3) })).toMatchObject({ incomplete: 1 });
    expect(await alerts()).toHaveLength(2);
    // Solo chi gestisce i collegamenti decide; la decisione riporta «persa».
    vi.stubGlobal("fetch", hs.fetch);
    try {
      await expect(hubSpotSyncRoute(post({ action: "use_proemios", dealId: x.dealId, field: "dealstage" }), actor("seller"))).rejects.toMatchObject({ status: 403 });
      expect(await (await hubSpotSyncRoute(post({ action: "use_proemios", dealId: x.dealId, field: "dealstage" }), actor("owner"))).json()).toMatchObject({ result: { synced: 1 } });
    } finally { vi.unstubAllGlobals(); }
    expect(deal.properties.dealstage).toBe(LOST); expect((await linkOf(x))!.discrepancies).toEqual([]);
    // Al contrario: chiusa in HubSpot prima, riaperta dopo in Proemios → passa Proemios.
    hs.set(deal, { dealstage: WON }, Date.now() - 3600_000);
    await leadDetail(post({ stage: "received" }, "PATCH"), actor("owner"), x.leadId);
    expect(await syncHubSpot({ fetchImpl: hs.fetch, now: later(4) })).toMatchObject({ synced: 1 });
    expect(deal.properties.dealstage).toBe(NEW);
  });
});

describe("HubSpot: casi che non devono passare in silenzio", () => {
  it("una chiusura fatta solo in HubSpot viene segnalata, anche durante una negoziazione", async () => {
    for (const stage of [null, "negotiation"]) {
      const x = await scene(), hs = fakeHubSpot();
      await emit("lead.created", x); await syncHubSpot({ fetchImpl: hs.fetch });
      if (stage) { await leadDetail(post({ stage }, "PATCH"), actor("owner"), x.leadId); await syncHubSpot({ fetchImpl: hs.fetch }); }
      hs.set(hs.deals()[0]!, { dealstage: WON }, Date.now() + 1000);
      await reconcileHubSpot();
      expect(await syncHubSpot({ fetchImpl: hs.fetch, now: later(1) })).toMatchObject({ incomplete: 1 });
      expect(hs.deals()[0]!.properties.dealstage).toBe(WON);
      await db.delete(crm.crmEvents); await db.delete(crm.hubspotSyncJobs); await db.delete(crm.hubspotLinks);
    }
  });

  it("un «ok» di HubSpot senza la modifica non basta; dopo gli ultimi tentativi serve una persona e il controllo giornaliero riprova", async () => {
    const x = await scene(), hs = fakeHubSpot();
    await emit("lead.created", x); await syncHubSpot({ fetchImpl: hs.fetch });
    await leadDetail(post({ stage: "lost", lostReason: "Rinuncia" }, "PATCH"), actor("owner"), x.leadId);
    hs.s.ignoreField = "dealstage";
    for (let i = 1; i <= 7; i++) expect(await syncHubSpot({ fetchImpl: hs.fetch, now: later(i * 500) })).toMatchObject({ retry: 1, synced: 0 });
    expect(await syncHubSpot({ fetchImpl: hs.fetch, now: later(5000) })).toMatchObject({ failed: 1 });
    expect((await alerts())[0]!.body).toContain("HubSpot non ha confermato: Fase");
    hs.s.ignoreField = null;
    expect(await reconcileHubSpot()).toBe(1);
    expect(await syncHubSpot({ fetchImpl: hs.fetch, now: later(5001) })).toMatchObject({ synced: 1 });
    expect(hs.deals()[0]!.properties.dealstage).toBe(LOST);
    expect((await jobsOf(x)).every((j) => j.status === "synced")).toBe(true);
  });

  it("collega la trattativa già aperta dal commerciale senza cambiarne titolo, fase, importo e note", async () => {
    const x = await scene(), hs = fakeHubSpot();
    const c = hs.rec({ email: x.email, firstname: "Marta R." }); hs.s.contacts.set(c.id, c);
    const mine = hs.rec({ pipeline: "default", dealstage: "appointmentscheduled", dealname: "Aperta dal commerciale", amount: "990", description: "Note mie" }, [c.id]); hs.s.deals.set(mine.id, mine);
    await emit("lead.created", x);
    expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ synced: 1 });
    expect(hs.s.deals.size).toBe(1);
    expect(mine.properties).toMatchObject({ proemios_deal_id: x.dealId, dealname: "Aperta dal commerciale", dealstage: "appointmentscheduled", amount: "990", description: "Note mie", hubspot_owner_id: "77" });
    expect(c.properties.firstname).toBe("Marta R."); expect((await linkOf(x))!.adopted).toBe(true);
  });

  it("un record eliminato in HubSpot non si ricrea da solo, solo su decisione di una persona", async () => {
    const x = await scene(), hs = fakeHubSpot();
    await emit("lead.created", x); await syncHubSpot({ fetchImpl: hs.fetch });
    hs.s.deals.clear();
    await emit("quote.updated", x);
    expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ failed: 1 });
    expect(hs.s.deals.size).toBe(0);
    expect(await reconcileHubSpot()).toBe(0);
    vi.stubGlobal("fetch", hs.fetch);
    try { await hubSpotSyncRoute(post({ action: "retry", dealId: x.dealId }), actor("owner")); } finally { vi.unstubAllGlobals(); }
    expect(hs.s.deals.size).toBe(1); expect((await linkOf(x))!.hubspotId).toBe(hs.deals()[0]!.id);
  });

  it("chiave senza permessi: la coda aspetta senza consumare tentativi e avvisa subito", async () => {
    const x = await scene(), hs = fakeHubSpot();
    await emit("lead.created", x);
    hs.s.fail = { match: /contacts/, status: 403, times: 1000 };
    for (let i = 0; i < 10; i++) expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ waiting: 1, failed: 0 });
    expect((await jobsOf(x))[0]).toMatchObject({ status: "pending", attempts: 0 }); expect(await alerts()).toHaveLength(1);
  });

  it("un contatto anonimizzato in Proemios non torna in HubSpot e chi non c'è non viene creato da un cambio di consenso", async () => {
    const x = await scene(), hs = fakeHubSpot();
    await emit("consent.changed", x);
    expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ skipped: 1 });
    await emit("lead.created", x);
    await db.update(schema.leads).set({ email: "anonimo-1@anonimizzato.invalid" }).where(eq(schema.leads.id, x.leadId));
    expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ skipped: 1 });
    expect([hs.s.contacts.size, hs.s.deals.size]).toEqual([0, 0]);
  });

  it("una revoca arriva in HubSpot e un evento vecchio non riporta indietro il consenso", async () => {
    const x = await scene(), hs = fakeHubSpot();
    await emit("lead.created", x); await syncHubSpot({ fetchImpl: hs.fetch });
    await db.insert(platform.consentRecords).values({ email: x.email, leadId: x.leadId, purpose: "marketing", channel: "all", status: "revoked", noticeVersion: "test", textVersion: "test", source: "preferenze" });
    await emit("consent.changed", x); await emit("lead.created", x, {}, new Date(Date.now() - 86400_000));
    await syncHubSpot({ fetchImpl: hs.fetch });
    for (const part of ["Consenso promozionale revocato", "promozioni via email: revocato"]) expect([...hs.s.contacts.values()][0]!.properties.proemios_stato_consensi).toContain(part);
  });

  it("riporta nel riepilogo servizi aggiuntivi, lavorazione e percorso, con il valore comprensivo degli extra a prezzo fisso", async () => {
    const x = await scene({ requestDetails: { extras: ["copertina-cartacea", "traduzione"], genre: "narrativa", processing: "human_only", lengthUnit: "parole", journey: "consultation", vat: { vatMode: "excluded", vatRateBps: 2200 }, extrasSummary: { catalogVersion: "test", pricedCents: 12000, onRequest: ["Traduzione"], lines: [{ key: "copertina-cartacea", name: "Copertina per la stampa", unit: "flat", quantity: 1, unitPriceCents: 12000, amountCents: 12000 }, { key: "traduzione", name: "Traduzione", unit: "per_cartella", quantity: 173.4, unitPriceCents: null, amountCents: null }] }, totals: { baseCents: 220000, extrasCents: 12000, netCents: 232000, taxCents: 51040, grossCents: 283040 } } });
    const hs = fakeHubSpot();
    await emit("lead.created", x); await emit("lead.feedback", x, { reason: "Prezzo" });
    await syncHubSpot({ fetchImpl: hs.fetch });
    expect(hs.deals()[0]!.properties).toMatchObject({ amount: "2320.00", hs_next_step: "Fissare il colloquio di approfondimento" });
    for (const line of ["Genere: Narrativa", "Lavorazione: Solo lavorazione umana, senza AI generativa", "Traduzione (su preventivo)", "Motivo indicato dal cliente: Prezzo"]) expect(hs.deals()[0]!.properties.description).toContain(line);
  });
});

describe("HubSpot: portale e configurazione", () => {
  it("resta spento in anteprima, senza token e senza portale; al primo avvio parte da adesso", async () => {
    const x = await scene(), hs = fakeHubSpot(), off = { skipped: "HubSpot non configurato" };
    await emit("lead.created", x, {}, new Date("2020-01-01T00:00:00Z"));
    const without = async (key: string, work: () => Promise<void>) => { const v = process.env[key]; delete process.env[key]; try { await work(); } finally { process.env[key] = v; } };
    await without("HUBSPOT_SYNC_FROM", async () => { expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ deals: 0 }); });
    process.env.VERCEL_ENV = "preview";
    try {
      expect(await syncHubSpot({ fetchImpl: hs.fetch })).toEqual(off);
      process.env.HUBSPOT_SYNC_PREVIEW = "0";
      expect(await syncHubSpot({ fetchImpl: hs.fetch })).toEqual(off); expect(await reconcileHubSpot()).toBe(0);
    } finally { delete process.env.VERCEL_ENV; delete process.env.HUBSPOT_SYNC_PREVIEW; }
    for (const key of ["HUBSPOT_ACCESS_TOKEN", "HUBSPOT_PORTAL_ID"]) await without(key, async () => { expect(await syncHubSpot({ fetchImpl: hs.fetch })).toEqual(off); });
    expect(hs.s.calls).toHaveLength(0);
  });

  it("non opera mai su un portale diverso da quello autorizzato e non si sovrappone a un altro giro", async () => {
    const x = await scene(), hs = fakeHubSpot();
    await emit("lead.created", x);
    hs.s.portalId = 148973952;
    expect(String((await syncHubSpot({ fetchImpl: hs.fetch }) as { blocked?: string }).blocked)).toContain("non a quello autorizzato");
    expect(hs.s.calls).toEqual(["GET /account-info/v3/details"]);
    await db.insert(crm.jobLocks).values({ job: "hubspot-sync", owner: "altro", lockedUntil: new Date(Date.now() + 60_000) });
    try { expect(await syncHubSpot({ fetchImpl: hs.fetch })).toEqual({ skipped: "sincronizzazione già in corso" }); } finally { await db.delete(crm.jobLocks); }
    hs.s.portalId = 12345;
    expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ synced: 1 });
  });

  it("si ferma prima di scrivere se manca una proprietà essenziale o una fase, o se «persa» non chiude; senza la secondaria va avanti e lo dice", async () => {
    const x = await scene();
    await emit("lead.created", x);
    const full = fakeHubSpot(); full.s.customLimit = 1;
    expect(String((await syncHubSpot({ fetchImpl: full.fetch }) as { blocked?: string }).blocked)).toContain("proemios_stato_consensi");
    expect(full.s.contacts.size).toBe(0);
    for (const change of [(s: ReturnType<typeof fakeHubSpot>["s"]) => { s.stages = s.stages.filter((t) => t.id !== LOST); }, (s: ReturnType<typeof fakeHubSpot>["s"]) => { s.stages.find((t) => t.id === LOST)!.metadata.isClosed = "false"; }]) {
      const hs = fakeHubSpot(); change(hs.s);
      expect(String((await syncHubSpot({ fetchImpl: hs.fetch }) as { blocked?: string }).blocked)).toContain("HUBSPOT_DEAL_STAGE_LOST=closedlost");
      expect(hs.s.calls.some((c) => c.startsWith("POST"))).toBe(false);
    }
    const tight = fakeHubSpot(); for (let i = 0; i < 8; i++) tight.s.props.deals!.add(`altra_${i}`);
    expect(await syncHubSpot({ fetchImpl: tight.fetch })).toMatchObject({ synced: 1 });
    expect((await hubSpotSyncState())!.missingProperties).toEqual(["proemios_stato"]);
  });

  it("collega un venditore a un responsabile HubSpot solo dopo la conferma dell'API Owners", async () => {
    const hs = fakeHubSpot();
    setHubSpotOwnersFetch(hs.fetch);
    const put = (ownerId: string) => hubspotOwnerMapping(post({ ownerId }, "PUT"), actor("owner"), "seller-2");
    try {
      await expect(put("9999")).rejects.toMatchObject({ code: "OWNER_NOT_FOUND" });
      hs.s.portalId = 1;
      await expect(put("4242")).rejects.toMatchObject({ code: "HUBSPOT_WRONG_PORTAL" });
      hs.s.portalId = 12345;
      expect((await put("4242")).status).toBe(200);
      expect((await db.select().from(crm.crmHubspotOwners))[0]).toMatchObject({ portalId: "12345", ownerId: "4242", ownerEmail: "edgar@example.test", active: true });
      const x = await scene({ ownerId: "seller-2" });
      await emit("lead.created", x); await syncHubSpot({ fetchImpl: hs.fetch });
      expect(hs.deals()[0]!.properties.hubspot_owner_id).toBe("4242");
      await hubspotOwnerMapping(new Request("http://x", { method: "DELETE" }), actor("owner"), "seller-2");
      expect((await db.select().from(crm.crmHubspotOwners))[0]!.active).toBe(false);
      expect((await db.select().from(platform.auditEvents).where(eq(platform.auditEvents.action, "hubspot.owner_linked")))).toHaveLength(1);
    } finally { setHubSpotOwnersFetch(undefined); }
  });

  it("legge portale, fasi, proprietà e permessi per la diagnostica senza scrivere niente", async () => {
    const hs = fakeHubSpot();
    hs.s.props.deals!.add("altra_uno");
    hs.s.fail = { match: /objects\/tasks$/, status: 403, times: 1000 };
    const { diagnostics } = await import("@/lib/platform/diagnostics");
    const item = async () => { setHubSpotOwnersFetch(hs.fetch); return (await diagnostics()).find((i) => i.key === "hubspot_portal")!; };
    try {
      const denied = await item();
      expect(denied.state).toBe("error"); expect(denied.detail).toContain("non può leggere: attività");
      hs.s.fail = null;
      const ok = await item();
      expect(ok.state).toBe("verified");
      expect(ok.detail).toContain("nuova richiesta → «Nuovi lead»");
      expect(ok.detail).toContain("altre proprietà personalizzate di contatti e trattative: 1");
      expect(hs.s.calls.every((c) => c.startsWith("GET"))).toBe(true);
      hs.s.portalId = 148973952;
      expect((await item()).detail).toContain("non a quello autorizzato");
    } finally { setHubSpotOwnersFetch(undefined); }
  });

  it("schedules tasks inside working hours (Mon-Fri 10-17, Rome)", () => {
    // Venerdì 16:00 a Roma + 4 ore lavorative → lunedì 13:00.
    const due = businessDue(new Date("2026-11-13T15:00:00Z"), 4);
    expect(due.toISOString()).toBe("2026-11-16T12:00:00.000Z");
  });
});
