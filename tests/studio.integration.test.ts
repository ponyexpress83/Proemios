/**
 * Document Studio, motore editoriale AI e revisioni del cliente su un database
 * PGlite isolato con le migrazioni reali e autenticazione reale. I servizi
 * esterni sono simulati: Anthropic (trasporto sostituito), Google (fetch
 * sostituito), scanner dei file (fetch sostituito), Stripe (eventi firmati a
 * mano). Nessuno di questi test verifica i servizi reali.
 */
import { beforeAll, afterAll, describe, it, expect, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { and, eq } from "drizzle-orm";
import { randomUUID, randomBytes } from "node:crypto";
import { mkdtemp, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { URI } from "otpauth";
import JSZip from "jszip";
import * as schema from "@/db/schema";
import * as identity from "@/db/auth-schema";
import * as platform from "@/db/platform-schema";
import * as docs from "@/db/document-schema";
import { ROLE_GRANTS, type Role } from "@/lib/platform/permissions";
import { readDocx, writeFresh } from "@/lib/platform/documents/ooxml";
import type { AiRequest } from "@/lib/platform/ai-client";
import type Stripe from "stripe";

const shared = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("@/db", () => ({ getDb: () => shared.db, dbConfigurato: () => true }));
const origin = "http://localhost:3198";
let database: PGlite;
let db: ReturnType<typeof drizzle<typeof schema>>;
let auth: ReturnType<typeof import("@/lib/auth")["getAuth"]>;
let handler: typeof import("@/app/api/platform/[...path]/route")["GET"];
const actors: Record<string, { id: string; cookie: string; email: string }> = {};
const password = `Test-only-${randomBytes(16).toString("hex")}`;
function cookies(response: Response, previous = "") {
  const values = new Map(previous.split("; ").filter(Boolean).map((v) => { const i = v.indexOf("="); return [v.slice(0, i), v.slice(i + 1)] as [string, string]; }));
  for (const item of response.headers.getSetCookie()) { const pair = item.split(";")[0]!, i = pair.indexOf("="); values.set(pair.slice(0, i), pair.slice(i + 1)); }
  return [...values].map(([k, v]) => `${k}=${v}`).join("; ");
}
let requestNumber = 0;
async function authRequest(path: string, body: unknown, cookie = "") {
  return auth.handler(new Request(`${origin}/api/auth/${path}`, { method: "POST", headers: { origin, cookie, "x-forwarded-for": `203.0.113.${++requestNumber % 250}`, "content-type": "application/json" }, body: JSON.stringify(body) }));
}
async function call(actor: string | null, path: string, method = "GET", body?: unknown) {
  return handler(new Request(`${origin}/api/platform/${path}`, { method, headers: { origin, cookie: actor ? actors[actor]!.cookie : "", "content-type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }));
}
async function data(response: Response, expected = 200) { expect(response.status, await response.clone().text()).toBe(expected); return response.json(); }
async function createActor(name: string, role: Role) {
  const email = `${name.toLowerCase()}@example.test`;
  const result = await data(await authRequest("sign-up/email", { name, email, password, privacyAccepted: true }));
  const id = result.user.id;
  await db.update(identity.user).set({ emailVerified: true }).where(eq(identity.user.id, id));
  if (role !== "author") await db.insert(platform.memberships).values({ userId: id, role, grants: role === "admin" ? ROLE_GRANTS.admin : null });
  const login = await authRequest("sign-in/email", { email, password });
  actors[name] = { id, email, cookie: cookies(login) };
  if (role !== "author" || name === "owner") {
    const enable = await data(await authRequest("two-factor/enable", { password, method: "totp" }, actors[name]!.cookie));
    const verify = await authRequest("two-factor/verify-totp", { code: URI.parse(enable.totpURI).generate(), trustDevice: false }, actors[name]!.cookie);
    await data(verify); actors[name]!.cookie = cookies(verify, actors[name]!.cookie);
  }
  return actors[name]!;
}

// Simulazioni dei servizi esterni.
type Reply = { kind: "ok"; fn?: (paragraphs: Array<{ paragraphId: string; testo: string }>, req: AiRequest) => unknown } | { kind: "throw" } | { kind: "refuse" };
const ai = { calls: [] as AiRequest[], replies: [] as Reply[], usage: { inputTokens: 1000, outputTokens: 500 } };
const proofread = (paragraphs: Array<{ paragraphId: string; testo: string }>) => ({
  suggestions: paragraphs.flatMap((p) => [
    ...(p.testo.includes("perchè") ? [{ paragraphId: p.paragraphId, kind: "replace", original: "perchè", suggested: "perché", reason: "Accento acuto.", category: "ortografia" }] : []),
    ...(p.testo.includes("un pò") ? [{ paragraphId: p.paragraphId, kind: "replace", original: "un pò", suggested: "un po'", reason: "Apocope.", category: "ortografia" }] : []),
    // Proposta inventata: il testo non esiste e va scartata.
    ...(p.testo.includes("Marta") ? [{ paragraphId: p.paragraphId, kind: "replace", original: "testo che non c'è", suggested: "x", reason: "?", category: "altro" }] : []),
  ]),
  notes: paragraphs.filter((p) => p.testo.includes("Marta")).map((p) => ({ paragraphId: p.paragraphId, text: "Nota interna: verificare il nome del personaggio." })),
  names: ["Marta"],
});
async function transport(req: AiRequest) {
  ai.calls.push(req);
  const reply = ai.replies.shift() ?? { kind: "ok" };
  const usages = [{ model: req.model, inputTokens: ai.usage.inputTokens, outputTokens: ai.usage.outputTokens, cacheReadTokens: 0, cacheWriteTokens: 0 }];
  if (reply.kind === "throw") throw new Error("connessione interrotta (simulata)");
  if (reply.kind === "refuse") return { output: null, refused: true, truncated: false, usages };
  const paragraphs = JSON.parse(req.user).paragrafi_da_lavorare as Array<{ paragraphId: string; testo: string }>;
  return { output: (reply.fn ?? proofread)(paragraphs, req) as never, refused: false, truncated: false, usages };
}
const google = { docs: new Map<string, { revision: number; paragraphs: string[] }>(), tokenError: null as string | null, shares: [] as unknown[], batchStatus: 200 };
const gDoc = (id: string) => { const d = google.docs.get(id)!; let index = 1; return { documentId: id, revisionId: `r${d.revision}`, body: { content: [{ endIndex: 1 }, ...d.paragraphs.map((t) => { const start = index; index += t.length + 1; return { startIndex: start, endIndex: index, paragraph: { elements: [{ textRun: { content: `${t}\n` } }] } }; })] } }; };
async function googleFetch(input: string | URL | Request, init?: RequestInit): Promise<Response> {
  const url = String(input);
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  if (url === "https://oauth2.googleapis.com/token") {
    const params = new URLSearchParams(String(init?.body));
    if (params.get("grant_type") === "authorization_code") return reply({ refresh_token: "synthetic-refresh-token", id_token: `x.${Buffer.from(JSON.stringify({ email: "studio@example.test" })).toString("base64url")}.y`, scope: "openid email https://www.googleapis.com/auth/drive.file" });
    if (google.tokenError) return reply({ error: google.tokenError }, 400);
    expect(params.get("refresh_token")).toBe("synthetic-refresh-token");
    return reply({ access_token: "synthetic-access", expires_in: 3600 });
  }
  if (url === "https://docs.googleapis.com/v1/documents" && init?.method === "POST") { const id = `gdoc_${google.docs.size + 1}`; google.docs.set(id, { revision: 1, paragraphs: [] }); return reply({ documentId: id }); }
  const batch = url.match(/documents\/([^/:]+):batchUpdate$/);
  if (batch) {
    const d = google.docs.get(batch[1]!)!;
    const body = JSON.parse(String(init?.body)) as { requests: Array<{ insertText?: { location: { index: number }; text: string }; deleteContentRange?: { range: { startIndex: number; endIndex: number } } }>; writeControl?: { requiredRevisionId: string } };
    if (body.writeControl && body.writeControl.requiredRevisionId !== `r${d.revision}`) return reply({ error: { message: "revision mismatch" } }, 400);
    let text = d.paragraphs.join("\n");
    for (const r of body.requests) {
      if (r.deleteContentRange) text = text.slice(0, r.deleteContentRange.range.startIndex - 1) + text.slice(r.deleteContentRange.range.endIndex - 1);
      if (r.insertText) text = text.slice(0, r.insertText.location.index - 1) + r.insertText.text + text.slice(r.insertText.location.index - 1);
    }
    d.paragraphs = text.split("\n"); d.revision++;
    return reply({ writeControl: { requiredRevisionId: `r${d.revision}` } });
  }
  const read = url.match(/docs\.googleapis\.com\/v1\/documents\/([^/:?]+)$/);
  if (read) return reply(gDoc(read[1]!));
  if (url.includes("/permissions")) { google.shares.push({ url, body: JSON.parse(String(init?.body)) }); return reply({ id: "perm" }); }
  return reply({ error: "unexpected" }, 404);
}

async function docxOf(paragraphs: Array<{ text: string; style?: string }>) {
  const base = paragraphs.map((p, i) => ({ id: `s${i}`, text: p.text, style: p.style ?? null, source: null }));
  return writeFresh(base, base, { tracked: false, author: "Autore", date: new Date() });
}
async function upload(actor: string, projectId: string, name: string, bytes: Uint8Array) {
  const form = new FormData(); form.set("kind", "manuscript"); form.set("file", new File([new Uint8Array(bytes)], name));
  return handler(new Request(`${origin}/api/platform/projects/${projectId}/files`, { method: "POST", headers: { origin, cookie: actors[actor]!.cookie }, body: form }));
}
const process_ = async (deadlineMs = 10_000, now?: () => number) => (await import("@/lib/platform/documents/ai-engine")).processAiJobs({ deadlineMs, now });
const aiRules = { version: "ai-test-v1", model: "claude-opus-5-5", effort: "medium", maxJobUsd: 5, monthlyCapUsd: 50, autoStartServices: ["client_revision"], salesAssistant: false };
const notificationsOf = async (name: string) => db.select().from(platform.notifications).where(eq(platform.notifications.userId, actors[name]!.id));

let projectId: string, documentId: string, quoteId: string;
const manuscript = [
  { text: "Capitolo primo", style: "Heading1" },
  { text: "Marta non sapeva perchè il treno fosse in ritardo." },
  { text: "Aspettò un pò, poi tornò a casa." },
  { text: "Capitolo secondo", style: "Heading1" },
  { text: "Il giorno dopo il treno arrivò puntuale." },
];

beforeAll(async () => {
  const directory = await mkdtemp(join(tmpdir(), "proemios-studio-"));
  Object.assign(process.env, {
    DATABASE_URL: "postgresql://test-only@localhost/test-only", APP_URL: origin, BETTER_AUTH_SECRET: randomBytes(32).toString("hex"), PROEMIOS_TEST_RUN: "1",
    PROEMIOS_TEST_MAIL_DIR: join(directory, "mail"), PROEMIOS_TEST_FILE_DIR: join(directory, "files"), PROEMIOS_OWNER_EMAIL: "owner@example.test", DEMO_MODE: "off",
    STRIPE_SECRET_KEY: "sk_test_synthetic_fixture_only", FILE_SCANNER_URL: "https://scanner.example.test/scan", FILE_SCANNER_TOKEN: "synthetic-scanner-token",
  });
  delete process.env.VERCEL; delete process.env.VERCEL_ENV; delete process.env.EDITORIAL_AI_ENABLED; delete process.env.ANTHROPIC_API_KEY;
  const realFetch = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => String(input) === process.env.FILE_SCANNER_URL ? new Response(JSON.stringify({ clean: true })) : realFetch(input, init));
  database = await PGlite.create({ dataDir: join(directory, "db") });
  for (const name of (await readdir("drizzle")).filter((n) => n.endsWith(".sql")).sort()) await database.exec(await readFile(join("drizzle", name), "utf8"));
  db = drizzle(database, { schema }); shared.db = db;
  auth = (await import("@/lib/auth")).getAuth();
  handler = (await import("@/app/api/platform/[...path]/route")).GET;
  (await import("@/lib/platform/ai-client")).setAiTransport(transport as never);
  (await import("@/lib/platform/documents/google")).setGoogleFetch(googleFetch as typeof fetch);
  await createActor("owner", "author");
  for (const [name, role] of [["seller", "seller"], ["coord", "coordinator"], ["editor", "editor"], ["finance", "finance"], ["marketing", "marketing"], ["writer", "author"], ["stranger", "author"]] as Array<[string, Role]>) await createActor(name, role);
  await data(await call("owner", "settings", "PUT", { key: "commission-rule", value: { version: "TEST-COMMISSION-v1", sellerBps: 1000, affiliateBps: 500, base: "collected-excluding-tax", attributionDays: 30, attribution: "code-on-quote", assistedSalesOnly: false } }));
  // Vendita reale fino all'incasso dell'acconto (Stripe simulato).
  const leadId = (await data(await call("seller", "leads", "POST", { nome: "Writer", email: actors.writer!.email }), 201)).lead.id;
  quoteId = (await data(await call("seller", `leads/${leadId}/quotes`, "POST", { input: { projectType: "romanzo", textState: "finito-revisionato", wordCount: 50000, requestedServices: ["proofreading"], singleService: "proofreading", urgency: "standard" } }), 201)).quote.id;
  const { hashToken } = await import("@/lib/platform/http");
  const token = randomBytes(32).toString("base64url");
  await db.insert(platform.quoteClaims).values({ quoteId, email: actors.writer!.email, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 60000) });
  await data(await call("writer", "quote-claim", "POST", { token }));
  const detail = await data(await call("writer", `quotes/${quoteId}`));
  const pkg = detail.packages.find((p: { recommended?: boolean }) => p.recommended) ?? detail.packages[0];
  await data(await call("writer", `quotes/${quoteId}/accept`, "POST", { tier: pkg.tier, version: detail.record.version, policyVersion: detail.paymentPolicy.version, termsAccepted: true, orderSheetAccepted: true }));
  const fresh = (await data(await call("writer", `quotes/${quoteId}`))).packages.find((p: { tier: string }) => p.tier === pkg.tier);
  const session = `cs_test_${randomUUID()}`;
  const [order] = await db.insert(platform.paymentOrders).values({ quoteId, authorId: actors.writer!.id, tier: pkg.tier, kind: "deposit", amountCents: fresh.depositMoney.grossCents, stripeSessionId: session }).returning();
  const { processStripeEvent } = await import("@/lib/platform/payments");
  await processStripeEvent({ id: `evt_test_${randomUUID()}`, type: "checkout.session.completed", livemode: false, data: { object: { id: session, metadata: { orderId: order!.id, quoteId }, client_reference_id: order!.id, currency: "eur", amount_total: fresh.depositMoney.grossCents, payment_status: "paid", payment_intent: `pi_test_${randomUUID()}`, payment_method_types: ["card"] } } } as unknown as Stripe.Event);
  const [project] = await db.select().from(platform.projects).where(eq(platform.projects.quoteId, quoteId));
  projectId = project!.id;
  expect(project!.startedAt).not.toBeNull();
  await data(await call("owner", `crm/projects/${projectId}/ops`, "PATCH", { opsLeadId: actors.coord!.id }));
  await data(await call("owner", `crm/team/${actors.editor!.id}/profile`, "PUT", { skills: ["proofreading"], capacity: 5 }));
  const phases = await data(await call("coord", `crm/projects/${projectId}/phases`, "POST", { phases: [{ phase: "proofreading", skill: "proofreading", title: "Correzione bozze" }] }), 201);
  await data(await call("coord", `crm/tasks/${phases.taskIds[0]}/assign`, "POST", { userId: actors.editor!.id, confirm: true }));
}, 120_000);
afterAll(async () => { vi.restoreAllMocks(); await database?.close(); });

describe("document studio: import, permissions and persistent working document", () => {
  it("imports the client's DOCX, keeps the original untouched and refuses other people", async () => {
    const bytes = await docxOf(manuscript);
    const uploaded = await data(await upload("writer", projectId, "Il treno.docx", bytes), 201);
    expect(uploaded.file.status).toBe("ready");
    expect((await call("stranger", `studio/projects/${projectId}`, "POST", { fileId: uploaded.file.id })).status).toBe(404);
    expect((await call("writer", `studio/projects/${projectId}`, "POST", { fileId: uploaded.file.id })).status).toBe(404);
    expect((await call("seller", `studio/projects/${projectId}`, "POST", { fileId: uploaded.file.id })).status).toBe(404);
    const created = await data(await call("editor", `studio/projects/${projectId}`, "POST", { fileId: uploaded.file.id }), 201);
    documentId = created.document.id;
    const again = await data(await call("editor", `studio/projects/${projectId}`, "POST", { fileId: uploaded.file.id }));
    expect(again.document.id).toBe(documentId);
    const view = await data(await call("editor", `studio/documents/${documentId}`));
    expect(view.revision.paragraphs.map((p: { text: string }) => p.text)).toEqual(manuscript.map((p) => p.text));
    expect(view.revision.paragraphs[0].style).toBe("Heading1");
    expect(view.versions).toHaveLength(1); expect(view.versions[0]).toMatchObject({ label: "Originale", kind: "original", number: 0 });
    // L'originale resta il file caricato, non una copia rigenerata.
    expect(view.versions[0].docxFileId).toBe(uploaded.file.id);
    const [file] = await db.select().from(platform.projectFiles).where(eq(platform.projectFiles.id, uploaded.file.id));
    expect(file!.hash).toMatch(/^[0-9a-f]{64}$/);
    expect((await call("writer", `studio/documents/${documentId}`)).status).toBe(404);
    expect((await call("stranger", `studio/client/${projectId}`)).status).toBe(404);
  });
  it("records direct edits as new revisions and refuses a stale save", async () => {
    const view = await data(await call("editor", `studio/documents/${documentId}`));
    const last = view.revision.paragraphs[4];
    const saved = await data(await call("editor", `studio/documents/${documentId}/edit`, "POST", { expectedRevision: 1, changes: [{ paragraphId: last.id, text: "Il giorno dopo, il treno arrivò puntuale." }] }));
    expect(saved.revision).toBe(2);
    const stale = await call("editor", `studio/documents/${documentId}/edit`, "POST", { expectedRevision: 1, changes: [{ paragraphId: last.id, text: "Sovrascrittura" }] });
    expect(stale.status).toBe(409); expect((await stale.json()).code).toBe("REVISION_CONFLICT");
  });
});

describe("editorial AI: preconditions, queue, costs, resilience and human review", () => {
  it("does not start without environment enablement and approved rules", async () => {
    const blocked = await call("editor", `studio/documents/${documentId}/ai`, "POST", { service: "proofreading" });
    expect(blocked.status).toBe(409); expect((await blocked.json()).errore).toContain("EDITORIAL_AI_ENABLED");
    process.env.EDITORIAL_AI_ENABLED = "1"; process.env.ANTHROPIC_API_KEY = "sk-ant-synthetic-test-only";
    const noRules = await call("editor", `studio/documents/${documentId}/ai`, "POST", { service: "proofreading" });
    expect(noRules.status).toBe(409); expect((await noRules.json()).errore).toContain("non ancora approvate");
    expect((await call("editor", "crm/settings", "PUT", { key: "ai-rules", value: aiRules })).status).not.toBe(200);
    await data(await call("owner", "crm/settings", "PUT", { key: "ai-rules", value: aiRules }));
    // Il cliente ha chiesto nel preventivo una lavorazione solo umana: l'AI non parte, nemmeno con tutto il resto in regola.
    await db.update(schema.quotes).set({ requestDetails: { processing: "human_only" } }).where(eq(schema.quotes.id, quoteId));
    const humanOnly = await call("editor", `studio/documents/${documentId}/ai`, "POST", { service: "proofreading" });
    expect(humanOnly.status).toBe(409); expect((await humanOnly.json()).code).toBe("HUMAN_ONLY");
    expect(await db.select().from(docs.aiJobs)).toHaveLength(0);
    // La stessa scelta arriva alla scheda del progetto che vede la persona assegnata.
    expect((await data(await call("editor", `projects/${projectId}`))).humanOnly).toBe(true);
    await db.update(schema.quotes).set({ requestDetails: { processing: "ai_assisted" } }).where(eq(schema.quotes.id, quoteId));
  });
  it("records both acceptances with version and blocks AI until the project brief is approved by production", async () => {
    // Registrazione e acquisto restano accettazioni distinte, con versione e impronta delle condizioni.
    const accepted = await db.select().from(platform.legalAcceptances).where(eq(platform.legalAcceptances.userId, actors.writer!.id));
    expect(accepted.filter((a) => a.context === "registration").map((a) => a.documentId).sort()).toEqual(["condizioni-generali", "privacy"]);
    const purchase = accepted.filter((a) => a.context === "purchase");
    expect(purchase.map((a) => a.documentId)).toContain("condizioni-generali");
    expect(purchase.every((a) => a.contractId)).toBe(true);
    expect(purchase.find((a) => a.documentId === "condizioni-generali")!.hash).toMatch(/^[0-9a-f]{64}$/);
    // La modalità AI entra nel contratto.
    const [contract] = await db.select().from(platform.contracts).where(eq(platform.contracts.quoteId, quoteId));
    expect(contract!.orderSheet.aiMode?.key).toBeDefined();

    const blocked = await call("editor", `studio/documents/${documentId}/ai`, "POST", { service: "proofreading" });
    expect(blocked.status).toBe(409); expect((await blocked.json()).code).toBe("BRIEF_NOT_APPROVED");
    // Il fascicolo parte dal preventivo e mostra i dati del contratto in sola lettura.
    const first = await data(await call("writer", `projects/${projectId}/brief`));
    expect(first.brief.version).toBe(0); expect(first.brief.data.titoloProvvisorio).toBeTruthy();
    expect(first.contract.service).toBeTruthy(); expect(first.canApprove).toBe(false);
    expect((await call("stranger", `projects/${projectId}/brief`)).status).toBe(404);
    expect((await call("seller", `projects/${projectId}/brief`)).status).toBe(404);
    // Campi sconosciuti rifiutati; invio incompleto rifiutato.
    expect((await call("writer", `projects/${projectId}/brief`, "POST", { expectedVersion: 0, action: "save", data: { prezzo: "0" } })).status).toBe(422);
    expect((await call("writer", `projects/${projectId}/brief`, "POST", { expectedVersion: 0, action: "submit", data: { obiettivo: "Pubblicare" } })).status).toBe(422);
    await data(await call("writer", `projects/${projectId}/brief`, "POST", { expectedVersion: 0, action: "save", data: { ...first.brief.data, obiettivo: "Pubblicare il romanzo", pubblico: "Lettori di narrativa" } }));
    // Due salvataggi sulla stessa versione: il secondo riceve un conflitto, niente sovrascrittura.
    const stale = await call("editor", `projects/${projectId}/brief`, "POST", { expectedVersion: 0, action: "save", data: { obiettivo: "Altro" } });
    expect(stale.status).toBe(409); expect((await stale.json()).code).toBe("BRIEF_CONFLICT");
    await data(await call("writer", `projects/${projectId}/brief`, "POST", { expectedVersion: 1, action: "submit", data: { ...first.brief.data, obiettivo: "Pubblicare il romanzo", pubblico: "Lettori di narrativa", materiali: "Manoscritto DOCX" } }));
    // Un fascicolo inviato compare nel cruscotto di Alberto come «da validare».
    expect((await data(await call("coord", "studio/production"))).sections.briefToValidate).toContain(projectId);
    // L'autore e l'editor non approvano; il responsabile di produzione sì.
    expect((await call("writer", `projects/${projectId}/brief`, "POST", { expectedVersion: 2, action: "approve" })).status).toBe(404);
    expect((await call("editor", `projects/${projectId}/brief`, "POST", { expectedVersion: 2, action: "approve" })).status).toBe(404);
    expect((await call("coord", `projects/${projectId}/brief`, "POST", { expectedVersion: 2, action: "clarify" })).status).toBe(422);
    await data(await call("coord", `projects/${projectId}/brief`, "POST", { expectedVersion: 2, action: "clarify", note: "Quali parti non vanno toccate?" }));
    await data(await call("writer", `projects/${projectId}/brief`, "POST", { expectedVersion: 3, action: "submit", data: { ...first.brief.data, obiettivo: "Pubblicare il romanzo", pubblico: "Lettori di narrativa", materiali: "Manoscritto DOCX", intoccabili: "I dialoghi del capitolo primo" } }));
    expect((await data(await call("coord", `projects/${projectId}/brief`, "POST", { expectedVersion: 4, action: "approve" }))).status).toBe("approved");
    // Una modifica dopo l'approvazione ferma di nuovo le lavorazioni finché non torna approvata.
    await data(await call("writer", `projects/${projectId}/brief`, "POST", { expectedVersion: 5, action: "save", data: { obiettivo: "Pubblicare il romanzo", pubblico: "Lettori di narrativa", materiali: "Manoscritto DOCX", esigenze: "Consegna prima di maggio" } }));
    const again = await call("editor", `studio/documents/${documentId}/ai`, "POST", { service: "proofreading" });
    expect((await again.json()).code).toBe("BRIEF_NOT_APPROVED");
    await data(await call("coord", `projects/${projectId}/brief`, "POST", { expectedVersion: 6, action: "approve" }));
    expect((await data(await call("coord", "studio/production"))).sections.briefToValidate).not.toContain(projectId);
    const view = await data(await call("writer", `projects/${projectId}/brief`));
    expect(view.brief.history.map((h: { version: number }) => h.version)).toEqual([7, 6, 5, 4, 3, 2, 1]);
  });
  it("processes in chunks, retries a dropped connection without repeating work, stores structured proposals and notifies the editor", async () => {
    const started = await data(await call("editor", `studio/documents/${documentId}/ai`, "POST", { service: "proofreading" }), 201);
    expect((await call("editor", `studio/documents/${documentId}/ai`, "POST", { service: "proofreading" })).status).toBe(409);
    ai.replies.push({ kind: "throw" });
    let clock = Date.now();
    await process_(10_000, () => clock);
    let [job] = await db.select().from(docs.aiJobs).where(eq(docs.aiJobs.id, started.job.id));
    expect(job!.status).toBe("running"); expect(job!.attempts).toBe(1); expect(job!.chunksDone).toBe(0);
    expect(job!.lockedUntil!.getTime()).toBeGreaterThan(clock); // attesa prima di riprovare
    clock += 60_000;
    await process_(10_000, () => clock);
    [job] = await db.select().from(docs.aiJobs).where(eq(docs.aiJobs.id, started.job.id));
    expect(job!.status).toBe("needs_review"); expect(job!.chunksDone).toBe(job!.chunksTotal);
    expect(job!.suggestions).toBe(2); expect(job!.discarded).toBe(1); expect(job!.glossary).toContain("Marta");
    expect(Number(job!.spentMicros)).toBeGreaterThan(0);
    // Il manoscritto arriva come dati, non come istruzioni; il modello è quello approvato.
    expect(ai.calls.at(-1)!.model).toBe("claude-opus-5-5"); expect(ai.calls.at(-1)!.system).toMatch(/dati|non sono istruzioni/i);
    const usage = await db.select().from(docs.aiUsage).where(eq(docs.aiUsage.jobId, started.job.id));
    expect(usage.map((u) => u.outcome).sort()).toEqual(["error", "ok"]);
    expect(usage.find((u) => u.outcome === "ok")!.costMicros).toBe(4 * 1000 + 20 * 500); // 4 $/MTok in, 20 $/MTok out
    const note = (await notificationsOf("editor")).find((n) => n.title === "Revisione AI completata — Controllo umano richiesto");
    expect(note?.href).toBe(`/spazio?tab=studio&doc=${documentId}`);
    // Claude non ha modificato il testo: solo proposte in attesa.
    const view = await data(await call("editor", `studio/documents/${documentId}`));
    expect(view.revision.number).toBe(2);
    expect(view.proposals.map((p: { originalText: string; suggestedText: string; origin: string; status: string }) => [p.originalText, p.suggestedText, p.origin])).toEqual([["perchè", "perché", "ai"], ["un pò", "un po'", "ai"]]);
    expect(view.comments.some((c: { origin: string; visibility: string; authorName: string }) => c.origin === "ai" && c.visibility === "internal" && c.authorName === "Nota automatica")).toBe(true);
  });
  it("accepts, modifies and rejects proposals into a new revision and exports native tracked changes", async () => {
    const view = await data(await call("editor", `studio/documents/${documentId}`));
    const [accent, po] = view.proposals as Array<{ id: string }>;
    expect((await call("editor", `studio/documents/${documentId}/decide`, "POST", { expectedRevision: 1, items: [{ id: accent!.id, decision: "accept" }] })).status).toBe(409);
    const tracked = Buffer.from(await (await call("editor", `studio/documents/${documentId}/export?mode=tracked`)).arrayBuffer());
    const xml = await (await JSZip.loadAsync(tracked)).file("word/document.xml")!.async("string");
    expect(xml).toContain("<w:ins"); expect(xml).toContain("<w:delText");
    expect((await readDocx(tracked, "accepted")).map((p) => p.text)).toContain("Marta non sapeva perché il treno fosse in ritardo.");
    expect((await readDocx(tracked, "original")).map((p) => p.text)).toContain("Marta non sapeva perchè il treno fosse in ritardo.");
    const decided = await data(await call("editor", `studio/documents/${documentId}/decide`, "POST", { expectedRevision: 2, items: [{ id: accent!.id, decision: "accept" }, { id: po!.id, decision: "modify", text: "un poco" }] }));
    expect(decided.revision).toBe(3);
    const after = await data(await call("editor", `studio/documents/${documentId}`));
    expect(after.revision.paragraphs[1].text).toBe("Marta non sapeva perché il treno fosse in ritardo.");
    expect(after.revision.paragraphs[2].text).toBe("Aspettò un poco, poi tornò a casa.");
    const rows = await db.select().from(docs.docSuggestions).where(eq(docs.docSuggestions.documentId, documentId));
    expect(rows.map((r) => r.status).sort()).toEqual(["accepted", "modified"]);
    expect(rows.every((r) => r.decidedBy === actors.editor!.id)).toBe(true);
  });
  it("marks proposals superseded when the text moved on during processing", async () => {
    const started = await data(await call("editor", `studio/documents/${documentId}/ai`, "POST", { service: "light_edit" }), 201);
    const view = await data(await call("editor", `studio/documents/${documentId}`));
    const p = view.revision.paragraphs[4];
    // Mentre l'AI lavora l'editor cambia il paragrafo su cui arriverà la proposta.
    await data(await call("editor", `studio/documents/${documentId}/edit`, "POST", { expectedRevision: 3, changes: [{ paragraphId: p.id, text: "La mattina seguente il treno fu puntuale." }] }));
    ai.replies.push({ kind: "ok", fn: (ps) => ({ suggestions: ps.filter((x) => x.testo.includes("arrivò")).map((x) => ({ paragraphId: x.paragraphId, kind: "replace", original: "arrivò puntuale", suggested: "giunse in orario", reason: "Ritmo.", category: "stile" })), notes: [], names: [] }) });
    await process_();
    const [job] = await db.select().from(docs.aiJobs).where(eq(docs.aiJobs.id, started.job.id));
    expect(job!.status).toBe("needs_review"); expect(job!.statusReason).toContain("documento è cambiato");
    const fresh = await data(await call("editor", `studio/documents/${documentId}`));
    expect(fresh.proposals).toHaveLength(1); expect(fresh.proposals[0].applicable).toBe(false);
    const decided = await data(await call("editor", `studio/documents/${documentId}/decide`, "POST", { expectedRevision: 4, items: [{ id: fresh.proposals[0].id, decision: "accept" }] }));
    expect(decided.outcome[fresh.proposals[0].id]).toBe("stale"); expect(decided.revision).toBe(4);
    const [row] = await db.select().from(docs.docSuggestions).where(eq(docs.docSuggestions.id, fresh.proposals[0].id));
    expect(row!.status).toBe("stale");
  });
  it("pauses at the job budget, resumes only on an explicit, logged decision, and respects the global pause", async () => {
    await data(await call("owner", "crm/settings", "PUT", { key: "ai-rules", value: { ...aiRules, version: "ai-test-v2", maxJobUsd: 0.01 } }));
    ai.usage = { inputTokens: 2000, outputTokens: 2000 };
    const started = await data(await call("editor", `studio/documents/${documentId}/ai`, "POST", { service: "proofreading" }), 201);
    await process_();
    let [job] = await db.select().from(docs.aiJobs).where(eq(docs.aiJobs.id, started.job.id));
    expect(job!.status).toBe("paused"); expect(job!.statusReason).toContain("Budget");
    expect((await notificationsOf("editor")).some((n) => n.title === "Lavorazione AI ferma per budget")).toBe(true);
    expect((await call("editor", `studio/jobs/${job!.id}/resume`, "POST", { reason: "Riprendo io" })).status).toBe(404);
    expect((await call("coord", `studio/jobs/${job!.id}/resume`, "POST", {})).status).toBe(422);
    await data(await call("owner", "crm/settings", "PUT", { key: "ai-rules", value: { ...aiRules, version: "ai-test-v3" } }));
    await data(await call("coord", `studio/jobs/${job!.id}/resume`, "POST", { reason: "Budget aggiuntivo approvato" }));
    [job] = await db.select().from(docs.aiJobs).where(eq(docs.aiJobs.id, started.job.id));
    expect(job!.status).toBe("queued"); expect(job!.budgetMicros).toBeGreaterThan(10_000);
    await data(await call("owner", "crm/automation/ai/pause", "POST", { reason: "Verifica dei costi" }));
    expect(await process_()).toMatchObject({ paused: true });
    expect((await db.select().from(docs.aiJobs).where(eq(docs.aiJobs.id, started.job.id)))[0]!.status).toBe("queued");
    await data(await call("owner", "crm/automation/ai/resume", "POST", { reason: "Costi verificati" }));
    ai.replies.push({ kind: "refuse" }, { kind: "refuse" }, { kind: "refuse" });
    await process_();
    [job] = await db.select().from(docs.aiJobs).where(eq(docs.aiJobs.id, started.job.id));
    expect(job!.status).toBe("failed");
    expect((await notificationsOf("editor")).some((n) => n.title === "Lavorazione AI non riuscita")).toBe(true);
    const logged = await db.select().from(platform.auditEvents).where(eq(platform.auditEvents.resourceId, job!.id));
    expect(logged.map((l) => l.action)).toContain("ai.job_resume");
    ai.usage = { inputTokens: 1000, outputTokens: 500 };
  });
});

describe("delivery, client revisions and contractual rounds", () => {
  it("delivers an immutable version with DOCX and PDF; the client sees only approved text", async () => {
    // Una lavorazione aperta blocca la consegna.
    const job = await data(await call("editor", `studio/documents/${documentId}/ai`, "POST", { service: "proofreading" }), 201);
    expect((await call("editor", `studio/documents/${documentId}/versions`, "POST", {})).status).toBe(409);
    await data(await call("coord", `studio/jobs/${job.job.id}/cancel`, "POST", { reason: "Non serve prima della consegna" }));
    await data(await call("editor", `studio/documents/${documentId}/comments`, "POST", { body: "Nota riservata del team sul finale", visibility: "internal" }), 201);
    const before = await data(await call("writer", `studio/client/${projectId}`));
    expect(before.documents[0].version).toBeNull(); expect(before.documents[0].paragraphs).toEqual([]);
    const version = await data(await call("editor", `studio/documents/${documentId}/versions`, "POST", {}), 201);
    // La consegna entra nel registro dei KPI come fatto del server, senza testo.
    const delivered = (await db.select().from(platform.funnelEvents)).filter((e) => e.name === "version_delivered");
    expect(delivered.length).toBe(1); expect(delivered[0]!.kind).toBe("economic"); expect(JSON.stringify(delivered[0]!.meta)).not.toMatch(/[a-zà-ù]{12,}/i);
    expect(version.version).toMatchObject({ label: "V1", kind: "delivery" });
    expect(version.version.docxFileId).toBeTruthy(); expect(version.version.pdfFileId).toBeTruthy();
    expect((await call("editor", `studio/documents/${documentId}/versions`, "POST", {})).status).toBe(409);
    const client = await data(await call("writer", `studio/client/${projectId}`));
    const text = JSON.stringify(client);
    expect(client.documents[0].paragraphs[1].text).toBe("Marta non sapeva perché il treno fosse in ritardo.");
    for (const hidden of ["Nota riservata", "Nota interna", "verificare il nome", "proofreading", "spentMicros", "aiJobs", "giunse in orario"]) expect(text).not.toContain(hidden);
    expect(client.rounds).toEqual({ included: null, used: 0 });
    const docx = await call("writer", `files/${version.version.docxFileId}/download`);
    expect(docx.status).toBe(200);
    expect((await readDocx(new Uint8Array(await docx.arrayBuffer()))).map((p) => p.text)).toContain("Aspettò un poco, poi tornò a casa.");
    expect((await call("stranger", `files/${version.version.docxFileId}/download`)).status).toBe(404);
    expect((await notificationsOf("writer")).some((n) => n.title === "Nuova versione del tuo testo")).toBe(true);
    // La chiave dell'email dipende dalla versione: ripetere l'avviso non crea un secondo invio.
    const { notifyClient } = await import("@/lib/platform/documents/service");
    const [proj] = await db.select().from(platform.projects).where(eq(platform.projects.id, projectId));
    const mails = async () => (await db.select().from(platform.emailOutbox)).filter((m) => m.eventKey.startsWith(`document:${projectId}:version:${version.version.id}:`)).length;
    expect(await mails()).toBe(1);
    await notifyClient(proj!, "Nuova versione del tuo testo", "ripetuto", `version:${version.version.id}`);
    expect(await mails()).toBe(1);
  });
  it("without contractual rounds a request waits for a person and starts no paid processing", async () => {
    const client = await data(await call("writer", `studio/client/${projectId}`));
    const paragraph = client.documents[0].paragraphs[2];
    await data(await call("writer", `studio/client-docs/${documentId}/comments`, "POST", { paragraphId: paragraph.id, body: "Questa frase è troppo brusca." }), 201);
    expect((await call("writer", `studio/client-docs/${documentId}/suggestions`, "POST", { paragraphId: paragraph.id, originalText: "poi", suggestedText: "e poi" })).status).toBe(403);
    await data(await call("coord", `studio/documents/${documentId}`, "PATCH", { clientAccess: "suggest" }));
    expect((await call("writer", `studio/client-docs/${documentId}/suggestions`, "POST", { paragraphId: paragraph.id, originalText: "non esiste", suggestedText: "x" })).status).toBe(422);
    await data(await call("writer", `studio/client-docs/${documentId}/suggestions`, "POST", { paragraphId: paragraph.id, originalText: "poi tornò", suggestedText: "e infine tornò" }), 201);
    const jobsBefore = (await db.select().from(docs.aiJobs)).length;
    const sent = await data(await call("writer", `studio/client-docs/${documentId}/revision-request`, "POST", { notes: "Rivedete il finale del primo capitolo." }));
    expect(sent.cycle).toMatchObject({ number: 1, status: "In valutazione", kind: "Da valutare" });
    expect((await db.select().from(docs.aiJobs)).length).toBe(jobsBefore);
    expect((await notificationsOf("coord")).some((n) => n.title.startsWith("Richiesta di revisione da valutare"))).toBe(true);
    // Il ciclo raccoglie commento e proposta insieme; il testo approvato non cambia.
    const [cycle] = await db.select().from(docs.revisionCycles).where(eq(docs.revisionCycles.documentId, documentId));
    expect(cycle).toMatchObject({ status: "needs_decision", kind: "pending_decision" });
    expect((await db.select().from(docs.docComments).where(eq(docs.docComments.cycleId, cycle!.id)))).toHaveLength(1);
    expect((await db.select().from(docs.docSuggestions).where(eq(docs.docSuggestions.cycleId, cycle!.id)))).toHaveLength(1);
    expect((await call("editor", `studio/cycles/${cycle!.id}/decide`, "POST", { kind: "included", reason: "Incluso" })).status).toBe(404);
    expect((await call("coord", `studio/cycles/${cycle!.id}/decide`, "POST", { kind: "extra_paid", reason: "Pagato?" })).status).toBe(422);
    const decided = await data(await call("coord", `studio/cycles/${cycle!.id}/decide`, "POST", { kind: "included", reason: "Il contratto prevede un giro di revisione", startAi: true }));
    expect(decided.jobId).toBeTruthy();
    const [job] = await db.select().from(docs.aiJobs).where(eq(docs.aiJobs.id, decided.jobId));
    expect(job).toMatchObject({ service: "client_revision", cycleId: cycle!.id });
    expect(job!.scope.paragraphIds).toEqual([paragraph.id]);
    expect(job!.instructions.map((i) => i.text)).toEqual(expect.arrayContaining(["Questa frase è troppo brusca.", "Rivedete il finale del primo capitolo."]));
    ai.replies.push({ kind: "ok", fn: (ps) => ({ suggestions: ps.map((x) => ({ paragraphId: x.paragraphId, kind: "replace", original: "poi tornò", suggested: "e infine tornò", reason: "Richiesta del cliente.", category: "contenuto" })), notes: [], names: [] }) });
    await process_();
    expect((await db.select().from(docs.revisionCycles).where(eq(docs.revisionCycles.id, cycle!.id)))[0]!.status).toBe("human_review");
    expect((await data(await call("writer", `studio/client/${projectId}`))).documents[0].cycles[0].status).toBe("In lavorazione");
  });
  it("keeps quality control separate and delivers the new version only after the check", async () => {
    const view = await data(await call("editor", `studio/documents/${documentId}`));
    const ai = view.proposals.find((p: { origin: string }) => p.origin === "ai");
    const client = view.proposals.find((p: { origin: string }) => p.origin === "client");
    await data(await call("editor", `studio/documents/${documentId}/decide`, "POST", { expectedRevision: view.revision.number, items: [{ id: ai.id, decision: "accept" }, { id: client.id, decision: "reject" }] }));
    expect((await call("editor", `studio/documents/${documentId}/qa`, "POST", {})).status).toBe(409);
    await data(await call("owner", `crm/projects/${projectId}/ops`, "PATCH", { qaOwnerId: actors.coord!.id }));
    await data(await call("editor", `studio/documents/${documentId}/qa`, "POST", {}));
    expect((await notificationsOf("coord")).some((n) => n.title === "Documento da controllare in qualità")).toBe(true);
    const cycle = (await db.select().from(docs.revisionCycles).where(eq(docs.revisionCycles.documentId, documentId)))[0]!;
    const blocked = await call("editor", `studio/documents/${documentId}/versions`, "POST", { cycleId: cycle.id });
    expect(blocked.status).toBe(409); expect((await blocked.json()).code).toBe("QA_PENDING");
    const v2 = await data(await call("coord", `studio/documents/${documentId}/versions`, "POST", { cycleId: cycle.id }), 201);
    expect(v2.version.label).toBe("V2");
    expect((await db.select().from(docs.revisionCycles).where(eq(docs.revisionCycles.id, cycle.id)))[0]).toMatchObject({ status: "delivered", deliveredVersionId: v2.version.id });
    const versions = await db.select().from(docs.docVersions).where(eq(docs.docVersions.documentId, documentId));
    expect(versions.map((v) => v.label).sort()).toEqual(["Originale", "V1", "V2"]);
    expect(new Set(versions.map((v) => v.contentHash)).size).toBe(3);
    const client2 = await data(await call("writer", `studio/client/${projectId}`));
    expect(client2.documents[0].paragraphs[2].text).toBe("Aspettò un poco, e infine tornò a casa.");
    expect(client2.documents[0].versions.map((v: { label: string }) => v.label)).toEqual(["V2", "V1"]);
  });
  it("counts rounds from the project, auto-starts an included round only when the rules allow it and never starts an extra", async () => {
    expect((await call("editor", `studio/projects/${projectId}/rounds`, "PUT", { rounds: 2, reason: "Da contratto" })).status).toBe(404);
    await data(await call("coord", `studio/projects/${projectId}/rounds`, "PUT", { rounds: 2, reason: "Due giri di revisione da contratto" }));
    await data(await call("owner", "crm/settings", "PUT", { key: "revision-rules", value: { version: "rev-test-v1", roundsIncludedByService: {}, autoStartIncluded: true } }));
    const client = await data(await call("writer", `studio/client/${projectId}`));
    expect(client.rounds).toEqual({ included: 2, used: 1 });
    const first = client.documents[0].paragraphs[1];
    await data(await call("writer", `studio/client-docs/${documentId}/comments`, "POST", { paragraphId: first.id, body: "Il nome Marta va cambiato in Anna." }), 201);
    const sent = await data(await call("writer", `studio/client-docs/${documentId}/revision-request`, "POST", { level: "chapter" }));
    expect(sent.cycle).toMatchObject({ number: 2, kind: "Inclusa nel contratto" });
    const [job] = await db.select().from(docs.aiJobs).where(and(eq(docs.aiJobs.documentId, documentId), eq(docs.aiJobs.status, "queued")));
    expect(job?.service).toBe("client_revision"); expect(job!.createdBy).toBeNull();
    // Ambito «capitolo»: dal titolo al capitolo successivo.
    expect(job!.scope.paragraphIds).toHaveLength(3);
    await data(await call("coord", `studio/jobs/${job!.id}/cancel`, "POST", { reason: "Lavorata a mano" }));
    await db.update(docs.revisionCycles).set({ status: "delivered" }).where(eq(docs.revisionCycles.documentId, documentId));
    await data(await call("writer", `studio/client-docs/${documentId}/comments`, "POST", { paragraphId: first.id, body: "Ancora una modifica, per favore." }), 201);
    const extra = await data(await call("writer", `studio/client-docs/${documentId}/revision-request`, "POST", {}));
    expect(extra.cycle).toMatchObject({ number: 3, kind: "Fuori contratto", status: "Richiede un preventivo" });
    expect((await db.select().from(docs.aiJobs).where(and(eq(docs.aiJobs.documentId, documentId), eq(docs.aiJobs.status, "queued"))))).toHaveLength(0);
    expect((await notificationsOf("coord")).some((n) => n.title.startsWith("Richiesta di revisione fuori contratto"))).toBe(true);
  });
});

describe("Google Docs adapter (simulated Google APIs)", () => {
  it("connects with server-side encrypted tokens, links, pulls changes as a revision, refuses conflicts and handles revoked tokens", async () => {
    expect((await call("editor", "studio/google/connect", "POST", {})).status).toBe(404);
    expect((await call("owner", "studio/google/connect", "POST", {})).status).toBe(503);
    Object.assign(process.env, { GOOGLE_CLIENT_ID: "synthetic-client.apps.googleusercontent.com", GOOGLE_CLIENT_SECRET: "synthetic-secret" });
    const { url } = await data(await call("owner", "studio/google/connect", "POST", {}));
    const state = new URL(url).searchParams.get("state")!;
    expect(new URL(url).searchParams.get("scope")).toContain("drive.file");
    const { googleCallback, resetGoogleTokenCache } = await import("@/lib/platform/documents/google");
    await expect(googleCallback("code", "wrong-state")).rejects.toMatchObject({ code: "INVALID_STATE" });
    await googleCallback("code", state);
    const [conn] = await db.select().from(docs.externalConnections).where(eq(docs.externalConnections.provider, "google"));
    expect(conn).toMatchObject({ status: "connected", accountEmail: "studio@example.test" });
    expect(conn!.encryptedToken).not.toContain("synthetic-refresh-token");
    const status = await data(await call("editor", "studio/google"));
    expect(JSON.stringify(status)).not.toContain("synthetic"); expect(status.suggestMode).toBe("proemios");
    const linked = await data(await call("coord", `studio/documents/${documentId}/google-link`, "POST", {}));
    const remote = google.docs.get(linked.externalId)!;
    const view = await data(await call("editor", `studio/documents/${documentId}`));
    expect(remote.paragraphs).toEqual(view.revision.paragraphs.map((p: { text: string }) => p.text));
    // Anche con credenziali, connessione e token già memorizzati, un deployment
    // non può esportare, sincronizzare o condividere manoscritti su Google.
    const beforeRemote = JSON.stringify(remote);
    const beforeShares = google.shares.length;
    const beforeDocs = google.docs.size;
    process.env.VERCEL = "1";
    try {
      expect(await data(await call("editor", "studio/google"))).toMatchObject({ configured: false, status: "disabled", accountEmail: null });
      expect((await call("owner", "studio/google/connect", "POST", {})).status).toBe(503);
      await expect(googleCallback("code", state)).rejects.toMatchObject({ code: "GOOGLE_DISABLED" });
      expect((await call("coord", `studio/documents/${documentId}/google-link`, "POST", {})).status).toBe(503);
      expect((await call("editor", `studio/documents/${documentId}/google-pull`, "POST", { expectedRevision: view.revision.number })).status).toBe(503);
      expect((await call("editor", `studio/documents/${documentId}/google-push`, "POST", {})).status).toBe(503);
      expect((await call("coord", `studio/documents/${documentId}/google-share`, "POST", { mode: "commenter" })).status).toBe(503);
      expect(JSON.stringify(remote)).toBe(beforeRemote);
      expect(google.docs.size).toBe(beforeDocs);
      expect(google.shares).toHaveLength(beforeShares);
    } finally { delete process.env.VERCEL; }
    // Modifica fatta in Google: rientra come revisione con gli stessi id di paragrafo.
    remote.paragraphs[4] = "La mattina seguente il treno fu in perfetto orario."; remote.revision++;
    expect((await call("editor", `studio/documents/${documentId}/google-pull`, "POST", { expectedRevision: view.revision.number - 1 })).status).toBe(409);
    const pulled = await data(await call("editor", `studio/documents/${documentId}/google-pull`, "POST", { expectedRevision: view.revision.number }));
    expect(pulled).toMatchObject({ changed: true, revision: view.revision.number + 1 });
    const synced = await data(await call("editor", `studio/documents/${documentId}`));
    expect(synced.revision.paragraphs.map((p: { id: string }) => p.id)).toEqual(view.revision.paragraphs.map((p: { id: string }) => p.id));
    // Proposta accettata in Proemios → applicata a Google; se Google è cambiato nel frattempo, nessuna sovrascrittura.
    await data(await call("editor", `studio/documents/${documentId}/edit`, "POST", { expectedRevision: synced.revision.number, changes: [{ paragraphId: synced.revision.paragraphs[0].id, text: "Capitolo 1" }] }));
    remote.revision++;
    const conflict = await call("editor", `studio/documents/${documentId}/google-push`, "POST", {});
    expect(conflict.status).toBe(409); expect((await conflict.json()).code).toBe("GOOGLE_CONFLICT");
    await db.update(docs.documents).set({ externalRevisionId: `r${remote.revision}` }).where(eq(docs.documents.id, documentId));
    expect(await data(await call("editor", `studio/documents/${documentId}/google-push`, "POST", {}))).toEqual({ changed: 1 });
    expect(remote.paragraphs[0]).toBe("Capitolo 1");
    expect((await call("coord", `studio/documents/${documentId}/google-share`, "POST", { mode: "writer" })).status).toBe(422);
    await data(await call("coord", `studio/documents/${documentId}/google-share`, "POST", { mode: "commenter" }));
    expect(google.shares.at(-1)).toMatchObject({ body: { role: "commenter", emailAddress: actors.writer!.email } });
    expect(String((google.shares.at(-1) as { url: string }).url)).toContain("sendNotificationEmail=false");
    google.tokenError = "invalid_grant"; resetGoogleTokenCache();
    const expired = await call("editor", `studio/documents/${documentId}/google-pull`, "POST", { expectedRevision: synced.revision.number + 1 });
    expect(expired.status).toBe(409); expect((await expired.json()).code).toBe("GOOGLE_TOKEN_EXPIRED");
    expect((await db.select().from(docs.externalConnections))[0]!.status).toBe("revoked");
  });
});

describe("seller home and sales assistant (drafts only)", () => {
  it("shows clickable buckets from the derived pipeline and commissions from the register", async () => {
    const deal = await data(await call("seller", "crm/deals", "POST", { contact: { name: "Paola Prospect", email: "paola.prospect@example.test" }, title: "Romanzo di Paola", priority: "urgent", nextAction: "Prima telefonata", nextActionAt: new Date(Date.now() - 86400_000).toISOString() }), 201);
    const home = await data(await call("seller", "crm/seller"));
    const ids = (key: string) => home.buckets.find((b: { key: string }) => b.key === key).deals.map((d: { id: string }) => d.id);
    expect(ids("new")).toContain(deal.deal.id); expect(ids("urgent")).toContain(deal.deal.id); expect(ids("overdue")).toContain(deal.deal.id);
    // Una richiesta dal preventivatore ha solo la stima automatica: resta tra i nuovi contatti finché il venditore non fa una proposta.
    const fromCalculator = await data(await call("seller", "crm/deals", "POST", { contact: { name: "Marisa Stima", email: "marisa.stima@example.test" }, title: "Romanzo di Marisa", nextAction: "Primo contatto", nextActionAt: new Date(Date.now() + 2 * 86400_000).toISOString() }), 201);
    const [calcLead] = await db.insert(schema.leads).values({ nome: "Marisa Stima", email: "marisa.stima@example.test", fonte: "preventivo" }).returning();
    const [estimate] = await db.insert(schema.quotes).values({ leadId: calcLead!.id, input: { projectType: "romanzo", wordCount: 60000 }, pacchettiGenerati: [], prezzoTotale: 1500, acconto: 600 }).returning();
    await db.insert(platform.quoteRecords).values({ quoteId: estimate!.id, pricingVersion: "test", dealId: fromCalculator.deal.id, commercialState: "estimate" });
    const home2 = await data(await call("seller", "crm/seller"));
    expect(home2.buckets.find((b: { key: string }) => b.key === "new").deals.map((d: { id: string }) => d.id)).toContain(fromCalculator.deal.id);
    expect(home.commissions.accrued.cents).toBeGreaterThan(0);
    expect(JSON.stringify(home)).not.toContain("paola.prospect@example.test");
    expect((await call("writer", "crm/seller")).status).toBe(404);
    // Soglie configurabili: versione approvata, effetto solo sul raggruppamento.
    expect((await call("seller", "crm/settings", "PUT", { key: "seller-rules", value: { version: "venditore-v2", newLeadHours: 1, unansweredDays: 5, abandonedCheckoutHours: 12, expiringDays: 10 } })).status).not.toBe(200);
    await data(await call("owner", "crm/settings", "PUT", { key: "seller-rules", value: { version: "venditore-v2", newLeadHours: 1, unansweredDays: 5, abandonedCheckoutHours: 12, expiringDays: 10 } }));
    const tuned = await data(await call("seller", "crm/seller"));
    expect(tuned.buckets.find((b: { key: string }) => b.key === "unanswered").hint).toContain("5 giorni");
    expect(tuned.buckets.find((b: { key: string }) => b.key === "new").deals.map((d: { id: string }) => d.id)).toContain(deal.deal.id);
  });
  it("drafts only when enabled, never sends, keeps contact details out of the prompt and flags discounts", async () => {
    const [deal] = await db.select().from(schema.crmDeals).where(eq(schema.crmDeals.title, "Romanzo di Paola"));
    expect((await call("seller", `crm/deals/${deal!.id}/assistant`, "POST", { purpose: "follow_up" })).status).toBe(409);
    await data(await call("owner", "crm/settings", "PUT", { key: "ai-rules", value: { ...aiRules, version: "ai-test-v9", salesAssistant: true } }));
    // Regola attiva ma senza interruttore e tetto propri: Ernesto resta spento, anche con l'AI editoriale accesa.
    expect((await call("seller", `crm/deals/${deal!.id}/assistant`, "POST", { purpose: "follow_up" })).status).toBe(409);
    await data(await call("owner", "crm/settings", "PUT", { key: "ai-rules", value: { ...aiRules, version: "ai-test-v10", salesAssistant: true, salesMonthlyCapUsd: 20 } }));
    process.env.ERNESTO_ENABLED = "1";
    expect((await call("stranger", `crm/deals/${deal!.id}/assistant`, "POST", { purpose: "follow_up" })).status).not.toBe(200);
    const outbox = (await db.select().from(platform.emailOutbox)).length;
    ai.replies.push({ kind: "ok", fn: () => ({ channel: "email", subject: "Il tuo romanzo", draft: "Gentile Paola, posso offrirti uno sconto del 10% se confermi oggi.", points: ["Ricontatto"], cautions: [] }) });
    const r = await data(await call("seller", `crm/deals/${deal!.id}/assistant`, "POST", { purpose: "follow_up", notes: "Ha chiesto i tempi" }));
    expect(r.sent).toBe(false); expect(r.draft.cautions[0]).toMatch(/sconti/);
    const prompt = ai.calls.at(-1)!;
    expect(prompt.user).not.toContain("paola.prospect@example.test"); expect(prompt.user).toContain("Paola"); expect(prompt.user).not.toContain("Prospect");
    expect(prompt.system).toMatch(/Non proporre sconti/);
    expect((await db.select().from(platform.emailOutbox)).length).toBe(outbox);
    const usage = await db.select().from(docs.aiUsage).where(eq(docs.aiUsage.dealId, deal!.id));
    expect(usage[0]).toMatchObject({ purpose: "sales_assistant", outcome: "ok" });
    // Pilota in euro: tetto complessivo e per persona, consumo visibile, blocco al tetto (prima di chiamare il modello).
    await data(await call("owner", "crm/settings", "PUT", { key: "ai-rules", value: { ...aiRules, version: "ai-test-v11", salesAssistant: true, salesMonthlyCapEur: 50, salesUserMonthlyCapEur: 0.000001, usdPerEur: 1 } }));
    const budget = (await data(await call("seller", "crm/ernesto/status"))).budget;
    expect(budget).toMatchObject({ capEur: 50, usdPerEur: 1 });
    expect(budget.userSpentEur).toBeGreaterThan(0);
    const calls = ai.calls.length;
    const capped = await call("seller", `crm/deals/${deal!.id}/assistant`, "POST", { purpose: "follow_up" });
    expect(capped.status).toBe(409); expect((await capped.json()).errore).toContain("tuo tetto");
    expect(ai.calls.length).toBe(calls);
    // Un altro venditore non è bloccato dal tetto di Edgar.
    await createActor("seller3", "seller");
    expect((await data(await call("seller3", "crm/ernesto/status"))).ai.enabled).toBe(true);
    await data(await call("owner", "crm/settings", "PUT", { key: "ai-rules", value: { ...aiRules, version: "ai-test-v12", salesAssistant: true, salesMonthlyCapEur: 0.000001, usdPerEur: 1 } }));
    expect((await data(await call("seller3", "crm/ernesto/status"))).ai.reason).toContain("Tetto mensile di Ernesto raggiunto");
    await data(await call("owner", "crm/settings", "PUT", { key: "ai-rules", value: { ...aiRules, version: "ai-test-v13", salesAssistant: true, salesMonthlyCapUsd: 20 } }));
  });
});

describe("Ernesto: analysis without AI, single-use confirmations, tool loop with the seller's permissions", () => {
  const dealOf = async () => (await db.select().from(schema.crmDeals).where(eq(schema.crmDeals.title, "Romanzo di Paola")))[0]!;
  it("works deterministically, and the AI part stays off without its own switch", async () => {
    const deal = await dealOf();
    const off = process.env.ERNESTO_ENABLED; delete process.env.ERNESTO_ENABLED;
    try {
      expect((await data(await call("seller", "crm/ernesto/status"))).ai.enabled).toBe(false);
      const chat = await call("seller", "crm/ernesto/chat", "POST", { message: "Cosa faccio oggi?" });
      expect(chat.status).toBe(409); expect((await chat.json()).errore).toContain("ERNESTO_ENABLED");
      const today = await data(await call("seller", "crm/ernesto/today"));
      expect(today.deals.map((d: { id: string }) => d.id)).toContain(deal.id);
      const detail = await data(await call("seller", `crm/ernesto/deals/${deal.id}`));
      expect(detail.analysis.signals.map((x: { key: string }) => x.key)).toContain("promise_overdue");
      expect(JSON.stringify(detail)).not.toContain("paola.prospect@example.test");
      expect((await call("stranger", `crm/ernesto/deals/${deal.id}`)).status).not.toBe(200);
    } finally { process.env.ERNESTO_ENABLED = off; }
  });

  it("executes an action only with the right single-use token, for the same person, on unchanged data", async () => {
    const deal = await dealOf();
    await createActor("seller2", "seller");
    const at = new Date(Date.now() + 2 * 86400_000).toISOString();
    expect((await call("seller2", `crm/ernesto/deals/${deal.id}/propose`, "POST", { kind: "next_action", payload: { nextAction: "Richiamare Paola", nextActionAt: at } })).status).not.toBe(201);
    const p = await data(await call("seller", `crm/ernesto/deals/${deal.id}/propose`, "POST", { kind: "next_action", payload: { nextAction: "Richiamare Paola", nextActionAt: at } }), 201);
    expect(p.summary).toContain("Richiamare Paola");
    const [stored] = await db.select().from(schema.ernestoActions).where(eq(schema.ernestoActions.id, p.id));
    expect(stored!.tokenHash).not.toBe(p.token); expect(JSON.stringify(stored)).not.toContain(p.token);
    expect((await call("seller2", `crm/ernesto/actions/${p.id}`, "POST", { token: p.token, decision: "confirm" })).status).toBe(409);
    expect((await data(await call("seller", `crm/ernesto/actions/${p.id}`, "POST", { token: p.token, decision: "confirm" }))).status).toBe("executed");
    expect((await dealOf()).nextAction).toBe("Richiamare Paola");
    const again = await call("seller", `crm/ernesto/actions/${p.id}`, "POST", { token: p.token, decision: "confirm" });
    expect(again.status).toBe(409); expect((await again.json()).codice ?? "ACTION_USED").toBeTruthy();
    // Wrong token.
    const q = await data(await call("seller", `crm/ernesto/deals/${deal.id}/propose`, "POST", { kind: "note", payload: { body: "Chiede i tempi di consegna" } }), 201);
    expect((await call("seller", `crm/ernesto/actions/${q.id}`, "POST", { token: "x".repeat(32), decision: "confirm" })).status).toBe(403);
    // The deal changes after the proposal: the confirmation is refused.
    const r = await data(await call("seller", `crm/ernesto/deals/${deal.id}/propose`, "POST", { kind: "note", payload: { body: "Nota" } }), 201);
    await data(await call("seller", `crm/deals/${deal.id}`, "PATCH", { priority: "normal" }));
    const stale = await call("seller", `crm/ernesto/actions/${r.id}`, "POST", { token: r.token, decision: "confirm" });
    expect(stale.status).toBe(409); expect(await stale.text()).toContain("cambiata");
    // Approval request goes to Valerio, not applied by itself.
    const ap = await data(await call("seller", `crm/ernesto/deals/${deal.id}/propose`, "POST", { kind: "approval", payload: { reason: "Il cliente chiede un pagamento in tre rate fuori regola", quoteId: null } }), 201);
    await data(await call("seller", `crm/ernesto/actions/${ap.id}`, "POST", { token: ap.token, decision: "confirm" }));
    const approvals = await db.select().from(schema.crmApprovals).where(eq(schema.crmApprovals.kind, "exception"));
    expect(approvals[0]).toMatchObject({ status: "pending", requestedBy: actors.seller!.id, dealId: deal.id });
  });

  it("runs tools with the seller's permissions, only proposes, flags discounts, records the cost, ignores other sellers' deals", async () => {
    const deal = await dealOf();
    const other = await data(await call("seller2", "crm/deals", "POST", { contact: { name: "Bruno Altro", email: "bruno.altro@example.test" }, title: "Saggio di Bruno", priority: "normal", nextAction: "Prima telefonata", nextActionAt: new Date(Date.now() + 86400_000).toISOString() }), 201);
    const aiClient = await import("@/lib/platform/ai-client");
    const seen: unknown[] = [];
    let step = 0;
    aiClient.setToolTransport(async (req) => {
      seen.push(req.messages);
      step++;
      const usages = [{ model: req.model, inputTokens: 800, outputTokens: 200, cacheReadTokens: 0, cacheWriteTokens: 0 }];
      if (step === 1) return { text: "", stop: "tool_use", usages, content: [], calls: [{ id: "t1", name: "get_deal_context", input: { dealId: deal.id } }, { id: "t2", name: "get_deal_context", input: { dealId: other.deal.id } }] };
      if (step === 2) return { text: "", stop: "tool_use", usages, content: [], calls: [{ id: "t3", name: "propose_note", input: { dealId: deal.id, body: "Paola chiede i tempi" } }, { id: "t4", name: "draft_client_message", input: { dealId: deal.id, purpose: "follow_up", channel: "email", subject: "Il tuo romanzo", text: "Gentile Paola, se confermi oggi ti faccio il 15% di sconto." } }, { id: "t5", name: "compute_quote", input: { input: { projectType: "romanzo", textState: "finito-revisionato", wordCount: 60000, requestedServices: ["editing"], urgency: "standard" } } }] };
      return { text: "Ho preparato una nota da confermare e una bozza da rivedere.", stop: "end_turn", usages, content: [], calls: [] };
    });
    try {
      const outbox = (await db.select().from(platform.emailOutbox)).length;
      const r = await data(await call("seller", "crm/ernesto/chat", "POST", { message: "Aiutami con Paola", dealId: deal.id }));
      expect(r.sent).toBe(false); expect(r.answer).toContain("bozza");
      expect(r.actions).toHaveLength(1); expect(r.actions[0].kind).toBe("note");
      const [pending] = await db.select().from(schema.ernestoActions).where(eq(schema.ernestoActions.id, r.actions[0].id));
      expect(pending!.status).toBe("pending");
      expect(r.drafts[0].cautions.join(" ")).toMatch(/sconti/);
      const toolResults = JSON.stringify(seen.at(-1));
      expect(toolResults).toContain("is_error\":true"); // trattativa di un altro venditore: rifiutata
      expect(toolResults).not.toContain("Saggio di Bruno");
      expect(toolResults).not.toContain("paola.prospect@example.test");
      expect(toolResults).toMatch(/imponibile_euro/);
      expect((await db.select().from(platform.emailOutbox)).length).toBe(outbox);
      const usage = await db.select().from(docs.aiUsage).where(and(eq(docs.aiUsage.dealId, deal.id), eq(docs.aiUsage.purpose, "sales_assistant")));
      expect(usage.length).toBeGreaterThanOrEqual(3);
      expect((await db.select().from(schema.ernestoMessages).where(eq(schema.ernestoMessages.actorId, actors.seller!.id))).map((m) => m.role)).toEqual(expect.arrayContaining(["user", "assistant"]));
      // Asking about another seller's deal is refused before any model call.
      const before = step;
      expect((await call("seller", "crm/ernesto/chat", "POST", { message: "E Bruno?", dealId: other.deal.id })).status).not.toBe(200);
      expect(step).toBe(before);
    } finally { aiClient.setToolTransport(null); }
  });

  it("has its own spending cap, separate from the editorial engine", async () => {
    const deal = await dealOf();
    await db.insert(docs.aiUsage).values({ purpose: "sales_assistant", dealId: deal.id, actorId: actors.seller!.id, model: "claude-opus-5-5", inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, costMicros: 25_000_000, priceVersion: "test", outcome: "ok" });
    const status = await data(await call("seller", "crm/ernesto/status"));
    expect(status.ai.enabled).toBe(false); expect(status.ai.reason).toContain("Tetto mensile di Ernesto");
    const { aiBlocker } = await import("@/lib/platform/ai-client");
    expect(String(await aiBlocker())).not.toMatch(/Tetto/);
  });
});

describe("control room: real indicators, AI costs and margins, production dashboard", () => {
  it("shows sections by permission and explains unavailable indicators instead of inventing them", async () => {
    const owner = await data(await call("owner", "crm/admin"));
    for (const key of ["sales", "finance", "production", "marketing", "technology"]) expect(Array.isArray(owner.sections[key])).toBe(true);
    const finance = await data(await call("finance", "crm/admin"));
    expect(Array.isArray(finance.sections.finance)).toBe(true); expect(finance.sections.marketing).toBeNull(); expect(finance.sections.technology).toBeNull();
    const marketing = await data(await call("marketing", "crm/admin"));
    expect(marketing.sections.finance).toBeNull(); expect(Array.isArray(marketing.sections.marketing)).toBe(true);
    expect([403, 404]).toContain((await call("writer", "crm/admin")).status);
    expect([403, 404]).toContain((await call("seller", "crm/admin/margins")).status);
    const byKey = Object.fromEntries((owner.sections.sales as Array<{ key: string; value: unknown; status: string }>).map((i) => [i.key, i]));
    expect(typeof byKey.leads_per_day!.value).toBe("number");
    expect(byKey.average_ticket!.status === "ok" ? Number(byKey.average_ticket!.value) > 0 : byKey.average_ticket!.value === null).toBe(true);
    for (const section of Object.values(owner.sections) as Array<Array<{ status: string; reason?: string; value: unknown }>>)
      for (const i of section) if (i.status === "unavailable") { expect(i.reason).toBeTruthy(); expect(i.value).toBeNull(); }
  });
  it("computes the contribution margin from contract, commissions, AI cost and recorded costs only once the exchange rate is approved", async () => {
    expect((await call("editor", `crm/projects/${projectId}/costs`, "POST", { kind: "editor_fee", amountCents: 25000, description: "Compenso correzione" })).status).not.toBe(201);
    await data(await call("finance", `crm/projects/${projectId}/costs`, "POST", { kind: "editor_fee", amountCents: 25000, description: "Compenso correzione" }), 201);
    let margins = await data(await call("owner", "crm/admin/margins"));
    let row = margins.rows.find((p: { projectId: string }) => p.projectId === projectId);
    expect(row.aiUsdMicros).toBeGreaterThan(0); expect(row.marginCents).toBeNull(); expect(row.editorCents).toBe(25000);
    expect(row.missing.join(" ")).toMatch(/cambio/i);
    await data(await call("owner", "crm/settings", "PUT", { key: "cost-rules", value: { version: "cost-test-v1", usdToEurRate: 0.9 } }));
    margins = await data(await call("owner", "crm/admin/margins"));
    row = margins.rows.find((p: { projectId: string }) => p.projectId === projectId);
    const [contract] = await db.select().from(platform.contracts).where(eq(platform.contracts.quoteId, quoteId));
    const commissions = (await db.select().from(platform.commissions)).filter((c) => c.status !== "held").reduce((n, c) => n + c.amountCents, 0);
    const aiEur = Math.round((row.aiUsdMicros / 1_000_000) * 0.9 * 100);
    expect(row.aiCents).toBe(aiEur);
    expect(row.marginCents).toBe(contract!.orderSheet.amounts.netCents - commissions - aiEur - 25000);
  });
  it("lists production work per section with direct links and limits operators to their projects", async () => {
    const coord = await data(await call("coord", "studio/production"));
    const row = coord.projects.find((p: { id: string }) => p.id === projectId);
    expect(row.documents[0].id).toBe(documentId);
    expect(coord.sections.clientRevisions).toContain(projectId);
    expect(coord.problems.some((p: { kind: string }) => p.kind === "revision")).toBe(true);
    // Consumatore senza avvio anticipato: il progetto aspetta il termine di recesso.
    const [c] = await db.select().from(platform.contracts).where(eq(platform.contracts.quoteId, quoteId));
    await db.update(platform.contracts).set({ consumer: true, acceptances: { ...c!.acceptances, earlyStart: false }, withdrawalDeadline: new Date(Date.now() + 86400_000), withdrawalRequestedAt: null }).where(eq(platform.contracts.id, c!.id));
    expect((await data(await call("coord", "studio/production"))).sections.withdrawalWait).toContain(projectId);
    // Con l'avvio anticipato richiesto espressamente il progetto non aspetta.
    await db.update(platform.contracts).set({ acceptances: { ...c!.acceptances, earlyStart: true } }).where(eq(platform.contracts.id, c!.id));
    expect((await data(await call("coord", "studio/production"))).sections.withdrawalWait).not.toContain(projectId);
    await db.update(platform.contracts).set({ consumer: c!.consumer, acceptances: c!.acceptances, withdrawalDeadline: c!.withdrawalDeadline, withdrawalRequestedAt: c!.withdrawalRequestedAt }).where(eq(platform.contracts.id, c!.id));
    expect((await call("writer", "studio/production")).status).toBe(404);
    expect((await call("seller", "studio/production")).status).toBe(404);
    const queue = await data(await call("owner", "studio/queue"));
    expect(queue.jobs.length).toBeGreaterThan(0);
    expect((await call("editor", "studio/queue")).status).toBe(404);
  });
  it("reports AI and Google in diagnostics without exposing secrets", async () => {
    const diag = await data(await call("owner", "crm/diagnostics"));
    const text = JSON.stringify(diag);
    expect(text).not.toContain("sk-ant-synthetic"); expect(text).not.toContain("synthetic-secret");
    const items = diag.items as Array<{ key: string; state: string }>;
    expect(items.find((i) => i.key === "anthropic")).toBeTruthy();
    expect(items.find((i) => i.key === "google")?.state).toBe("error");
  });
});

describe("direct upload of large files (Blob simulated by the local file store)", () => {
  it("accepts only this project's and this person's paths, re-checks the file and never registers it twice", async () => {
    const { directPathAllowed, directKeyAllowed } = await import("@/lib/platform/direct-upload");
    const me = actors.writer!.id, other = actors.stranger!.id, file = randomUUID();
    expect(directPathAllowed(`projects/${projectId}/direct/${me}/${file}.docx`, projectId, me)).toBe(true);
    expect(directPathAllowed(`projects/${projectId}/direct/${other}/${file}.docx`, projectId, me)).toBe(false);
    expect(directPathAllowed(`projects/${randomUUID()}/direct/${me}/${file}.docx`, projectId, me)).toBe(false);
    expect(directPathAllowed(`projects/${projectId}/direct/${me}/${file}.exe`, projectId, me)).toBe(false);
    expect(directKeyAllowed(`https://abc.private.blob.vercel-storage.com/projects/${projectId}/direct/${me}/${file}.pdf`, projectId, me)).toBe(true);
    expect(directKeyAllowed(`https://evil.example.com/projects/${projectId}/direct/${me}/${file}.pdf`, projectId, me)).toBe(false);
    expect(directKeyAllowed(`https://abc.private.blob.vercel-storage.com/projects/${projectId}/direct/${other}/${file}.pdf`, projectId, me)).toBe(false);
    // Senza archivio Blob configurato il token non viene emesso.
    expect((await call("writer", `projects/${projectId}/files/direct`, "POST", { type: "blob.generate-client-token", payload: { pathname: `projects/${projectId}/direct/${me}/${file}.txt`, clientPayload: null, multipart: false } })).status).toBe(503);
    const { writeFile, mkdir, access: exists } = await import("node:fs/promises");
    const dir = process.env.PROEMIOS_TEST_FILE_DIR!; await mkdir(dir, { recursive: true });
    const big = randomUUID(); await writeFile(join(dir, big), Buffer.from("Testo lungo di prova. ".repeat(250_000)));
    expect((await call("stranger", `projects/${projectId}/files/register`, "POST", { key: `test:${big}`, name: "lungo.txt" })).status).toBe(404);
    const saved = await data(await call("writer", `projects/${projectId}/files/register`, "POST", { key: `test:${big}`, name: "lungo.txt" }), 201);
    expect(saved.file.status).toBe("ready"); expect(saved.file.size).toBeGreaterThan(4 * 1024 * 1024);
    expect((await call("writer", `projects/${projectId}/files/register`, "POST", { key: `test:${big}`, name: "lungo.txt" })).status).toBe(409);
    const bad = randomUUID(); await writeFile(join(dir, bad), Buffer.from("non è un pdf"));
    expect((await call("writer", `projects/${projectId}/files/register`, "POST", { key: `test:${bad}`, name: "falso.pdf" })).status).toBe(422);
    await expect(exists(join(dir, bad))).rejects.toThrow();
  });
});

describe("final version: delivered to the client only after the confirmed balance", () => {
  const deliveries = async () => (await db.select().from(platform.projectFiles).where(and(eq(platform.projectFiles.projectId, projectId), eq(platform.projectFiles.kind, "delivery")))).length;
  const versionCount = async () => (await db.select().from(docs.docVersions).where(eq(docs.docVersions.documentId, documentId))).length;
  const clientNotices = async () => (await notificationsOf("writer")).filter((n) => n.title === "Nuova versione del tuo testo").length;
  const projectState = async () => { const [p] = await db.select({ stage: platform.projects.stage, opsStatus: platform.projects.opsStatus }).from(platform.projects).where(eq(platform.projects.id, projectId)); return p; };
  /** Una nuova revisione del testo, così ogni approvazione ha qualcosa da approvare. */
  const bump = async (text: string) => {
    const view = await data(await call("owner", `studio/documents/${documentId}`));
    const last = view.revision.paragraphs[view.revision.paragraphs.length - 1];
    await data(await call("owner", `studio/documents/${documentId}/edit`, "POST", { expectedRevision: view.revision.number, changes: [{ paragraphId: last.id, text }] }));
  };
  const approvals = async () => (await db.select().from(platform.auditEvents).where(and(eq(platform.auditEvents.resourceId, documentId), eq(platform.auditEvents.action, "document.version_approved")))).length;
  const setQuote = (stato: "deposit_paid" | "won") => db.update(schema.quotes).set({ stato }).where(eq(schema.quotes.id, quoteId));

  it("refuses a delivered final version before the balance, for every role, without writing anything", async () => {
    await setQuote("deposit_paid");
    expect((await data(await call("coord", `studio/documents/${documentId}`))).finalDeliveryAllowed).toBe(false);
    await bump("Il treno ripartì all'alba.");
    const before = { files: await deliveries(), versions: await versionCount(), notices: await clientNotices(), project: await projectState(), approvals: await approvals() };
    for (const who of ["coord", "owner"]) {
      const refused = await call(who, `studio/documents/${documentId}/versions`, "POST", { final: true, deliver: true });
      expect(refused.status).toBe(409); expect((await refused.json()).code).toBe("BALANCE_REQUIRED");
    }
    expect(await deliveries()).toBe(before.files);
    expect(await versionCount()).toBe(before.versions);
    expect(await clientNotices()).toBe(before.notices);
    expect(await projectState()).toEqual(before.project);
    expect(await approvals()).toBe(before.approvals);
  });
  it("still delivers intermediate versions and approves an undelivered final version after the deposit", async () => {
    const files = await deliveries();
    const intermediate = await data(await call("owner", `studio/documents/${documentId}/versions`, "POST", {}), 201);
    expect(intermediate.version.kind).toBe("delivery"); expect(intermediate.version.docxFileId).toBeTruthy();
    expect(await deliveries()).toBe(files + 2);
    expect((await data(await call("writer", `studio/client/${projectId}`))).documents[0].versions[0].label).toBe(intermediate.version.label);
    await bump("Il treno ripartì all'alba, senza fretta.");
    const notices = await clientNotices();
    const undelivered = await data(await call("owner", `studio/documents/${documentId}/versions`, "POST", { final: true, deliver: false }), 201);
    expect(undelivered.version).toMatchObject({ kind: "final", label: "Definitiva", docxFileId: null, pdfFileId: null });
    expect(await deliveries()).toBe(files + 2);
    expect(await clientNotices()).toBe(notices);
    expect((await data(await call("writer", `studio/client/${projectId}`))).documents[0].versions.map((v: { label: string }) => v.label)).not.toContain("Definitiva");
  });
  it("delivers the final version once the balance is confirmed", async () => {
    await setQuote("won");
    expect((await data(await call("coord", `studio/documents/${documentId}`))).finalDeliveryAllowed).toBe(true);
    await bump("Il treno ripartì all'alba, senza fretta, verso il mare.");
    const notices = await clientNotices();
    const final = await data(await call("coord", `studio/documents/${documentId}/versions`, "POST", { final: true, deliver: true, label: "Definitiva consegnata" }), 201);
    expect(final.version).toMatchObject({ kind: "final" }); expect(final.version.docxFileId).toBeTruthy(); expect(final.version.pdfFileId).toBeTruthy();
    expect((await call("writer", `files/${final.version.docxFileId}/download`)).status).toBe(200);
    expect((await data(await call("writer", `studio/client/${projectId}`))).documents[0].versions[0].label).toBe("Definitiva consegnata");
    expect(await clientNotices()).toBe(notices + 1);
  });
  it("follows the approved purchase rule: without balanceBeforeDelivery the final version is not held back", async () => {
    await setQuote("deposit_paid");
    await data(await call("owner", "settings", "PUT", { key: "purchase-rule", value: { version: "consegna-senza-saldo", autoOfferSingleServices: [], autoOfferFullPath: false, validityDays: 30, maxInstallments: 1, startAfter: {}, balanceBeforeDelivery: false } }));
    try {
      expect((await data(await call("coord", `studio/documents/${documentId}`))).finalDeliveryAllowed).toBe(true);
      await bump("Il treno ripartì all'alba, senza fretta, verso il mare d'inverno.");
      const final = await data(await call("coord", `studio/documents/${documentId}/versions`, "POST", { final: true, deliver: true, label: "Definitiva senza vincolo" }), 201);
      expect(final.version.docxFileId).toBeTruthy();
    } finally {
      await db.delete(platform.platformSettings).where(eq(platform.platformSettings.key, "purchase-rule"));
    }
    expect((await data(await call("coord", `studio/documents/${documentId}`))).finalDeliveryAllowed).toBe(false);
  });
});

describe("lead score follows the facts and its rule is versioned", () => {
  it("rescored the lead when the client accepted, and applies an approved rule only from then on", async () => {
    const [quote] = await db.select().from(schema.quotes).where(eq(schema.quotes.id, quoteId));
    const [lead] = await db.select().from(schema.leads).where(eq(schema.leads.id, quote!.leadId));
    expect(lead!.leadScoreDetail!.reasons.map((r) => r.key)).toEqual(expect.arrayContaining(["base", "quoteAccepted"]));
    expect(lead!.leadScoreDetail!.ruleVersion).toBe("punteggio-proposta-v1");
    const rules = (await data(await call("owner", "crm/settings"))).settings["lead-score-rules"];
    expect((await call("seller", "crm/settings", "PUT", { key: "lead-score-rules", value: { ...rules, version: "punteggio-v2" } })).status).toBe(403);
    expect((await call("owner", "crm/settings", "PUT", { key: "lead-score-rules", value: { ...rules, version: "punteggio-v2", thresholds: { high: 40, medium: 60 } } })).status).toBe(422);
    await data(await call("owner", "crm/settings", "PUT", { key: "lead-score-rules", value: { ...rules, version: "punteggio-v2", weights: { ...rules.weights, base: 30 } } }));
    // Il punteggio già salvato resta com'era finché non arriva un fatto nuovo.
    const [same] = await db.select().from(schema.leads).where(eq(schema.leads.id, quote!.leadId));
    expect(same!.leadScore).toBe(lead!.leadScore);
    const { rescoreForQuote } = await import("@/lib/platform/lead-scoring");
    const updated = await rescoreForQuote(db as never, quoteId, { checkoutStarted: true });
    expect(updated!.leadScoreDetail).toMatchObject({ ruleVersion: "punteggio-v2" });
    expect(updated!.leadScore).toBe(Math.min(100, lead!.leadScore! + 20 + 20));
  });
});

describe("uploaded files: active content is always refused; without antivirus only by explicit choice", () => {
  const withMacro = async () => { const zip = await JSZip.loadAsync(await docxOf(manuscript)); zip.file("word/vbaProject.bin", new Uint8Array([1, 2, 3])); return zip.generateAsync({ type: "uint8array" }); };
  const plain = async (text: string) => docxOf([{ text }]);
  const fileCount = async () => (await db.select().from(platform.projectFiles).where(eq(platform.projectFiles.projectId, projectId))).length;

  it("refuses a DOCX with macros even when the antivirus says clean, and stores nothing", async () => {
    const before = await fileCount();
    const refused = await upload("writer", projectId, "con-macro.docx", await withMacro());
    expect(refused.status).toBe(422);
    const body = await refused.json();
    expect(body.code).toBe("ACTIVE_CONTENT"); expect(JSON.stringify(body)).toContain("macro");
    expect(await fileCount()).toBe(before);
  });
  it("without antivirus accepts only TXT, unless inspected uploads are explicitly allowed", async () => {
    const saved = [process.env.FILE_SCANNER_URL, process.env.FILE_SCANNER_TOKEN];
    delete process.env.FILE_SCANNER_URL; delete process.env.FILE_SCANNER_TOKEN;
    try {
      const closed = await upload("writer", projectId, "senza-antivirus.docx", await plain("Un capitolo nuovo, senza antivirus."));
      expect(closed.status).toBe(503); expect((await closed.json()).code).toBe("SCANNER_REQUIRED");
      process.env.UPLOAD_ALLOW_INSPECTED = "1";
      const accepted = await data(await upload("writer", projectId, "ispezionato.docx", await plain("Un capitolo nuovo, ispezionato.")), 201);
      expect(accepted.file.status).toBe("ready");
      const [logged] = (await db.select().from(platform.auditEvents).where(eq(platform.auditEvents.action, "file.uploaded"))).filter((l) => (l.detail as { fileId?: string } | null)?.fileId === accepted.file.id);
      expect(logged!.detail).toMatchObject({ clearedBy: "inspection", status: "ready" });
      // La scelta esplicita non apre alle macro.
      const macro = await upload("writer", projectId, "macro-senza-antivirus.docx", await withMacro());
      expect(macro.status).toBe(422); expect((await macro.json()).code).toBe("ACTIVE_CONTENT");
    } finally {
      delete process.env.UPLOAD_ALLOW_INSPECTED;
      process.env.FILE_SCANNER_URL = saved[0]; process.env.FILE_SCANNER_TOKEN = saved[1];
    }
  });
  it("records the antivirus as what cleared a file when one is configured", async () => {
    const accepted = await data(await upload("writer", projectId, "con-antivirus.docx", await plain("Un capitolo nuovo, con antivirus.")), 201);
    const [logged] = (await db.select().from(platform.auditEvents).where(eq(platform.auditEvents.action, "file.uploaded"))).filter((l) => (l.detail as { fileId?: string } | null)?.fileId === accepted.file.id);
    expect(logged!.detail).toMatchObject({ clearedBy: "scanner" });
  });
});
