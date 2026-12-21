#!/usr/bin/env node
/**
 * Collaudo dei percorsi del sito con un browser vero (Playwright), su un server LOCALE o di PROVA.
 *
 *   COLLAUDO_URL=http://127.0.0.1:3211 node scripts/collaudo-sito.mjs
 *
 * Variabili facoltative:
 *   COLLAUDO_MAIL_DIR   cartella della posta di prova (PROEMIOS_TEST_MAIL_DIR del server): abilita
 *                       registrazione, verifica dell'email, accesso, uscita e recupero della password
 *   COLLAUDO_OUT        cartella per risultati (risultati.json) e schermate (predefinita: ./collaudo-sito)
 *
 * Ogni controllo passa solo se l'operazione si completa (pagina, risposta, email o stato attesi).
 * Usa identità sintetiche @example.test. Si ferma sul sito pubblico. Non paga, non fattura, non scrive a nessuno:
 * pagamento, ordine e notifiche al team sono coperti dai test di integrazione (`tests/platform.integration.test.ts`).
 */
import { createRequire } from "node:module";
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateRawSync } from "node:zlib";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const base = (process.env.COLLAUDO_URL ?? "").replace(/\/$/, "");
if (!/^https?:\/\//.test(base)) { console.error("Imposta COLLAUDO_URL (server locale o anteprima)."); process.exit(2); }
if (/(^|\.)proemios\.io$/.test(new URL(base).hostname)) { console.error("Questo collaudo non gira sul sito pubblico."); process.exit(2); }
const mailDir = process.env.COLLAUDO_MAIL_DIR;
const out = process.env.COLLAUDO_OUT ?? "collaudo-sito";
mkdirSync(out, { recursive: true });

const results = [];
const record = (id, name, status, detail = "") => { results.push({ id, name, status, detail }); console.log(`${status.padEnd(11)} ${id} ${name}${detail ? " — " + detail : ""}`); };
async function flow(id, name, fn) {
  try { const r = await fn(); if (r === "BLOCKED" || r?.status === "BLOCKED") record(id, name, "BLOCKED", r.detail ?? ""); else record(id, name, "PASS", typeof r === "string" ? r : ""); }
  catch (e) { record(id, name, "FAIL", String(e?.message ?? e).split("\n")[0].slice(0, 220)); }
}
const ok = (cond, msg) => { if (!cond) throw new Error(msg); };
const started = Date.now();
const unique = `${Date.now().toString(36)}`;

/** Ultima email di prova per un destinatario, scritta dopo l'avvio del collaudo. */
async function mailFor(to, pattern, timeout = 20000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const files = readdirSync(mailDir).map((f) => join(mailDir, f)).filter((f) => f.endsWith(".json") && statSync(f).mtimeMs >= started - 1000);
    for (const f of files.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)) {
      const m = JSON.parse(readFileSync(f, "utf8"));
      if ([m.to].flat().includes(to) && pattern.test(m.subject + " " + m.html)) return m;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`nessuna email per ${to}`);
}
const linkIn = (html, re) => { const hit = [...html.matchAll(/href="([^"]+)"/g)].map((x) => x[1].replaceAll("&amp;", "&")).find((u) => re.test(u)); ok(hit, "link non trovato nell'email"); return hit; };

/** DOCX minimo (un paragrafo per frase), costruito senza dipendenze. */
function docx(text) {
  const files = {
    "[Content_Types].xml": '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    "_rels/.rels": '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    "word/document.xml": `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${text.split(". ").map((p) => `<w:p><w:r><w:t xml:space="preserve">${p}.</w:t></w:r></w:p>`).join("")}</w:body></w:document>`,
  };
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const local = [], central = []; let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const raw = Buffer.from(content), data = deflateRawSync(raw), n = Buffer.from(name);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(8, 8); h.writeUInt32LE(crc(raw), 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(8, 10); c.writeUInt32LE(crc(raw), 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(offset, 42);
    local.push(h, n, data); central.push(c, n); offset += h.length + n.length + data.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length / 2, 8); end.writeUInt16LE(central.length / 2, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, cd, end]);
}

const SERVICES = ["editing", "correzione-bozze", "ghostwriting", "copertina", "impaginazione", "pubblicazione", "promozione"];
const PATHS = ["libro-gia-scritto", "idea-da-sviluppare", "memoir", "libro-professionale", "storia-impresa", "scritto-con-ai", "libro-pubblicato"];
// La promozione di un libro già uscito va a una richiesta dedicata, non al preventivatore.
const PATH_CTA = { "libro-pubblicato": "/contatti?motivo=promozione" };
const euro = (s) => Number(s.replace(/[^\d,]/g, "").replace(",", "."));

const browser = await chromium.launch();
const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await desktop.newPage();
const jsErrors = [];
page.on("pageerror", (e) => jsErrors.push(String(e)));
const go = async (p, pg = page) => { const r = await pg.goto(base + p, { waitUntil: "load" }); await pg.waitForTimeout(400); return r; };

// ── Navigazione e identità ──
await flow("F01", "Homepage D su / (apertura, due pulsanti, nessun prezzo)", async () => {
  const r = await go("/"); ok(r.ok(), `stato ${r.status()}`);
  ok(await page.locator(".ar-hero").count() === 1, "manca l'apertura .ar-hero");
  ok(/Dai forma alla tua storia/.test(await page.locator("h1").first().innerText()), "titolo diverso");
  ok(await page.locator('[data-testid="hero-actions"] a').count() >= 2, "meno di due pulsanti");
  ok(!/€/.test(await page.content()), "c'è un prezzo nell'HTML");
});
const links = new Set();
await flow("F02", "Nessun link a /varianti nelle pagine pubbliche", async () => {
  for (const p of ["/", "/servizi", "/servizi/editing", "/percorsi/memoir", "/preventivo", "/contatti"]) {
    await go(p);
    for (const h of await page.locator("a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href")))) {
      ok(!h.includes("/varianti"), `${p} → ${h}`);
      if (h.startsWith("/") && !h.startsWith("/api")) links.add(h.split("#")[0]);
    }
  }
  return `${links.size} link interni raccolti`;
});
await flow("F03", "Tutti i link di navbar e footer rispondono 200", async () => {
  await go("/");
  const navFooter = await page.locator("header a[href^='/'], footer a[href^='/']").evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href").split("#")[0]))]);
  const bad = [];
  for (const h of navFooter) { const r = await page.request.get(base + h, { maxRedirects: 0 }); if (r.status() !== 200) bad.push(`${h} ${r.status()}`); }
  ok(bad.length === 0, bad.join(", "));
  return `${navFooter.length} link`;
});
await flow("F04", "Tutti i link interni raccolti rispondono senza errori", async () => {
  const bad = [];
  for (const h of links) { const r = await page.request.get(base + h); if (r.status() >= 400) bad.push(`${h} ${r.status()}`); }
  ok(bad.length === 0, bad.join(", "));
  return `${links.size} link`;
});
await flow("F05", "Il logo da una pagina interna torna alla homepage D", async () => {
  await go("/servizi/editing");
  await page.locator("header a[href='/']").first().click();
  await page.waitForURL(base + "/");
  await page.locator(".ar-hero").waitFor();
});
await flow("F06", "Indietro del browser e stato attivo della navbar", async () => {
  await go("/");
  await page.locator(".desktop-nav a[href='/servizi']").click();
  await page.waitForURL(/\/servizi$/);
  ok(await page.locator(".desktop-nav a[href='/servizi']").getAttribute("aria-current") === "page", "voce non attiva");
  await page.goBack(); await page.waitForURL(base + "/");
  await page.locator(".ar-hero").waitFor();
});
await flow("F07", "Le CTA finali dei 7 servizi portano il servizio", async () => {
  for (const s of SERVICES) {
    await go("/servizi/" + s);
    const href = await page.locator(".quote-section a.button").first().getAttribute("href");
    const atteso = s === "promozione" ? "/contatti?motivo=promozione" : `/preventivo?servizio=${s}`;
    ok(href === atteso, `${s}: ${href}`);
  }
});
await flow("F08", "Le CTA dei 7 percorsi portano il percorso", async () => {
  for (const p of PATHS) {
    const r = await go("/percorsi/" + p); if (!r.ok()) throw new Error(`${p} ${r.status()}`);
    const href = await page.locator(".quote-section a.button").first().getAttribute("href");
    ok(href === (PATH_CTA[p] ?? `/preventivo?percorso=${p}`), `${p}: ${href}`);
  }
});
await flow("F09", "FAQ: la risposta si apre e si chiude", async () => {
  await go("/come-funziona"); // le domande frequenti della homepage sono qui da dicembre 2026
  const d = page.locator("details").first();
  await d.locator("summary").click();
  ok(await d.evaluate((e) => e.open), "non si apre");
  await d.locator("summary").click();
  ok(!(await d.evaluate((e) => e.open)), "non si chiude");
});
await flow("F10", "Comparatore della correzione: schede con le frecce", async () => {
  await go("/");
  const tabs = page.locator(".hp-rb__tabs [role=tab]");
  const n = await tabs.count(); ok(n >= 2, "schede assenti");
  const sel = await tabs.evaluateAll((ts) => ts.findIndex((t) => t.getAttribute("aria-selected") === "true"));
  await tabs.nth(sel).focus(); await page.keyboard.press("ArrowRight");
  ok(await tabs.nth((sel + 1) % n).getAttribute("aria-selected") === "true", "la freccia non cambia scheda");
  ok(await tabs.nth((sel + 1) % n).evaluate((t) => t === document.activeElement), "il fuoco non segue la scheda");
});
await flow("F11", "Cursore prima/dopo dell'editing con la tastiera", async () => {
  await go("/servizi/editing");
  const thumb = page.locator("[role=slider]").first();
  await thumb.scrollIntoViewIfNeeded();
  const before = await thumb.getAttribute("aria-valuenow");
  await thumb.focus(); await page.keyboard.press("ArrowLeft"); await page.keyboard.press("ArrowLeft");
  ok(before !== (await thumb.getAttribute("aria-valuenow")), "il valore non cambia");
});
await flow("F12", "Area autore dimostrativa: schede con le frecce, dati di prova dichiarati", async () => {
  await go("/come-funziona"); // spostata dalla homepage a dicembre 2026
  const tabs = page.locator(".ar-demo__schede [role=tab]");
  ok(await tabs.count() >= 2, "schede assenti");
  await tabs.first().focus(); await page.keyboard.press("ArrowRight");
  ok(await tabs.nth(1).getAttribute("aria-selected") === "true", "la freccia non cambia scheda");
  ok(/prova|dimostrativ|esempio/i.test(await page.locator(".ar-demo").first().innerText()), "dati di prova non dichiarati");
});

