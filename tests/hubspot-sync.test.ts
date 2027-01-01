/**
 * Sincronizzazione verso HubSpot su un database PGlite con le migrazioni reali
 * e un HubSpot simulato in memoria. Nessuna chiamata reale: il servizio vero
 * resta da verificare con il token della app privata.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import { mkdtemp, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as schema from "@/db/schema";
import * as platform from "@/db/platform-schema";
import * as crm from "@/db/crm-schema";
import * as identity from "@/db/auth-schema";
import { businessDue } from "@/lib/platform/hubspot";
import { buildRequestDetails, quoteDetailsSchema, defaultServiceCatalog } from "@/lib/service-catalog";

const shared = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("@/db", () => ({ getDb: () => shared.db, dbConfigurato: () => true }));
import { syncHubSpot, hubSpotSyncState } from "@/lib/platform/hubspot-sync";
import { hubspotOwnerMapping, setHubSpotOwnersFetch } from "@/lib/platform/hubspot-owners";
import { ROLE_GRANTS } from "@/lib/platform/permissions";
import type { Actor } from "@/lib/platform/access";

let database: PGlite;
let db: ReturnType<typeof drizzle<typeof schema>>;

/** HubSpot in memoria: solo gli endpoint usati dalla sincronizzazione. */
function fakeHubSpot() {
  const s = {
    props: { contacts: new Set<string>(["email", "firstname", "lastname", "phone"]), deals: new Set<string>(["dealname", "amount", "pipeline", "dealstage"]) } as Record<string, Set<string>>,
    contacts: new Map<string, { id: string; properties: Record<string, unknown> }>(),
    deals: new Map<string, { id: string; properties: Record<string, unknown>; contacts: Set<string>; lines: string[]; tasks: string[] }>(),
    lines: new Map<string, Record<string, unknown>>(),
    tasks: new Map<string, Record<string, unknown>>(),
    owners: [{ id: "o-ops", email: "alberto@example.test" }, { id: "o-sales", email: "vendite@example.test" }, { id: "4242", email: "edgar@example.test" }],
    portalId: 12345 as number,
    calls: [] as string[],
    failNext: 0,
    deniedProperty: null as string | null,
    seq: 0,
  };
  const id = () => String(++s.seq);
  const reply = (body: unknown, status = 200) => new Response(body === undefined ? null : JSON.stringify(body), { status });
  const impl = async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input));
    const method = init?.method ?? "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    const path = url.pathname;
    s.calls.push(`${method} ${path}`);
    if (s.failNext > 0 && path !== "/account-info/v3/details") { s.failNext--; return reply({ message: "rate limit" }, 429); }
    let m: RegExpMatchArray | null;
    if (method === "GET" && path === "/account-info/v3/details") return reply({ portalId: s.portalId });
    if (method === "GET" && (m = path.match(/^\/crm\/v3\/owners\/(\w+)$/))) { const o = s.owners.find((x) => x.id === m![1]); return o ? reply(o) : reply({ message: "not found" }, 404); }
    if (method === "GET" && (m = path.match(/^\/crm\/v3\/properties\/(contacts|deals)$/))) return reply({ results: [...s.props[m[1]!]!].map((name) => ({ name })) });
    if (method === "POST" && /^\/crm\/v3\/properties\/(contacts|deals)\/groups$/.test(path)) return reply({}, 201);
    if (method === "POST" && (m = path.match(/^\/crm\/v3\/properties\/(contacts|deals)$/))) { if (body.name === s.deniedProperty) return reply({ message: "missing scope" }, 403); s.props[m[1]!]!.add(body.name); return reply({}, 201); }
    if (method === "POST" && path === "/crm/v3/objects/contacts/batch/upsert") {
      const input0 = body.inputs[0];
      const existing = s.contacts.get(input0.id) ?? { id: id(), properties: {} };
      Object.assign(existing.properties, input0.properties);
      s.contacts.set(input0.id, existing);
      return reply({ results: [{ id: existing.id }] });
    }
    if (method === "GET" && path === "/crm/v3/owners") return reply({ results: s.owners.filter((o) => o.email === url.searchParams.get("email")) });
    if (method === "POST" && path === "/crm/v3/objects/deals/search") {
      const f = body.filterGroups[0].filters[0];
      return reply({ results: [...s.deals.values()].filter((d) => d.properties[f.propertyName] === f.value).map((d) => ({ id: d.id, properties: { ...d.properties, hs_is_closed: String(d.properties.dealstage === "closedwon") } })) });
    }
    if (method === "GET" && (m = path.match(/^\/crm\/v4\/objects\/contacts\/(\w+)\/associations\/deals$/))) return reply({ results: [...s.deals.values()].filter((d) => d.contacts.has(m![1]!)).map((d) => ({ toObjectId: d.id })) });
    if (method === "POST" && path === "/crm/v3/objects/deals/batch/read") return reply({ results: body.inputs.map((i: { id: string }) => s.deals.get(i.id)).filter(Boolean).map((d: { id: string; properties: Record<string, unknown> }) => ({ id: d.id, properties: { ...d.properties, hs_is_closed: String(d.properties.dealstage === "closedwon") } })) });
    if (method === "POST" && path === "/crm/v3/objects/deals") {
      const d = { id: id(), properties: { ...body.properties }, contacts: new Set<string>(body.associations.map((a: { to: { id: string } }) => a.to.id)), lines: [] as string[], tasks: [] as string[] };
      s.deals.set(d.id, d);
      return reply({ id: d.id }, 201);
    }
    if (method === "PATCH" && (m = path.match(/^\/crm\/v3\/objects\/deals\/(\w+)$/))) { Object.assign(s.deals.get(m[1]!)!.properties, body.properties); return reply({ id: m[1] }); }
    if (method === "PUT" && (m = path.match(/^\/crm\/v4\/objects\/deals\/(\w+)\/associations\/default\/contacts\/(\w+)$/))) { s.deals.get(m[1]!)!.contacts.add(m[2]!); return reply({}); }
    if (method === "GET" && (m = path.match(/^\/crm\/v4\/objects\/deals\/(\w+)\/associations\/(line_items|tasks)$/))) {
      const d = s.deals.get(m[1]!)!;
      return reply({ results: (m[2] === "tasks" ? d.tasks : d.lines).map((x) => ({ toObjectId: x })) });
    }
    if (method === "POST" && path === "/crm/v3/objects/line_items/batch/read") return reply({ results: body.inputs.map((i: { id: string }) => ({ properties: s.lines.get(i.id) })) });
    if (method === "POST" && path === "/crm/v3/objects/line_items/batch/create") {
      for (const input of body.inputs) { const lid = id(); s.lines.set(lid, input.properties); s.deals.get(input.associations[0].to.id)!.lines.push(lid); }
      return reply({ results: [] }, 201);
    }
    if (method === "POST" && path === "/crm/v3/objects/tasks/batch/read") return reply({ results: body.inputs.map((i: { id: string }) => ({ properties: s.tasks.get(i.id) })) });
    if (method === "POST" && path === "/crm/v3/objects/tasks") {
      const tid = id();
      s.tasks.set(tid, body.properties);
      for (const a of body.associations) if (s.deals.has(a.to.id) && a.types[0].associationTypeId === 216) s.deals.get(a.to.id)!.tasks.push(tid);
      return reply({ id: tid }, 201);
    }
    return reply({ message: `non simulato: ${method} ${path}` }, 400);
  };
  return { s, fetch: impl as unknown as typeof fetch };
}

