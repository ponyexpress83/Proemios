/**
 * Prova che le statistiche gratuite di Kalamos non trasmettono il testo.
 * Incolla un testo sintetico con una parola-sentinella, carica un file con
 * un nome-sentinella, chiede il report via email e controlla ogni richiesta
 * di rete (indirizzo, intestazioni, corpo) e la memoria del browser.
 * Uso: KALAMOS_URL=http://127.0.0.1:3211 node scripts/verifica-kalamos-rete.mjs
 */
import { createRequire } from "node:module";
import { writeFileSync, mkdtempSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = process.env.KALAMOS_URL ?? "http://127.0.0.1:3211";
const PAGE = process.env.KALAMOS_PATH ?? "/analisi-manoscritto";
const TESTO = "ZAFFIROCANARINO";
const FILE = "manoscritto-QUARZOSENTINELLA";
const frase = (i) => `La ${TESTO} attraversava il porto all'alba numero ${i} mentre la nebbia saliva lenta sulle barche dei pescatori.`;
const testo = Array.from({ length: 12 }, (_, i) => frase(i + 1)).join(" ");

const dir = mkdtempSync(join(tmpdir(), "kalamos-"));
const file = join(dir, FILE + ".txt");
writeFileSync(file, testo.replaceAll(TESTO, TESTO + "FILE"));

const browser = await chromium.launch();
const ctx = await browser.newContext();
const page = await ctx.newPage();
const richieste = [];
page.on("request", (r) => richieste.push({ url: r.url(), headers: JSON.stringify(r.headers()), body: r.postData() ?? "" }));
await page.goto(BASE + PAGE, { waitUntil: "load" });
await page.locator("#stat-testo").fill(testo);
await page.getByRole("button", { name: "Calcola le statistiche" }).click();
await page.getByTestId("statistiche").waitFor();
await page.locator("#stat-file").setInputFiles(file);
await page.getByTestId("statistiche").waitFor();
await page.getByRole("button", { name: "Ricevi il report via email" }).click();
await page.locator("#rp-nome").fill("Prova Sintetica");
await page.locator("#rp-email").fill("kalamos-prova@example.test");
await page.locator("form").filter({ has: page.locator("#rp-email") }).evaluate((f) => f.requestSubmit());
await page.waitForTimeout(2500);
const memoria = await page.evaluate(async () => {
  const dump = (s) => Object.keys(s).map((k) => k + "=" + s.getItem(k)).join("\n");
  const dbs = indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name).join(",") : "";
  return dump(localStorage) + "\n" + dump(sessionStorage) + "\n" + document.cookie + "\n" + dbs;
});
const sentinelle = [TESTO, FILE, "QUARZOSENTINELLA", "nebbia saliva"];
const fughe = richieste.filter((r) => sentinelle.some((s) => (r.url + r.headers + r.body).includes(s)));
const inMemoria = sentinelle.filter((s) => memoria.includes(s));
const report = richieste.find((r) => r.url.endsWith("/api/contatto"));
console.log(JSON.stringify({ richieste: richieste.length, reportInviato: Boolean(report), campiReport: report ? Object.keys(JSON.parse(report.body)) : [], fughe: fughe.map((f) => f.url), inMemoria }, null, 1));
await browser.close();
process.exit(fughe.length || inMemoria.length || !report ? 1 : 0);
