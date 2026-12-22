/**
 * Collaudo del portale HubSpot vero, con lo stesso motore dell'app.
 *
 * Senza variabili gira su un HubSpot simulato (serve a sapere che il copione
 * funziona). Sul portale vero, un passo alla volta:
 *
 *   HUBSPOT_COLLAUDO=lettura    inventario, permessi, fasi: nessuna scrittura
 *   HUBSPOT_COLLAUDO=scrittura  un contatto e una trattativa sintetici, marcati COLLAUDO
 *   HUBSPOT_ACCESS_TOKEN=…      chiave del servizio (mai in chat né nei file)
 *   HUBSPOT_SALES_OWNER_EMAIL=… responsabile della trattativa di prova
 *
 *   npx vitest run tests/hubspot-collaudo.test.ts --reporter=verbose
 *
 * Opera solo sul portale 149747518. Il database è in memoria: niente resta
 * acceso e nessuna richiesta vera di Proemios viene toccata.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import * as schema from "@/db/schema";
import * as platform from "@/db/platform-schema";
import * as crm from "@/db/crm-schema";
import * as identity from "@/db/auth-schema";
const shared = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("@/db", () => ({ getDb: () => shared.db, dbConfigurato: () => true }));
import { createHubSpotClient, CUSTOM_PROPERTIES, inspectHubSpot, readDeal, updateDeal } from "@/lib/platform/hubspot";
import { hubSpotSyncRoute, syncHubSpot } from "@/lib/platform/hubspot-sync";
import { ROLE_GRANTS } from "@/lib/platform/permissions";
import type { Actor } from "@/lib/platform/access";
import { fakeHubSpot, LOST, NEW, SENT } from "./helpers/fake-hubspot";

const PORTAL = "149747518";
const mode = process.env.HUBSPOT_COLLAUDO, real = mode === "lettura" || mode === "scrittura", writes = !real || mode === "scrittura";
const fake = fakeHubSpot(); fake.s.portalId = Number(PORTAL);
const fetchImpl = real ? fetch : fake.fetch;
const say = (...lines: unknown[]) => { if (real) console.log(...lines); };
const stamp = new Date().toISOString().slice(0, 16).replace(/\D/g, "");
const email = `collaudo-proemios-${stamp}@example.com`;
let database: PGlite, db: ReturnType<typeof drizzle<typeof schema>>;
let client: ReturnType<typeof createHubSpotClient>;
let lead: typeof schema.leads.$inferSelect, dealId = "", quoteId = "", hubspotDeal = "", n = 0;
const emit = (type: string, extra: object = {}) => db.insert(crm.crmEvents).values({ type, eventKey: `${type}:${++n}`, entityId: lead.id, payload: { leadId: lead.id, dealId, quoteId, ...extra } });
const sync = () => syncHubSpot({ fetchImpl, now: new Date(Date.now() + 1000) });
const remote = async () => (await readDeal(client, hubspotDeal, new Set(["proemios_deal_id", "dealstage", "amount", "description", "hubspot_owner_id"])))!.properties;
const pause = () => new Promise((r) => setTimeout(r, real ? 2500 : 5));

beforeAll(async () => {
  database = await PGlite.create();
  for (const name of (await readdir("drizzle")).filter((f) => f.endsWith(".sql")).sort()) await database.exec(await readFile(join("drizzle", name), "utf8"));
  db = drizzle(database, { schema }); shared.db = db;
  delete process.env.VERCEL_ENV;
  Object.assign(process.env, { HUBSPOT_PORTAL_ID: PORTAL, HUBSPOT_SYNC_FROM: "2000-01-01T00:00:00.000Z", APP_URL: "https://proemios.io", BETTER_AUTH_SECRET: "synthetic-secret-synthetic-secret-1234" });
  process.env.HUBSPOT_ACCESS_TOKEN ||= "chiave-simulata";
  process.env.HUBSPOT_SALES_OWNER_EMAIL ||= "vendite@example.test";
  client = createHubSpotClient(process.env.HUBSPOT_ACCESS_TOKEN!, fetchImpl, PORTAL);
  await db.insert(identity.user).values({ id: "titolare", name: "Titolare", email: "titolare@example.test", emailVerified: true });
  const [contact] = await db.insert(crm.crmContacts).values({ name: "COLLAUDO Proemios (da eliminare)", email, emailNormalized: email }).returning();
  [lead] = await db.insert(schema.leads).values({ nome: "COLLAUDO Proemios (da eliminare)", email, fonte: "preventivo", sourceKind: "preventivatore", contactId: contact!.id }).returning() as [typeof lead];
  const [deal] = await db.insert(crm.crmDeals).values({ contactId: contact!.id, originLeadId: lead.id, title: `COLLAUDO ${stamp} (da eliminare)` }).returning();
  dealId = deal!.id;
  await db.update(schema.leads).set({ dealId }).where(eq(schema.leads.id, lead.id));
  const [quote] = await db.insert(schema.quotes).values({ leadId: lead.id, input: { projectType: "romanzo", requestedServices: ["editing"], wordCount: 1000, urgency: "standard" }, pacchettiGenerati: [], prezzoTotale: 1 }).returning();
  quoteId = quote!.id;
  await db.insert(platform.quoteRecords).values({ quoteId, pricingVersion: "collaudo", dealId, commercialState: "offer" });
}, 60_000);
afterAll(async () => { await database.close(); });

describe(real ? `HubSpot vero, portale ${PORTAL}, ${mode}` : "HubSpot simulato: copione del collaudo", { timeout: 120_000 }, () => {
  it("inventario in sola lettura: portale, limite delle proprietà, fasi, permessi", async () => {
    const report = await inspectHubSpot(client);
    say(JSON.stringify(report, null, 2));
    for (const object of ["contacts", "deals"]) {
      const { results } = await client.call<{ results: Array<{ name: string; hubspotDefined?: boolean }> }>("GET", `/crm/v3/properties/${object}`);
      say(`Proprietà personalizzate (${object}):`, results.filter((p) => !p.hubspotDefined).map((p) => p.name).join(", ") || "nessuna");
    }
    try { say("Limite dell'account:", JSON.stringify(await client.call("GET", "/crm/v3/limits/custom-properties"))); } catch (e) { say("Limite dell'account non leggibile con questa chiave:", String(e)); }
    if (!real) expect(fake.s.calls.every((c) => c.startsWith("GET"))).toBe(true);
  });

  it.runIf(writes)("crea un contatto e una trattativa in «Nuovi lead», poi aggiorna importo e fase", async () => {
    await db.update(platform.quoteRecords).set({ commercialState: "estimate" }).where(eq(platform.quoteRecords.quoteId, quoteId));
    await emit("lead.created");
    expect(await sync()).toMatchObject({ synced: 1, failed: 0, retry: 0, incomplete: 0 });
    const links = await db.select().from(crm.hubspotLinks);
    hubspotDeal = links.find((l) => l.kind === "deal")!.hubspotId;
    say(`Contatto ${links.find((l) => l.kind === "contact")!.hubspotId} · trattativa ${hubspotDeal} · ${email}`);
    expect(await remote()).toMatchObject({ dealstage: NEW, proemios_deal_id: dealId });
    await db.update(schema.quotes).set({ prezzoTotale: 2, stato: "sent" }).where(eq(schema.quotes.id, quoteId));
    await db.update(platform.quoteRecords).set({ commercialState: "offer" }).where(eq(platform.quoteRecords.quoteId, quoteId));
    await emit("quote.updated");
    expect(await sync()).toMatchObject({ synced: 1 });
    const after = await remote();
    expect(after.dealstage).toBe(SENT); expect(Number(after.amount)).toBe(2);
  });

  it.runIf(writes)("ripetere tutto, anche avendo perso lo stato locale, non crea doppioni", async () => {
    await db.delete(crm.hubspotSyncJobs); await db.delete(crm.hubspotLinks);
    expect(await sync()).toMatchObject({ synced: 1 });
    expect((await db.select().from(crm.hubspotLinks)).find((l) => l.kind === "deal")!.hubspotId).toBe(hubspotDeal);
  });

  it.runIf(writes)("una modifica più recente in HubSpot non viene sovrascritta; la decisione di una persona sì", async () => {
    await db.update(crm.crmDeals).set({ stage: "lost", closedAt: new Date(), lostNote: "Collaudo" }).where(eq(crm.crmDeals.id, dealId));
    await db.update(schema.leads).set({ stage: "lost", closedAt: new Date() }).where(eq(schema.leads.id, lead.id));
    await emit("deal.stage_changed", { lost: true });
    await pause();
    if (!real) fake.s.clock = Date.now();
    await updateDeal(client, hubspotDeal, { dealstage: NEW });
    expect(await sync()).toMatchObject({ incomplete: 1, synced: 0 });
    expect((await remote()).dealstage).toBe(NEW);
    // Decide una persona, dal pannello «Allineamento con HubSpot».
    if (!real) vi.stubGlobal("fetch", fake.fetch);
    try {
      const actor: Actor = { id: "titolare", name: "Titolare", email: "titolare@example.test", roles: ["owner"], grants: ROLE_GRANTS.owner, staff: true, mfaEnabled: true, sessionCreatedAt: new Date() };
      const response = await hubSpotSyncRoute(new Request("http://x", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "use_proemios", dealId, field: "dealstage" }) }), actor);
      expect(await response.json()).toMatchObject({ result: { synced: 1 } });
    } finally { vi.unstubAllGlobals(); }
    expect((await remote()).dealstage).toBe(LOST);
    say(`Finito. In HubSpot restano da eliminare il contatto ${email} e la trattativa ${hubspotDeal}, già chiusa come persa.`);
  });

  it("le proprietà richieste restano tre", () => { expect(CUSTOM_PROPERTIES).toHaveLength(3); });
});