const pkg = { tier: "consigliato", name: "Consigliato", headline: "", recommended: true, lineItems: [{ key: "editing", label: "Editing professionale", amount: 1800 }, { key: "layout", label: "Impaginazione cartacea", amount: 400 }], includes: [], excludes: [], subtotal: 2200, total: 2200, deposit: 880 };
let leadId: string, quoteId: string, dealId: string, sellerId: string;

beforeAll(async () => {
  const directory = await mkdtemp(join(tmpdir(), "proemios-hubspot-"));
  database = await PGlite.create({ dataDir: join(directory, "db") });
  for (const name of (await readdir("drizzle")).filter((n) => n.endsWith(".sql")).sort()) await database.exec(await readFile(join("drizzle", name), "utf8"));
  db = drizzle(database, { schema }); shared.db = db;
  delete process.env.VERCEL_ENV;
  Object.assign(process.env, { HUBSPOT_ACCESS_TOKEN: "synthetic-hubspot-token", HUBSPOT_PORTAL_ID: "12345", HUBSPOT_SYNC_FROM: "2000-01-01T00:00:00.000Z", HUBSPOT_OPS_OWNER_EMAIL: "alberto@example.test", HUBSPOT_SALES_OWNER_EMAIL: "vendite@example.test" });
  const [seller] = await db.insert(identity.user).values({ id: "seller-1", name: "Venditrice", email: "vendite@example.test", emailVerified: true }).returning();
  sellerId = seller!.id;
  const [lead] = await db.insert(schema.leads).values({ nome: "Marta Rossi", email: "Marta.Rossi@example.test", telefono: "+39 333 0000000", fonte: "preventivo", consensoMarketing: true, attribution: { utmSource: "google", utmMedium: "cpc", utmCampaign: "lancio-dicembre", landingPath: "/servizi/editing" }, leadScore: 55, leadScoreDetail: { ruleVersion: "test", band: "medium", reasons: [{ key: "base", label: "Richiesta ricevuta", points: 10 }, { key: "quoteGenerated", label: "Preventivo generato e salvato", points: 10 }], signals: {}, at: "2026-12-12T00:00:00.000Z" } }).returning();
  leadId = lead!.id;
  const [contact] = await db.insert(crm.crmContacts).values({ name: "Marta Rossi", email: "marta.rossi@example.test", emailNormalized: "marta.rossi@example.test" }).returning();
  const [deal] = await db.insert(crm.crmDeals).values({ contactId: contact!.id, title: "Romanzo di Marta", ownerId: sellerId }).returning();
  dealId = deal!.id;
  const [quote] = await db.insert(schema.quotes).values({ leadId, input: { projectType: "romanzo", requestedServices: ["editing", "layout"], wordCount: 52000, urgency: "standard" }, pacchettiGenerati: [pkg], prezzoTotale: 2200 }).returning();
  quoteId = quote!.id;
  await db.insert(platform.quoteRecords).values({ quoteId, pricingVersion: "test", dealId, selectedTier: "consigliato" });
});
afterAll(async () => { await database.close(); });
beforeEach(async () => { await db.delete(platform.platformSettings).where(eq(platform.platformSettings.key, "hubspot-sync")); await db.delete(crm.crmEvents); });

