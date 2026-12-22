import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { createHmac } from "node:crypto";
import * as schema from "@/db/schema";
import * as platform from "@/db/platform-schema";
import * as identity from "@/db/auth-schema";
const shared = vi.hoisted(() => ({ db: undefined as unknown }));
vi.mock("@/db", async () => ({ getDb: () => shared.db, schema: await vi.importActual("@/db/schema") }));
import { verifySvix } from "@/lib/platform/resend-webhook";
import { POST } from "@/app/api/webhooks/resend/route";

const secret = `whsec_${Buffer.from("synthetic-test-secret-32-bytes!!").toString("base64")}`;
const sign = (id: string, ts: string, body: string) => `v1,${createHmac("sha256", Buffer.from(secret.slice(6), "base64")).update(`${id}.${ts}.${body}`).digest("base64")}`;

describe("Resend webhook signature (Svix)", () => {
  const body = JSON.stringify({ type: "email.bounced", data: { email_id: "re_1" } });
  const now = 1_766_300_000_000, ts = String(now / 1000);
  it("accepts a valid signature, also among several", () => {
    expect(verifySvix(body, new Headers({ "svix-id": "msg_1", "svix-timestamp": ts, "svix-signature": `v1,AAAA ${sign("msg_1", ts, body)}` }), secret, now)).toBe(true);
  });
  it("rejects a changed body, a wrong secret, an old timestamp and missing headers", () => {
    const h = new Headers({ "svix-id": "msg_1", "svix-timestamp": ts, "svix-signature": sign("msg_1", ts, body) });
    expect(verifySvix(body.replace("bounced", "delivered"), h, secret, now)).toBe(false);
    expect(verifySvix(body, h, `whsec_${Buffer.from("another-secret").toString("base64")}`, now)).toBe(false);
    expect(verifySvix(body, h, secret, now + 600_000)).toBe(false);
    expect(verifySvix(body, new Headers(), secret, now)).toBe(false);
  });
});

