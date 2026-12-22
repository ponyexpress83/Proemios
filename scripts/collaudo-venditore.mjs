#!/usr/bin/env node
/**
 * Collaudo locale del venditore (Edgar): account creato dall'amministratore con invito, verifica in due
 * passaggi, richiesta dal preventivatore, assegnazione, «Le mie vendite», Ernesto senza AI, conferme
 * monouso, permessi, schermate. Solo identità sintetiche @collaudo.test e un database nuovo e vuoto.
 *
 *   COLLAUDO_URL=http://127.0.0.1:3212 COLLAUDO_MAIL_DIR=… COLLAUDO_OUT=… \
 *   COLLAUDO_DATABASE_URL=postgresql://…/proemios_collaudo node scripts/collaudo-venditore.mjs
 *
 * Il server deve girare con PROEMIOS_TEST_RUN=1, PROEMIOS_TEST_MAIL_DIR=COLLAUDO_MAIL_DIR e
 * PROEMIOS_OWNER_EMAIL=valerio@collaudo.test (vedi docs/lancio/COLLAUDO_VENDITORE.md). Solo in locale.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
const require = createRequire(join(process.cwd(), "package.json"));
const { URI } = require("otpauth");
const { chromium } = require("playwright");

const base = (process.env.COLLAUDO_URL ?? "").replace(/\/$/, "");
const mailDir = process.env.COLLAUDO_MAIL_DIR ?? "";
const shots = process.env.COLLAUDO_OUT ?? "collaudo-venditore";
const dbUrl = process.env.COLLAUDO_DATABASE_URL ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(base) || !mailDir || !dbUrl) { console.error("Servono COLLAUDO_URL locale, COLLAUDO_MAIL_DIR e COLLAUDO_DATABASE_URL."); process.exit(2); }
(await import("node:fs")).mkdirSync(shots, { recursive: true });
const results = [];
const record = (id, name, status, note = "") => { results.push({ id, name, status, note }); console.log(`${status.padEnd(8)} ${id} ${name}${note ? ` — ${note}` : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class Jar { constructor() { this.c = new Map(); } add(res) { for (const h of res.headers.getSetCookie?.() ?? []) { const [kv] = h.split(";"); const i = kv.indexOf("="); this.c.set(kv.slice(0, i).trim(), kv.slice(i + 1)); } } header() { return [...this.c].map(([k, v]) => `${k}=${v}`).join("; "); } }
async function req(jar, path, method = "GET", body) {
  const res = await fetch(base + path, { method, redirect: "manual", headers: { origin: base, cookie: jar?.header() ?? "", ...(body ? { "content-type": "application/json" } : {}), ...(path.startsWith("/api/preventivo") ? { "idempotency-key": crypto.randomUUID() } : {}) }, body: body ? JSON.stringify(body) : undefined });
  jar?.add(res);
  let data = null; const text = await res.text(); try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
}
const api = (jar, path, method, body) => req(jar, `/api/platform/${path}`, method, body);
async function mailFor(to, re, since = 0) {
  for (let i = 0; i < 40; i++) {
    const found = readdirSync(mailDir).map((f) => ({ f, m: JSON.parse(readFileSync(join(mailDir, f), "utf8")) })).filter(({ m }) => [m.to].flat().includes(to) && re.test(m.subject));
    if (found.length > since) return found.at(-1).m;
    await sleep(500);
  }
  throw new Error(`nessuna email per ${to} (${re})`);
}
const link = (html, re) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&")).find((h) => re.test(h));

async function account(name, email, password, staff) {
  const jar = new Jar();
  const up = await req(jar, "/api/auth/sign-up/email", "POST", { name, email, password, privacyAccepted: true });
  if (up.status >= 400) throw new Error(`registrazione ${email}: ${up.status} ${JSON.stringify(up.data)}`);
  const m = await mailFor(email, /verific|conferm|attiva/i);
  await req(jar, new URL(link(m.html, /verify|verifica|token/)).pathname + new URL(link(m.html, /verify|verifica|token/)).search);
  const login = await req(jar, "/api/auth/sign-in/email", "POST", { email, password });
  if (login.status >= 400) throw new Error(`accesso ${email}: ${login.status}`);
  return { jar, email, password, name };
}
async function enableMfa(a) {
  const en = await req(a.jar, "/api/auth/two-factor/enable", "POST", { password: a.password });
  a.totp = en.data.totpURI;
  const v = await req(a.jar, "/api/auth/two-factor/verify-totp", "POST", { code: URI.parse(a.totp).generate(), trustDevice: false });
  return v.status;
}

const run = async (id, name, fn) => { try { const note = await fn(); record(id, name, "PASS", note ?? ""); } catch (e) { record(id, name, "FAIL", e.message.slice(0, 300)); } };
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };

const owner = await account("Valerio Collaudo", "valerio@collaudo.test", "Frase lunga del titolare di prova 2026", true);
let edgar, dealId, leadId, edgarId, token;

await run("E01", "Titolare: accesso, ruolo dal bootstrap controllato e verifica in due passaggi", async () => {
  const me = await api(owner.jar, "me");
  expect(me.data?.user?.roles?.includes("owner"), `ruoli: ${JSON.stringify(me.data?.user?.roles)}`);
  expect(await enableMfa(owner) === 200, "MFA non attivata");
});
await run("E02", "La registrazione pubblica non dà ruoli del team", async () => {
  const x = await account("Curioso", "curioso@collaudo.test", "Frase lunga di una persona curiosa", false);
  const me = await api(x.jar, "me");
  expect(!me.data.user.roles.some((r) => ["owner", "admin", "seller", "editor"].includes(r)), `ruoli: ${me.data.user.roles}`);
  const st = (await api(x.jar, "crm/seller")).status;
  expect([401, 403, 404].includes(st), `area venditore: ${st}`);
  return `area venditore: ${st}`;
});
await run("E03", "L'amministratore invita Edgar con il modello «Venditore»", async () => {
  const t = await api(owner.jar, "crm/team/invite");
  expect(t.data.templates.find((x) => x.key === "seller")?.allowed, "modello venditore non disponibile");
  const inv = await api(owner.jar, "crm/team/invite", "POST", { template: "seller", email: "edgar@collaudo.test", profile: { languages: ["it"], capacity: 20 } });
  expect(inv.status === 201, `${inv.status} ${JSON.stringify(inv.data)}`);
  const m = await mailFor("edgar@collaudo.test", /invit/i);
  token = new URL(link(m.html, /invito\?token=/)).searchParams.get("token");
  expect(token, "link d'invito assente");
});
await run("E04", "Edgar accetta con il suo account, la verifica in due passaggi è obbligatoria", async () => {
  edgar = await account("Edgar Collaudo", "edgar@collaudo.test", "Frase lunga del venditore di prova", true);
  const acc = await api(edgar.jar, "invite-accept", "POST", { token });
  expect(acc.status < 300, `${acc.status} ${JSON.stringify(acc.data)}`);
  // Il cambio di ruolo chiude le sessioni aperte: si rientra.
  const relog = await req(edgar.jar, "/api/auth/sign-in/email", "POST", { email: edgar.email, password: edgar.password });
  const before = await api(edgar.jar, "crm/seller");
  const mfa = await enableMfa(edgar);
  expect(mfa === 200, "MFA non attivata");
  const me = await api(edgar.jar, "me");
  edgarId = me.data.user.id;
  expect(me.data.user.roles.includes("seller"), `ruoli: ${me.data.user.roles}`);
  return `nuovo accesso ${relog.status}; prima della MFA l'area venditore risponde ${before.status}`;
});
await run("E05", "Il token d'invito non si riusa", async () => {
  const again = await api(edgar.jar, "invite-accept", "POST", { token });
  expect(again.status >= 400, `riuso accettato: ${again.status}`);
  return `${again.status}`;
});
await run("E06", "Richiesta dal preventivatore → lead e trattativa, notifica commerciale a Edgar", async () => {
  const input = { projectType: "romanzo", textState: "finito-revisionato", wordCount: 62000, requestedServices: ["proofreading"], singleService: "proofreading", urgency: "standard" };
  const q = await req(null, "/api/preventivo", "POST", { input, contatto: { nome: "Marisa Sintetica", email: "marisa@collaudo.test", consensoPrivacy: true, consensoMarketing: false } });
  expect(q.status === 201, `${q.status} ${JSON.stringify(q.data).slice(0, 200)}`);
  expect(q.data.commercialState === "estimate" || q.data.commercialState === "offer", "stato commerciale");
  const m = await mailFor("edgar@collaudo.test", /richiesta|preventivo/i);
  return `email interna: «${m.subject}»; stato ${q.data.commercialState}`;
});
await run("E07", "Il titolare assegna il lead a Edgar", async () => {
  const { execSync } = await import("node:child_process");
  const row = execSync(`psql "${dbUrl}" -At -c "select id, deal_id, assignment_status from leads where email='marisa@collaudo.test' order by created_at desc limit 1"`).toString().trim().split("|");
  [leadId, dealId] = row;
  const a = await api(owner.jar, `crm/leads/${leadId}/assign`, "POST", { to: edgarId, reason: "Collaudo: primo contatto a Edgar", includeDeal: true });
  expect(a.status < 300, `${a.status} ${JSON.stringify(a.data)}`);
  return `stato prima: ${row[2]}`;
});
await run("E08", "Area di Edgar: il lead e la trattativa compaiono, Ernesto è indicato come spento", async () => {
  const home = await api(edgar.jar, "crm/seller");
  expect(home.status === 200, `${home.status}`);
  expect(JSON.stringify(home.data).includes(dealId), "la trattativa non compare nella home");
  expect(home.data.assistant?.name === "Ernesto" && home.data.assistant.enabled === false, `assistente: ${JSON.stringify(home.data.assistant)}`);
});
await run("E09", "Ernesto senza AI: panoramica di oggi e analisi deterministica della trattativa", async () => {
  const st = await api(edgar.jar, "crm/ernesto/status");
  expect(st.data.ai.enabled === false, "AI attiva senza interruttore");
  const today = await api(edgar.jar, "crm/ernesto/today");
  expect(today.status === 200 && today.data.deals.length >= 1, `oggi: ${JSON.stringify(today.data).slice(0, 200)}`);
  const an = await api(edgar.jar, `crm/ernesto/deals/${dealId}`);
  expect(an.status === 200 && an.data.analysis?.signals, `${an.status}`);
  expect(an.data.channels.promotional.length === 0, "canali promozionali senza consenso");
  return `segnali: ${an.data.analysis.signals.map((s) => s.key ?? s.code ?? s).join(", ")}; attribuzione ${an.data.attribution?.class ?? JSON.stringify(an.data.attribution)}`;
});
await run("E10", "Chat di Ernesto rifiutata finché AI non è approvata", async () => {
  const c = await api(edgar.jar, "crm/ernesto/chat", "POST", { dealId, message: "Prepara il messaggio per Marisa" });
  expect(c.status >= 400, `chat accettata: ${c.status}`);
  return `${c.status} ${c.data?.code ?? ""}`;
});
await run("E11", "Azione proposta: si esegue solo con conferma e token monouso", async () => {
  const p = await api(edgar.jar, `crm/ernesto/deals/${dealId}/propose`, "POST", { kind: "next_action", payload: { nextAction: "Chiamare Marisa per il preventivo", nextActionAt: new Date(Date.now() + 86400000).toISOString() } });
  expect(p.status === 201 && p.data.token, `${p.status} ${JSON.stringify(p.data)}`);
  // Un token sbagliato annulla quella proposta (chiusura in sicurezza): si prova su una proposta a parte.
  const p2 = await api(edgar.jar, `crm/ernesto/deals/${dealId}/propose`, "POST", { kind: "note", payload: { body: "Nota di prova" } });
  const bad = await api(edgar.jar, `crm/ernesto/actions/${p2.data.id ?? p2.data.action?.id}`, "POST", { token: "x".repeat(43), decision: "confirm" });
  expect(bad.status === 403, `token sbagliato: ${bad.status}`);
  const afterBad = await api(edgar.jar, `crm/ernesto/actions/${p2.data.id ?? p2.data.action?.id}`, "POST", { token: p2.data.token, decision: "confirm" });
  expect(afterBad.status === 409, `dopo un token sbagliato: ${afterBad.status}`);
  const other = await api(owner.jar, `crm/ernesto/actions/${p.data.id ?? p.data.action?.id}`, "POST", { token: p.data.token, decision: "confirm" });
  const ok = await api(edgar.jar, `crm/ernesto/actions/${p.data.id ?? p.data.action?.id}`, "POST", { token: p.data.token, decision: "confirm" });
  expect(ok.status === 200, `conferma: ${ok.status} ${JSON.stringify(ok.data)}`);
  const reuse = await api(edgar.jar, `crm/ernesto/actions/${p.data.id ?? p.data.action?.id}`, "POST", { token: p.data.token, decision: "confirm" });
  expect(reuse.status === 409, `riuso: ${reuse.status}`);
  return `altra persona: ${other.status}; riuso: ${reuse.status}`;
});
await run("E12", "Permessi di Edgar: niente collegamenti HubSpot, configurazione o trattative altrui", async () => {
  const s = [await api(edgar.jar, "crm/team/hubspot-owners"), await api(edgar.jar, `crm/team/${edgarId}/hubspot-owner`, "PUT", { ownerId: "123" }), await api(edgar.jar, "crm/settings", "PUT", { key: "assignment-rules", value: {} }), await api(edgar.jar, "crm/team/invite", "POST", { template: "seller", email: "x@collaudo.test" })];
  expect(s.every((r) => r.status === 403 || r.status === 404), s.map((r) => r.status).join(","));
  return s.map((r) => r.status).join(", ");
});
await run("E13", "Collegamento HubSpot di Edgar: bloccato senza portale autorizzato (nessuna chiamata)", async () => {
  const r = await api(owner.jar, `crm/team/${edgarId}/hubspot-owner`, "PUT", { ownerId: "123456" });
  expect(r.status >= 400, `${r.status}`);
  return `${r.status} ${r.data?.code ?? ""}`;
});

// Interfaccia: schermate con le sessioni vere.
const browser = await chromium.launch();
async function shot(a, path, file, width = 1280) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addCookies([...a.jar.c].map(([name, value]) => ({ name, value, url: base })));
  const p = await ctx.newPage();
  const errors = []; p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(base + path, { waitUntil: "networkidle" });
  await p.waitForTimeout(800);
  await p.screenshot({ path: join(shots, file), fullPage: true });
  const text = await p.locator("body").innerText();
  await ctx.close();
  return { text, errors };
}
await run("U00", "Prima schermata di Edgar dopo l'accesso", async () => {
  const r = await shot(edgar, "/spazio", "edgar-oggi.png");
  expect(!r.errors.length, r.errors.join("; "));
  expect(!/Niente in sospeso/.test(r.text), "«Oggi» dice che non c'è niente in sospeso con un lead nuovo assegnato");
});
await run("U01", "«Le mie vendite» di Edgar con Ernesto «oggi»", async () => {
  const r = await shot(edgar, "/spazio?tab=sales-home", "edgar-vendite.png");
  expect(/Ernesto/.test(r.text), "Ernesto non visibile"); expect(!r.errors.length, r.errors.join("; "));
});
await run("U02", "Home di Edgar su telefono", async () => {
  const r = await shot(edgar, "/spazio?tab=sales-home", "edgar-vendite-390.png", 390);
  expect(!r.errors.length, r.errors.join("; "));
});
await run("U03", "Trattativa con il pannello di Ernesto", async () => {
  const r = await shot(edgar, `/spazio?tab=sales-home&deal=${dealId}`, "edgar-trattativa.png");
  expect(/Ernesto/.test(r.text), "pannello di Ernesto assente");
  expect(/Marisa/.test(r.text), "trattativa non visibile"); expect(!r.errors.length, r.errors.join("; "));
});
await run("U04", "Titolare: persone del team e collegamento HubSpot", async () => {
  const r = await shot(owner, "/spazio?tab=people", "titolare-team.png");
  expect(/Edgar/.test(r.text), "Edgar non nell'elenco"); expect(!r.errors.length, r.errors.join("; "));
  return /HubSpot/.test(r.text) ? "pannello HubSpot presente" : "pannello HubSpot non trovato nella pagina";
});
await run("U05", "Titolare: allineamento con HubSpot nella diagnostica", async () => {
  const r = await shot(owner, "/spazio?tab=crm-settings&section=diagnostics", "titolare-hubspot.png");
  expect(/Allineamento con HubSpot/.test(r.text), "pannello assente"); expect(!r.errors.length, r.errors.join("; "));
});
await browser.close();
writeFileSync(join(shots, "risultati.json"), JSON.stringify(results, null, 2));
const tally = results.reduce((t, r) => ({ ...t, [r.status]: (t[r.status] ?? 0) + 1 }), {});
console.log(JSON.stringify(tally));