// ── Telefono ──
const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
const mp = await phone.newPage();
await flow("F13", "Menu del telefono: apre, Esc chiude e il fuoco torna al pulsante", async () => {
  await go("/", mp);
  const btn = mp.locator("button[aria-controls='mobile-nav']");
  await btn.click(); await mp.locator("#mobile-nav").waitFor();
  ok(await mp.locator("#mobile-nav a[href='/servizi']").isVisible(), "voci non visibili");
  ok(!(await mp.locator(".mobile-cta").isVisible().catch(() => false)), "la barra fissa copre il menu");
  await mp.keyboard.press("Escape");
  ok(await mp.locator("#mobile-nav").count() === 0 || !(await mp.locator("#mobile-nav").isVisible()), "il menu resta aperto");
  ok(await btn.evaluate((b) => b === document.activeElement), "fuoco perso");
});
await flow("F14", "Barra fissa del telefono: nascosta sull'apertura, visibile più in basso", async () => {
  await go("/", mp);
  ok(!(await mp.locator(".mobile-cta").isVisible().catch(() => false)), "visibile sopra i pulsanti dell'apertura");
  await mp.evaluate(() => window.scrollTo(0, 2600)); await mp.waitForTimeout(600);
  ok(await mp.locator(".mobile-cta").isVisible(), "non compare scorrendo");
  const w = await mp.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  ok(w[0] <= w[1] + 1, `scorrimento orizzontale ${w[0]}/${w[1]}`);
  await mp.screenshot({ path: join(out, "telefono-home.png") });
});