describe("Resend webhook: effetti sull'outbox", () => {
  let database: PGlite, db: ReturnType<typeof drizzle<typeof schema>>, n = 0;
  const old = () => new Date(Date.now() - 3600_000).toISOString();
  const send = (type: string, email_id: string, over: { id?: string; at?: string; signature?: string; data?: object } = {}) => {
    const body = JSON.stringify({ type, created_at: over.at ?? old(), data: { email_id, ...over.data } }), id = over.id ?? `msg_${++n}`, ts = String(Math.floor(Date.now() / 1000));
    return POST(new Request("https://proemios.example/api/webhooks/resend", { method: "POST", body, headers: { "svix-id": id, "svix-timestamp": ts, "svix-signature": over.signature ?? sign(id, ts, body) } }));
  };
  const mail = async (providerId: string, over: Partial<typeof platform.emailOutbox.$inferInsert> = {}) => (await db.insert(platform.emailOutbox).values({ eventKey: `prova:${providerId}`, recipient: "cliente@example.test", subject: "Il tuo preventivo", html: "x", status: "accepted", providerId, ...over }).returning())[0]!;
  const status = async (id: string) => (await db.select().from(platform.emailOutbox).where(eq(platform.emailOutbox.id, id)))[0]!;
  beforeAll(async () => {
    database = await PGlite.create();
    for (const name of (await readdir("drizzle")).filter((f) => f.endsWith(".sql")).sort()) await database.exec(await readFile(join("drizzle", name), "utf8"));
    db = drizzle(database, { schema }); shared.db = db;
    Object.assign(process.env, { DATABASE_URL: "postgresql://x@localhost/x", RESEND_WEBHOOK_SECRET: secret, BETTER_AUTH_SECRET: "synthetic-secret-synthetic-secret-1234", APP_URL: "https://proemios.example" });
    await db.insert(identity.user).values([{ id: "admin", name: "A", email: "admin@example.test", emailVerified: true }, { id: "seller", name: "V", email: "vendite@example.test", emailVerified: true }]);
    await db.insert(platform.memberships).values([{ userId: "admin", role: "owner" }, { userId: "seller", role: "seller" }]);
    const [lead] = await db.insert(schema.leads).values({ nome: "Cliente", email: "cliente@example.test", fonte: "contatto", consensoMarketing: true }).returning();
    await db.insert(platform.leadOwnership).values({ leadId: lead!.id, assignedTo: "seller" });
  });
  afterAll(async () => { await database.close(); });

  it("rifiuta una firma falsa senza toccare niente", async () => {
    const m = await mail("re_falso");
    expect((await send("email.bounced", "re_falso", { signature: "v1,AAAA" })).status).toBe(401);
    expect((await status(m.id)).status).toBe("accepted"); expect(await db.select().from(platform.webhookEvents)).toHaveLength(0);
  });
  it("applica ogni notifica una volta sola e non torna indietro quando arrivano in disordine", async () => {
    const m = await mail("re_1");
    expect(await (await send("email.delivered", "re_1", { id: "msg_uguale" })).json()).toEqual({ updated: 1, status: "delivered" });
    expect(await (await send("email.delivered", "re_1", { id: "msg_uguale" })).json()).toEqual({ duplicate: true });
    await send("email.delivery_delayed", "re_1");
    expect((await status(m.id)).status).toBe("delivered");
    expect(await (await send("email.opened", "re_1")).json()).toEqual({ ignored: true });
  });
  it("un rimbalzo avvisa titolare e venditore, resta sulla richiesta e non si ripete all'infinito", async () => {
    const m = await mail("re_2");
    await send("email.bounced", "re_2", { data: { bounce: { message: "Casella inesistente" } } });
    await send("email.delivered", "re_2"); await send("email.bounced", "re_2");
    expect(await status(m.id)).toMatchObject({ status: "bounced" });
    const told = (await db.select().from(platform.notifications)).filter((x) => x.title === "Email non consegnata");
    expect(told.map((x) => x.userId).sort()).toEqual(["admin", "seller"]); expect(told[0]!.body).toContain("Casella inesistente");
    expect((await db.select().from(platform.leadActivities)).filter((a) => a.outcome === "bounced")).toHaveLength(1);
    // L'avviso stesso rimbalza: si registra, senza generare altri avvisi.
    const [warning] = (await db.select().from(platform.emailOutbox)).filter((x) => x.eventKey.startsWith("crm:mail_problem:"));
    await db.update(platform.emailOutbox).set({ providerId: "re_avviso", status: "accepted" }).where(eq(platform.emailOutbox.id, warning!.id));
    await send("email.bounced", "re_avviso");
    expect((await status(warning!.id)).status).toBe("bounced");
    expect(await db.select().from(platform.notifications)).toHaveLength(told.length);
  });
  it("una segnalazione di spam revoca le promozioni nel registro", async () => {
    await mail("re_3");
    expect(await (await send("email.complained", "re_3")).json()).toEqual({ updated: 1, status: "complained" });
    const { consentState } = await import("@/lib/platform/consent");
    expect((await consentState("cliente@example.test")).marketing.email).toBe("revoked");
    expect((await db.select().from(schema.leads))[0]!.consensoMarketing).toBe(false);
  });
  it("se la notifica arriva prima della registrazione dell'invio chiede di ripeterla; un'email sconosciuta si annota", async () => {
    const early = { id: "msg_presto", at: new Date().toISOString() };
    expect((await send("email.delivered", "re_4", early)).status).toBe(503);
    const m = await mail("re_4");
    expect(await (await send("email.delivered", "re_4", early)).json()).toMatchObject({ updated: 1 });
    expect((await status(m.id)).status).toBe("delivered");
    expect(await (await send("email.delivered", "re_altro")).json()).toEqual({ unmatched: true });
  });
});