const emit = (type: string, key: string, payload: Record<string, unknown>, at: Date) => db.insert(crm.crmEvents).values({ type, eventKey: `${type}:${key}`, entityId: key, payload, createdAt: at });

describe("HubSpot: from platform events to the sales CRM", () => {
  it("uses at most ten compact custom properties and preserves attribution and operational context", async () => {
    const t0 = new Date("2026-11-12T09:00:00Z");
    await emit("lead.created", leadId, { leadId, dealId, source: "preventivatore" }, t0);
    const hs = fakeHubSpot();
    vi.stubEnv("HUBSPOT_SCHEMA_MODE", "compact");
    try {
      expect(await syncHubSpot({ fetchImpl: hs.fetch, now: t0 })).toMatchObject({ processed: 1, failed: 0 });
      const names = [...hs.s.props.contacts!, ...hs.s.props.deals!].filter(n => n.startsWith("proemios_"));
      expect(names).toHaveLength(10);
      expect(hs.s.contacts.get("marta.rossi@example.test")!.properties).toMatchObject({ proemios_utm_source: "google", proemios_utm_campaign: "lancio-dicembre" });
      const deal = [...hs.s.deals.values()][0]!;
      expect(deal.properties).toMatchObject({ proemios_deal_id: dealId, proemios_priorita: "Priorità media" });
      expect(hs.s.tasks.get(deal.tasks[0]!)!.hs_task_body).toContain("Campagna: lancio-dicembre");
      expect(await syncHubSpot({ fetchImpl: hs.fetch, now: t0 })).toMatchObject({ processed: 0 });
    } finally { vi.unstubAllEnvs(); }
  });

  it("stops compact sync when an essential consent field cannot be created", async () => {
    const t0 = new Date("2026-11-12T09:00:00Z");
    await emit("lead.created", leadId, { leadId, dealId, source: "preventivatore" }, t0);
    const hs = fakeHubSpot();
    hs.s.deniedProperty = "proemios_non_contattare";
    vi.stubEnv("HUBSPOT_SCHEMA_MODE", "compact");
    try {
      expect(await syncHubSpot({ fetchImpl: hs.fetch, now: t0 })).toMatchObject({ processed: 0, failed: 0, waiting: 1 });
      expect(hs.s.contacts.size).toBe(0);
      expect(hs.s.props.contacts!.has("proemios_utm_campaign")).toBe(false);
    } finally { vi.unstubAllEnvs(); }
  });

  it("creates contact, deal and first-contact task; closes it as won on the deposit with lines and a production task; never duplicates", async () => {
    const t0 = new Date("2026-11-12T09:00:00Z");
    await emit("lead.created", leadId, { leadId, dealId, source: "preventivatore" }, t0);
    await emit("quote.accepted", quoteId, { quoteId, dealId, tier: "consigliato" }, new Date(t0.getTime() + 1000));
    await emit("payment.confirmed", "pi_1", { quoteId, dealId, kind: "deposit", sequence: 1, amountCents: 88000 }, new Date(t0.getTime() + 2000));
    const hs = fakeHubSpot();
    expect(await syncHubSpot({ fetchImpl: hs.fetch, now: t0 })).toMatchObject({ processed: 3, failed: 0 });
    const contact = hs.s.contacts.get("marta.rossi@example.test")!;
    expect(contact.properties).toMatchObject({ firstname: "Marta", lastname: "Rossi", proemios_origine: "preventivatore", proemios_lead_id: leadId, proemios_utm_source: "google", proemios_utm_medium: "cpc", proemios_utm_campaign: "lancio-dicembre", proemios_landing: "/servizi/editing", proemios_consenso_marketing: "sì" });
    expect(hs.s.deals.size).toBe(1);
    const deal = [...hs.s.deals.values()][0]!;
    expect(deal.properties).toMatchObject({ dealname: "Proemios · Romanzo di Marta", pipeline: "default", dealstage: "closedwon", amount: "2200.00", proemios_deal_id: dealId, proemios_quote_id: quoteId, proemios_pacchetto: "Consigliato", proemios_stato: "acconto incassato", hubspot_owner_id: "o-sales" });
    expect(deal.properties.proemios_incassi).toContain("acconto: € 880,00");
    // Dati commerciali per chi vende: cosa chiede, quanto è lungo, quanto vale, con che priorità.
    expect(deal.properties).toMatchObject({ proemios_tipo_progetto: "romanzo", proemios_servizi_richiesti: "editing, layout", proemios_urgenza: "standard", proemios_preventivo_totale: "2200.00", proemios_punteggio: 55, proemios_priorita: "Priorità media", proemios_motivi_punteggio: "Richiesta ricevuta; Preventivo generato e salvato" });
    expect(deal.properties.proemios_lunghezza).toBe("52.000 parole · circa 312.000 battute · circa 173,4 cartelle · circa 174 pagine");
    expect(deal.lines.map((l) => hs.s.lines.get(l)!.name)).toEqual(["Editing professionale", "Impaginazione cartacea"]);
    const tasks = deal.tasks.map((t) => hs.s.tasks.get(t)!);
    expect(tasks.map((t) => t.hs_task_subject)).toEqual(["Primo contatto: Marta Rossi", "Acconto incassato: avvia la produzione · Marta Rossi"]);
    expect(tasks[0]!.hubspot_owner_id).toBe("o-sales"); expect(tasks[1]!.hubspot_owner_id).toBe("o-ops");
    // Le proprietà proemios_* sono state create.
    expect(hs.s.props.deals!.has("proemios_deal_id")).toBe(true);
    // Un secondo giro non rifà nulla; ripartendo da capo nulla si duplica.
    expect(await syncHubSpot({ fetchImpl: hs.fetch, now: t0 })).toMatchObject({ processed: 0 });
    await db.delete(platform.platformSettings).where(eq(platform.platformSettings.key, "hubspot-sync"));
    expect(await syncHubSpot({ fetchImpl: hs.fetch, now: t0 })).toMatchObject({ processed: 3 });
    expect(hs.s.deals.size).toBe(1); expect(deal.lines).toHaveLength(2); expect(deal.tasks).toHaveLength(2);
  });

  it("links the deal a seller already opened in HubSpot instead of creating a duplicate", async () => {
    const hs = fakeHubSpot();
    const cid = "900";
    hs.s.contacts.set("marta.rossi@example.test", { id: cid, properties: {} });
    hs.s.deals.set("901", { id: "901", properties: { pipeline: "default", dealstage: "qualifiedtobuy", dealname: "Aperta dal commerciale" }, contacts: new Set([cid]), lines: [], tasks: [] });
    await emit("lead.created", `${leadId}-b`, { leadId, dealId, source: "telefono" }, new Date("2026-11-12T09:00:00Z"));
    await syncHubSpot({ fetchImpl: hs.fetch });
    expect(hs.s.deals.size).toBe(1);
    expect(hs.s.deals.get("901")!.properties).toMatchObject({ proemios_deal_id: dealId, dealname: "Aperta dal commerciale" });
  });

  it("waits and retries in order when HubSpot is busy, then records a permanent failure without blocking the queue", async () => {
    const hs = fakeHubSpot();
    await emit("lead.created", `${leadId}-c`, { leadId, dealId, source: "sito" }, new Date("2026-11-12T09:00:00Z"));
    hs.s.failNext = 1;
    expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ processed: 0, failed: 0, waiting: 1 });
    expect((await hubSpotSyncState())!.attempts).not.toEqual({});
    expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ processed: 1 });
    // Un evento senza dati corrispondenti in Proemios viene saltato e non blocca i successivi.
    await emit("payment.confirmed", "pi_bad", { quoteId: "00000000-0000-0000-0000-000000000000", dealId, kind: "deposit", sequence: 1, amountCents: 1 }, new Date("2026-11-12T09:00:05Z"));
    await emit("quote.accepted", `${quoteId}-c`, { quoteId, dealId, tier: "consigliato" }, new Date("2026-11-12T09:00:06Z"));
    expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ processed: 2, failed: 0 });
  });

  it("starts from now on first run and stays off in previews and without a token", async () => {
    const hs = fakeHubSpot();
    await emit("lead.created", `${leadId}-old`, { leadId, dealId }, new Date("2020-01-01T00:00:00Z"));
    const from = process.env.HUBSPOT_SYNC_FROM; delete process.env.HUBSPOT_SYNC_FROM;
    try {
      expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ processed: 0 });
      expect(hs.s.calls).toHaveLength(0);
    } finally { process.env.HUBSPOT_SYNC_FROM = from; }
    process.env.VERCEL_ENV = "preview";
    try { expect(await syncHubSpot({ fetchImpl: hs.fetch })).toEqual({ skipped: "HubSpot non configurato" }); } finally { delete process.env.VERCEL_ENV; }
    const token = process.env.HUBSPOT_ACCESS_TOKEN; delete process.env.HUBSPOT_ACCESS_TOKEN;
    try { expect(await syncHubSpot({ fetchImpl: hs.fetch })).toEqual({ skipped: "HubSpot non configurato" }); } finally { process.env.HUBSPOT_ACCESS_TOKEN = token; }
  });

  it("tracks checkout attempts and abandoned orders without treating them as sales", async () => {
    const t0 = new Date();
    const [order] = await db.insert(platform.paymentOrders).values({ quoteId, authorId: sellerId, tier: "consigliato", amountCents: 88000, status: "pending", createdAt: new Date(t0.getTime() - 25*3600000) }).returning();
    try {
      const hs = fakeHubSpot();
      await emit("checkout.status_changed", "test-checkout-started", { quoteId, orderId: order!.id, status: "started" }, t0);
      expect(await syncHubSpot({ fetchImpl: hs.fetch, now: t0 })).toMatchObject({ processed: 1, failed: 0 });
      const deal = [...hs.s.deals.values()][0]!;
      expect(deal.properties.proemios_checkout_stato).toBe("Checkout avviato");
      expect(deal.properties.dealstage).not.toBe("closedwon");
      await emit("checkout.status_changed", "test-abandoned", { quoteId, orderId: order!.id, status: "abandoned" }, new Date(t0.getTime()+1000));
      await syncHubSpot({ fetchImpl: hs.fetch, now: t0 });
      expect(deal.properties.proemios_checkout_stato).toBe("In sospeso oltre 24 ore");
      await db.update(platform.paymentOrders).set({ status: "expired" }).where(eq(platform.paymentOrders.id, order!.id));
      await emit("checkout.status_changed", "test-expired", { quoteId, orderId: order!.id, status: "expired" }, new Date(t0.getTime()+2000));
      await syncHubSpot({ fetchImpl: hs.fetch, now: t0 });
      expect(deal.properties.proemios_checkout_stato).toBe("Sessione scaduta");
      await db.update(platform.paymentOrders).set({ status: "paid" }).where(eq(platform.paymentOrders.id, order!.id));
      await emit("payment.confirmed", "test-paid", { quoteId, kind: "deposit", sequence: 1, amountCents: 88000 }, new Date(t0.getTime()+3000));
      await emit("checkout.status_changed", "test-stale", { quoteId, orderId: order!.id, status: "abandoned" }, new Date(t0.getTime()+4000));
      await syncHubSpot({ fetchImpl: hs.fetch, now: t0 });
      expect(deal.properties.proemios_checkout_stato).toBe("Incasso verificato");
      expect(deal.properties.dealstage).toBe("closedwon");
    } finally { await db.delete(platform.paymentOrders).where(eq(platform.paymentOrders.id, order!.id)); }
  });

  it("does not consume checkout or lead events when a required CRM property cannot be created", async () => {
    const hs = fakeHubSpot();
    hs.s.deniedProperty = "proemios_checkout_stato";
    await emit("lead.created", "missing-schema", { leadId, dealId }, new Date());
    const out = await syncHubSpot({ fetchImpl: hs.fetch });
    expect(out).toMatchObject({ processed: 0, failed: 0, waiting: 1, blocked: expect.stringContaining("proemios_checkout_stato") });
    expect(hs.s.contacts.size).toBe(0);
    expect(hs.s.deals.size).toBe(0);
    expect(await hubSpotSyncState()).toMatchObject({ done: [], failed: [] });
    hs.s.deniedProperty = null;
    expect(await syncHubSpot({ fetchImpl: hs.fetch })).toMatchObject({ processed: 1, failed: 0 });
    expect(hs.s.deals.size).toBe(1);
  });

  it("includes the first request but excludes older events when initialized from its start", async () => {
    const from = process.env.HUBSPOT_SYNC_FROM; delete process.env.HUBSPOT_SYNC_FROM;
    const t0 = new Date();
    try {
      await emit("lead.created", "old-request", { leadId, dealId }, new Date(t0.getTime()-2000));
      await emit("lead.created", "first-request", { leadId, dealId }, new Date(t0.getTime()+100));
      const hs = fakeHubSpot();
      expect(await syncHubSpot({ fetchImpl: hs.fetch, initialFrom: t0, now: new Date(t0.getTime()+1000) })).toMatchObject({ processed: 1, failed: 0 });
    } finally { process.env.HUBSPOT_SYNC_FROM = from; }
  });

  it("never operates on a portal other than the authorized one, and consumes no events while blocked", async () => {
    const t0 = new Date("2026-11-12T09:00:00Z");
    await emit("lead.created", leadId, { leadId, dealId, source: "preventivatore" }, t0);
    const hs = fakeHubSpot();
    hs.s.portalId = 148973952;
    const out = await syncHubSpot({ fetchImpl: hs.fetch, now: t0 });
    expect(out).toMatchObject({ processed: 0, failed: 0, waiting: 1 });
    expect(String((out as { blocked?: string }).blocked)).toContain("non a quello autorizzato");
    expect(hs.s.calls).toEqual(["GET /account-info/v3/details"]);
    const state = await hubSpotSyncState();
    expect(state?.done).toEqual([]); expect(state?.failed).toEqual([]);
    // Senza portale dichiarato la sincronizzazione non parte affatto.
    const portal = process.env.HUBSPOT_PORTAL_ID; delete process.env.HUBSPOT_PORTAL_ID;
    try { expect(await syncHubSpot({ fetchImpl: hs.fetch, now: t0 })).toEqual({ skipped: "HubSpot non configurato" }); } finally { process.env.HUBSPOT_PORTAL_ID = portal; }
    // Un giro già in corso (blocco attivo): nessuna sovrapposizione.
    await db.insert(crm.jobLocks).values({ job: "hubspot-sync", owner: "altro", lockedUntil: new Date(Date.now() + 60_000) });
    try { expect(await syncHubSpot({ fetchImpl: hs.fetch, now: t0 })).toEqual({ skipped: "sincronizzazione già in corso" }); } finally { await db.delete(crm.jobLocks); }
    // Portale corretto: l'evento in attesa passa.
    hs.s.portalId = 12345;
    expect(await syncHubSpot({ fetchImpl: hs.fetch, now: t0 })).toMatchObject({ processed: 1, failed: 0 });
  });

  it("links a seller to a HubSpot owner only after the Owners API confirms it, and uses that owner on the deal", async () => {
    const [admin] = await db.insert(identity.user).values({ id: "admin-1", name: "Valerio", email: "admin@example.test", emailVerified: true }).returning();
    await db.insert(platform.memberships).values({ userId: admin!.id, role: "owner" });
    await db.insert(platform.memberships).values({ userId: sellerId, role: "seller" });
    const actor: Actor = { id: admin!.id, name: "Valerio", email: "admin@example.test", roles: ["owner"], grants: ROLE_GRANTS.owner, staff: true, mfaEnabled: true, sessionCreatedAt: new Date() };
    const hs = fakeHubSpot();
    setHubSpotOwnersFetch(hs.fetch);
    const put = (ownerId: string) => hubspotOwnerMapping(new Request("http://x", { method: "PUT", body: JSON.stringify({ ownerId }), headers: { "content-type": "application/json" } }), actor, sellerId);
    try {
      await expect(put("9999")).rejects.toMatchObject({ code: "OWNER_NOT_FOUND" });
      hs.s.portalId = 1;
      await expect(put("4242")).rejects.toMatchObject({ code: "HUBSPOT_WRONG_PORTAL" });
      hs.s.portalId = 12345;
      expect((await put("4242")).status).toBe(200);
      const [row] = await db.select().from(crm.crmHubspotOwners).where(eq(crm.crmHubspotOwners.userId, sellerId));
      expect(row).toMatchObject({ portalId: "12345", ownerId: "4242", ownerEmail: "edgar@example.test", active: true });
      const audits = await db.select().from(platform.auditEvents).where(eq(platform.auditEvents.action, "hubspot.owner_linked"));
      expect(audits).toHaveLength(1);
      // La trattativa del venditore va al suo responsabile verificato, non a quello predefinito.
      const t0 = new Date("2026-11-13T09:00:00Z");
      await emit("lead.created", `${leadId}-m`, { leadId, dealId, source: "preventivatore" }, t0);
      await syncHubSpot({ fetchImpl: hs.fetch, now: t0 });
      expect([...hs.s.deals.values()][0]!.properties.hubspot_owner_id).toBe("4242");
      // Riassegnazione: solo con un collegamento verificato; senza, HubSpot non viene toccato.
      const hsDeal = [...hs.s.deals.values()][0]!;
      hsDeal.properties.hubspot_owner_id = "1111";
      await emit("lead.assigned", `${leadId}:ignoto`, { leadId, dealId, ownerId: "utente-senza-collegamento", reason: "manual" }, new Date(t0.getTime() + 1000));
      await emit("lead.assigned", `${leadId}:seller`, { leadId, dealId, ownerId: sellerId, reason: "manual" }, new Date(t0.getTime() + 2000));
      await syncHubSpot({ fetchImpl: hs.fetch, now: t0 });
      expect(hsDeal.properties.hubspot_owner_id).toBe("4242");
      // Cambio di fase: lo stato si aggiorna, la perdita chiude la trattativa, «vinta» non arriva mai da qui.
      await emit("deal.stage_changed", `${dealId}:quote`, { dealId, from: "new", to: "quote_sent", lost: false, reopened: false }, new Date(t0.getTime() + 3000));
      await syncHubSpot({ fetchImpl: hs.fetch, now: t0 });
      expect(hsDeal.properties).toMatchObject({ proemios_stato: "fase: quote_sent", dealstage: "appointmentscheduled" });
      await emit("deal.stage_changed", `${dealId}:lost`, { dealId, from: "quote_sent", to: "lost", lost: true, reopened: false }, new Date(t0.getTime() + 4000));
      await syncHubSpot({ fetchImpl: hs.fetch, now: t0 });
      expect(hsDeal.properties.dealstage).toBe("closedlost");
      // Scollegato: torna il responsabile commerciale configurato.
      await hubspotOwnerMapping(new Request("http://x", { method: "DELETE" }), actor, sellerId);
      const [off] = await db.select().from(crm.crmHubspotOwners).where(eq(crm.crmHubspotOwners.userId, sellerId));
      expect(off!.active).toBe(false);
    } finally {
      setHubSpotOwnersFetch(undefined);
      await db.delete(crm.crmHubspotOwners);
      await db.delete(platform.memberships).where(eq(platform.memberships.userId, sellerId));
    }
  });

  it("schedules tasks inside working hours (Mon-Fri 10-17, Rome)", () => {
    // Venerdì 16:00 a Roma + 4 ore lavorative → lunedì 13:00.
    const due = businessDue(new Date("2026-11-13T15:00:00Z"), 4);
    expect(due.toISOString()).toBe("2026-11-16T12:00:00.000Z");
  });
});