// ── Preventivatore ──
const avanti = (pg) => pg.getByRole("button", { name: /Avanti|Salva la modifica/ }).click();
async function toProposal(pg) {
  for (let i = 0; i < 8; i++) {
    if (await pg.getByRole("heading", { name: "La tua proposta" }).isVisible().catch(() => false)) return;
    await avanti(pg); await pg.waitForTimeout(250);
  }
  throw new Error("la proposta non arriva");
}
let riepilogo = "";
await flow("F15", "Caso di riferimento: 80.000 parole, solo editing, prioritaria = 1.877 € + IVA = 2.289,94 €", async () => {
  await go("/preventivo?tipo=romanzo&stato=finito-da-revisionare&parole=80000&servizio=editing&singolo=1&tempi=prioritaria");
  await toProposal(page);
  riepilogo = await page.getByTestId("riepilogo-costi").first().innerText();
  ok(/1\.877,00/.test(riepilogo), "imponibile diverso da 1.877,00: " + riepilogo.replace(/\s+/g, " ").slice(0, 200));
  ok(/2\.289,94/.test(riepilogo), "totale IVA inclusa diverso da 2.289,94");
  ok(/Totale del servizio/.test(await page.locator("main").innerText()), "etichetta del servizio singolo assente");
  await page.screenshot({ path: join(out, "preventivo-riferimento.png"), fullPage: true });
});
await flow("F16", "Importi chiari: imponibile, IVA, totale, acconto e saldo che tornano", async () => {
  const box = page.getByTestId("importi").first();
  const t = await box.innerText();
  for (const k of ["Imponibile", "IVA", "Totale", "Acconto alla conferma", "Saldo alla consegna"]) ok(t.includes(k), "manca " + k);
  const val = async (k) => euro(await box.locator("div", { hasText: k }).last().locator("dd").innerText());
  const [tot, acc, saldo] = [await val("Totale"), await val("Acconto alla conferma"), await val("Saldo alla consegna")];
  ok(Math.abs(acc + saldo - tot) < 0.011, `${acc} + ${saldo} ≠ ${tot}`);
  return `totale ${tot}, acconto ${acc}, saldo ${saldo}`;
});
await flow("F17", "Modifica di una risposta già data dalla proposta", async () => {
  await page.getByRole("button", { name: /Prioritaria.*modifica/ }).click();
  await page.getByRole("button", { name: /^Standard/ }).click();
  await page.getByRole("button", { name: /Salva la modifica/ }).click();
  await page.getByRole("heading", { name: "La tua proposta" }).waitFor();
  const t = await page.getByTestId("riepilogo-costi").first().innerText();
  ok(!/2\.289,94/.test(t), "il totale non cambia togliendo la priorità");
});
await flow("F18", "Scarica la stima (file di testo, senza dati personali)", async () => {
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Scarica la stima/ }).click()]);
  const p = join(out, dl.suggestedFilename()); await dl.saveAs(p);
  const t = readFileSync(p, "utf8");
  ok(/Totale|IVA/.test(t) && !/@/.test(t), "contenuto inatteso");
});
await flow("F19", "Preventivo da percorso: pacchetti con acconto e saldo", async () => {
  await go("/preventivo?percorso=memoir");
  await page.getByRole("button", { name: /^Memoir/ }).click().catch(() => {});
  for (let i = 0; i < 8 && !(await page.getByRole("heading", { name: "La tua proposta" }).isVisible().catch(() => false)); i++) {
    if (await page.getByRole("heading", { name: "A che punto è il testo?" }).isVisible().catch(() => false)) await page.getByRole("button", { name: /Finito, da revisionare/ }).click();
    await avanti(page); await page.waitForTimeout(250);
  }
  const t = await page.locator("main").innerText();
  ok(/Acconto alla conferma/.test(t) && /Saldo alla consegna/.test(t), "pacchetti senza acconto/saldo");
});
await flow("F20", "Preventivo personalizzato con più servizi", async () => {
  await go("/preventivo?tipo=saggio&stato=finito-da-revisionare&parole=60000");
  for (let i = 0; i < 4 && !(await page.getByRole("button", { name: "Percorso completo" }).isVisible().catch(() => false)); i++) { await avanti(page); await page.waitForTimeout(250); }
  await page.getByRole("button", { name: "Percorso completo" }).click();
  for (const n of [/^Editing/, /^Correzione bozze/, /^Copertina/]) { const b = page.getByRole("button", { name: n }).first(); if ((await b.getAttribute("aria-pressed")) !== "true") await b.click(); }
  await toProposal(page);
  const t = await page.locator("main").innerText();
  ok(/Editing/.test(t) && /Correzione bozze/.test(t) && /Copertina/.test(t), "servizi scelti non riportati");
});
await flow("F21", "Salvataggio del preventivo (contatto di prova)", async () => {
  await go("/preventivo?tipo=romanzo&stato=finito-da-revisionare&parole=80000&servizio=editing&singolo=1&tempi=prioritaria");
  await toProposal(page);
  await page.locator("#pv-nome").fill("Collaudo Preventivo");
  await page.locator("#pv-email").fill(`preventivo-${unique}@example.test`);
  ok(await page.locator("#pv-mkt-email").isChecked() === false, "consenso promozionale preselezionato");
  await page.getByRole("button", { name: /Salva la proposta e continua/ }).click();
  await page.getByText(/Abbiamo registrato la richiesta/).waitFor({ timeout: 20000 });
  const t = await page.locator("main").innerText();
  ok(/2\.289,94/.test(t), "il totale salvato non coincide con la stima");
});

// ── Kalamos ──
const frase = "Il vecchio faro guardava il mare grigio mentre la tempesta saliva lentamente dalla costa lontana. ";
await flow("F22", "Kalamos: soglia minima visibile prima del clic", async () => {
  await go("/analisi-manoscritto");
  ok(/almeno 30 parole/i.test(await page.locator("main").innerText()), "la soglia non è indicata");
  await page.locator("#stat-testo").fill("Solo poche parole qui.");
  ok(/ne servono almeno 30/i.test(await page.locator("main").innerText()), "il contatore non avvisa sotto la soglia");
});
await flow("F23", "Kalamos: testo incollato, calcolo nel browser senza invii", async () => {
  const posts = []; const on = (r) => { if (r.method() !== "GET") posts.push(r.url()); }; page.on("request", on);
  await page.locator("#stat-testo").fill(frase.repeat(20));
  await page.getByRole("button", { name: "Calcola le statistiche" }).click();
  const t = await page.getByTestId("statistiche").innerText();
  page.off("request", on);
  ok(/300 parole/.test(t) && /Gulpease/i.test(t), "statistiche assenti");
  ok(/Non sono una valutazione editoriale/.test(t), "avvertenza assente");
  ok(posts.filter((u) => !u.includes("/api/eventi")).length === 0, "invio di dati: " + posts.join(", "));
  const href = await page.getByTestId("statistiche").locator("a[href*='preventivo']").first().getAttribute("href").catch(() => null);
  ok(!href || !/parole=/.test(href), "la lunghezza dell'estratto finisce nel preventivo");
});
await flow("F24", "Kalamos: file TXT", async () => {
  await go("/analisi-manoscritto");
  await page.locator("#stat-file").setInputFiles({ name: "estratto.txt", mimeType: "text/plain", buffer: Buffer.from(frase.repeat(10)) });
  await page.waitForTimeout(400);
  if (!(await page.getByTestId("statistiche").isVisible().catch(() => false))) await page.getByRole("button", { name: "Calcola le statistiche" }).click();
  ok(/150 parole/.test(await page.getByTestId("statistiche").innerText()), "il file non è stato letto");
});
await flow("F25", "Kalamos: file DOCX", async () => {
  await go("/analisi-manoscritto");
  await page.locator("#stat-file").setInputFiles({ name: "estratto.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: docx(frase.repeat(12).trim()) });
  await page.waitForTimeout(800);
  if (!(await page.getByTestId("statistiche").isVisible().catch(() => false))) await page.getByRole("button", { name: "Calcola le statistiche" }).click();
  ok(/180 parole/.test(await page.getByTestId("statistiche").innerText()), "il DOCX non è stato letto");
});

// ── Moduli ──
/** Conferma dell'invio; il limite anti-spam (stesso indirizzo, molte prove di fila) è un blocco dichiarato, non un errore. */
async function inviato() {
  await page.getByText(/Messaggio ricevuto|Invio simulato/).or(page.locator("[role=alert]")).first().waitFor({ timeout: 20000 });
  const alert = await page.locator("[role=alert]").first().innerText().catch(() => "");
  if (/Troppe richieste/.test(alert)) return { status: "BLOCKED", detail: "limite anti-spam raggiunto dalle prove precedenti; il messaggio all'utente compare" };
  ok(!alert, "errore: " + alert);
  return (await page.getByText("Invio simulato").count()) ? { status: "BLOCKED", detail: "modulo in modalità dimostrativa" } : "";
}
await flow("F26", "Modulo contatti: invio e conferma", async () => {
  await go("/contatti");
  await page.locator("#ct-nome").fill("Collaudo Contatto");
  await page.locator("#ct-email").fill(`contatto-${unique}@example.test`);
  await page.locator("#ct-msg").fill("Messaggio di collaudo automatico, nessuna risposta necessaria.");
  await page.getByRole("button", { name: /Invia|Richiedi/ }).last().click();
  return await inviato();
});
await flow("F27", "Richiesta di promozione (anche per libri già pubblicati)", async () => {
  await go("/contatti?motivo=promozione");
  await page.getByText("Il tuo libro è…").waitFor();
  await page.getByLabel(/pubblicato/i).first().check({ force: true });
  await page.locator("#ct-nome").fill("Collaudo Promozione");
  await page.locator("#ct-email").fill(`promozione-${unique}@example.test`);
  await page.locator("#ct-msg").fill("Libro uscito a marzo, vorrei una proposta di promozione. Collaudo automatico.");
  await page.getByRole("button", { name: /Richiedi una proposta di promozione/ }).click();
  return await inviato();
});

// ── Accesso ──
const author = { email: `autore-${unique}@example.test`, password: `Frase di prova ${unique} lunga` };
const anon = await browser.newContext();
await flow("F28", "Pagine riservate senza accesso: niente dati, rinvio all'accesso", async () => {
  const ap = await anon.newPage();
  const me = await ap.request.get(base + "/api/platform/me");
  ok([401, 403].includes(me.status()), `/api/platform/me ${me.status()}`);
  for (const p of ["/area-autore", "/area-team", "/partner"]) {
    await ap.goto(base + p, { waitUntil: "load" });
    ok(/accedi|accesso/.test(ap.url()) || /Accedi|Entra/.test(await ap.locator("main").innerText()), `${p} non chiede l'accesso (${ap.url()})`);
  }
});
await flow("F29", "Accesso team e partner separati dall'area autore", async () => {
  const ap = await anon.newPage();
  for (const p of ["/accesso-team", "/accesso-partner"]) {
    const r = await ap.goto(base + p, { waitUntil: "load" }); ok(r.ok(), `${p} ${r.status()}`);
    ok(await ap.locator("input[type=password]").count() === 1, `${p}: modulo assente (in attivazione?)`);
    ok(await ap.locator("a[href^='/registrati']").count() === 0, `${p}: offre la registrazione pubblica`);
  }
});
if (!mailDir) {
  for (const [id, n] of [["F30", "Registrazione con verifica dell'email"], ["F31", "Accesso e uscita"], ["F32", "Recupero della password"], ["F33", "La registrazione pubblica non dà ruoli privilegiati"]]) record(id, n, "BLOCKED", "COLLAUDO_MAIL_DIR non impostata");
} else {
  const ctx = await browser.newContext(); const ap = await ctx.newPage();
  await flow("F30", "Registrazione con verifica dell'email", async () => {
    await ap.goto(base + "/registrati", { waitUntil: "load" });
    await ap.locator("input[name=name]").fill("Autrice Collaudo");
    await ap.locator("input[name=email]").fill(author.email);
    await ap.locator("input[name=password]").fill(author.password);
    await ap.locator("input[name=privacy]").check();
    await ap.getByRole("button", { name: /Crea il tuo account/ }).click();
    const m = await mailFor(author.email, /verific|conferma/i);
    await ap.goto(linkIn(m.html, /verify|verifica/), { waitUntil: "load" });
    ok(!/error|non-valido/.test(ap.url()), "verifica rifiutata: " + ap.url());
  });
  await flow("F31", "Accesso con password e uscita", async () => {
    await ap.goto(base + "/accedi", { waitUntil: "load" });
    await ap.locator("input[name=email]").fill(author.email);
    await ap.locator("input[name=password]").fill(author.password);
    await ap.getByRole("button", { name: /^Accedi/ }).click();
    await ap.waitForURL(/area-autore/, { timeout: 20000 });
    await ap.screenshot({ path: join(out, "area-autore.png"), fullPage: true });
    await ap.getByRole("button", { name: /^Esci$/ }).first().click();
    await ap.waitForURL(/accedi/, { timeout: 15000 });
    ok((await ap.request.get(base + "/api/platform/me")).status() !== 200, "la sessione resta attiva dopo l'uscita");
  });
  await flow("F32", "Recupero della password e nuovo accesso", async () => {
    await ap.goto(base + "/recupera-accesso", { waitUntil: "load" });
    await ap.locator("input[name=email]").fill(author.email);
    await ap.getByRole("button", { name: /Invia collegamento/ }).click();
    const m = await mailFor(author.email, /password|recuper|accesso/i);
    await ap.goto(linkIn(m.html, /reset|nuova-password|token/), { waitUntil: "load" });
    await ap.waitForURL(/nuova-password/, { timeout: 15000 });
    author.password = author.password + " nuova";
    await ap.locator("input[name=password]").fill(author.password);
    await ap.getByRole("button", { name: /Aggiorna password/ }).click();
    await ap.waitForTimeout(1500);
    await ap.goto(base + "/accedi", { waitUntil: "load" });
    await ap.locator("input[name=email]").fill(author.email);
    await ap.locator("input[name=password]").fill(author.password);
    await ap.getByRole("button", { name: /^Accedi/ }).click();
    await ap.waitForURL(/area-autore/, { timeout: 20000 });
  });
  await flow("F33", "La registrazione pubblica non dà ruoli privilegiati", async () => {
    const me = await (await ap.request.get(base + "/api/platform/me")).json();
    const roles = me.user?.roles ?? [];
    ok(roles.every((r) => ["author", "client"].includes(r)), "ruoli: " + roles.join(","));
    await ap.goto(base + "/area-team", { waitUntil: "load" });
    ok(!/area-team/.test(ap.url()) || /non autorizzat|permess|accesso/i.test(await ap.locator("main").innerText()), "l'autore entra nell'area team");
    const crm = await ap.request.get(base + "/api/platform/crm/contacts");
    ok([401, 403, 404].includes(crm.status()), `CRM ${crm.status()} per un autore`);
    return "ruoli " + roles.join(",");
  });
}
await flow("F34", "Nessun errore JavaScript nelle pagine visitate", async () => { ok(jsErrors.length === 0, jsErrors.slice(0, 2).join(" | ")); });

for (const [id, n] of [
  ["F35", "Pagamento di prova, ordine, progetto, notifica ad Alberto, fattura, niente doppioni"],
  ["F36", "Sincronizzazione HubSpot (contatti, trattative, consensi)"],
]) record(id, n, "NOT TESTED", "fuori da questo collaudo del browser: vedi test di integrazione e report");

await browser.close();
writeFileSync(join(out, "risultati.json"), JSON.stringify({ base: new URL(base).host, at: new Date().toISOString(), results }, null, 2));
const count = (s) => results.filter((r) => r.status === s).length;
console.log(`\nPASS ${count("PASS")} · FAIL ${count("FAIL")} · BLOCKED ${count("BLOCKED")} · NOT TESTED ${count("NOT TESTED")}`);
process.exit(count("FAIL") ? 1 : 0);