describe("HubSpot: dettagli del preventivo", () => {
  it("keeps a sub-1000 written-only quote in CRM without assigning a sales task, but preserves requested calls", async () => {
    const details = (call: boolean) => buildRequestDetails({ details: quoteDetailsSchema.parse({ introCallRequested: call }), catalog: defaultServiceCatalog, wordCount: 50000, baseCents: 45000, complex: false, vat: { vatMode: "excluded", vatRateBps: 2200 } });
    const t0 = new Date("2026-12-13T09:00:00Z");
    await db.update(schema.quotes).set({ requestDetails: details(false) }).where(eq(schema.quotes.id, quoteId));
    try {
      await emit("lead.created", "self-service-qa", { leadId, dealId, source: "preventivatore" }, t0);
      const hs = fakeHubSpot();
      expect(await syncHubSpot({ fetchImpl: hs.fetch, now: t0 })).toMatchObject({ processed: 1, failed: 0 });
      expect(hs.s.contacts.size).toBe(1);
      const deal = [...hs.s.deals.values()][0]!;
      expect(deal.properties.amount).toBe("450.00");
      expect(deal.properties.hubspot_owner_id).toBeUndefined();
      expect(deal.tasks).toHaveLength(0);
      await db.update(schema.quotes).set({ requestDetails: details(true) }).where(eq(schema.quotes.id, quoteId));
      await emit("lead.created", "optional-call-qa", { leadId, dealId, source: "preventivatore" }, new Date(t0.getTime()+1000));
      expect(await syncHubSpot({ fetchImpl: hs.fetch, now: t0 })).toMatchObject({ processed: 1, failed: 0 });
      expect(deal.tasks).toHaveLength(1);
      expect(hs.s.tasks.get(deal.tasks[0]!)!.hubspot_owner_id).toBe("o-sales");
    } finally { await db.update(schema.quotes).set({ requestDetails: null }).where(eq(schema.quotes.id, quoteId)); }
  });
  it("does not export sandbox revenue and recognizes a fully paid live PayPal order", async () => {
    const t0 = new Date("2026-12-13T09:00:00Z");
    const hs = fakeHubSpot();
    await emit("payment.confirmed", "sandbox-payment-qa", { quoteId, kind: "full", amountCents: 220000, provider: "paypal_sandbox" }, t0);
    expect(await syncHubSpot({ fetchImpl: hs.fetch, now: t0 })).toMatchObject({ processed: 1, failed: 0 });
    expect(hs.s.deals.size).toBe(0);
    await emit("payment.confirmed", "live-payment-simulated-qa", { quoteId, kind: "full", amountCents: 220000, provider: "paypal_live" }, new Date(t0.getTime()+1000));
    expect(await syncHubSpot({ fetchImpl: hs.fetch, now: t0 })).toMatchObject({ processed: 1, failed: 0 });
    const deal = [...hs.s.deals.values()][0]!;
    expect(deal.properties).toMatchObject({ dealstage: "closedwon", proemios_stato: "pagamento integrale incassato" });
    expect(deal.properties.proemios_incassi).toContain("PayPal");
    expect(hs.s.tasks.get(deal.tasks[0]!)!.hs_task_subject).toContain("Pagamento integrale");
  });
  it("porta sulla trattativa servizi aggiuntivi, genere, lavorazione, percorso e il valore comprensivo degli extra a prezzo fisso", async () => {
    const requestDetails = { extras: ["copertina-cartacea", "traduzione"], genre: "narrativa", processing: "human_only", lengthUnit: "parole", journey: "consultation", vat: { vatMode: "excluded", vatRateBps: 2200 }, extrasSummary: { catalogVersion: "test", pricedCents: 12000, onRequest: ["Traduzione"], lines: [{ key: "copertina-cartacea", name: "Copertina per la stampa", unit: "flat", quantity: 1, unitPriceCents: 12000, amountCents: 12000 }, { key: "traduzione", name: "Traduzione", unit: "per_cartella", quantity: 173.4, unitPriceCents: null, amountCents: null }] }, totals: { baseCents: 220000, extrasCents: 12000, netCents: 232000, taxCents: 51040, grossCents: 283040 } };
    await db.update(schema.quotes).set({ requestDetails }).where(eq(schema.quotes.id, quoteId));
    try {
      const t0 = new Date("2026-12-13T09:00:00Z");
      await emit("lead.created", `${leadId}-extra`, { leadId, dealId, source: "preventivatore" }, t0);
      const hs = fakeHubSpot();
      expect(await syncHubSpot({ fetchImpl: hs.fetch, now: t0 })).toMatchObject({ processed: 1, failed: 0 });
      const deal = [...hs.s.deals.values()][0]!;
      expect(deal.properties).toMatchObject({ amount: "2320.00", proemios_preventivo_totale: "2320.00", proemios_genere: "Narrativa", proemios_lavorazione: "Solo lavorazione umana, senza AI generativa", proemios_percorso: "Con un colloquio di approfondimento", proemios_prossima_azione: "Qualificare per iscritto, poi un colloquio mirato; secondo incontro solo se serve per chiudere." });
      expect(deal.properties.proemios_servizi_aggiuntivi).toContain("Traduzione (su preventivo)");
      expect(deal.properties.proemios_servizi_aggiuntivi).toContain("Copertina per la stampa (");
      const task = hs.s.tasks.get(deal.tasks[0]!)!;
      expect(task.hubspot_owner_id).toBe("o-sales");
      expect(String(task.hs_task_body)).toContain("Percorso: Con un colloquio di approfondimento");
      expect(String(task.hs_task_body)).toContain("Lavorazione: Solo lavorazione umana");
    } finally {
      await db.update(schema.quotes).set({ requestDetails: null }).where(eq(schema.quotes.id, quoteId));
    }
  });
  it("una revoca arriva in HubSpot e un evento vecchio non riporta indietro il consenso", async () => {
    const t0 = new Date("2026-11-20T09:00:00Z");
    // Revoca registrata in Proemios (registro dei consensi), poi un evento più vecchio della revoca.
    await db.insert(platform.consentRecords).values({ email: "marta.rossi@example.test", leadId, purpose: "marketing", channel: "all", status: "revoked", noticeVersion: "test", textVersion: "test", source: "preferenze" });
    await emit("consent.changed", `${leadId}:revoca`, { leadId, purpose: "marketing", channel: "all", status: "revoked" }, t0);
    await emit("lead.created", `${leadId}:vecchio`, { leadId, dealId, source: "preventivatore" }, new Date(t0.getTime() + 1000));
    const hs = fakeHubSpot();
    expect(await syncHubSpot({ fetchImpl: hs.fetch, now: t0 })).toMatchObject({ processed: 2, failed: 0 });
    const contact = hs.s.contacts.get("marta.rossi@example.test")!;
    expect(contact.properties).toMatchObject({ proemios_consenso_marketing: "revocato", proemios_marketing_email: "revocato", proemios_marketing_whatsapp: "revocato", proemios_stato_consensi: "Consenso promozionale revocato" });
  });
});
