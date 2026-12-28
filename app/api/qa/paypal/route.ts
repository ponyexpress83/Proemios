/**
 * Isolated, password-gated PayPal Sandbox smoke test for an explicitly enabled
 * preview. No customer accounts, database, emails, CRM, ledger or Ads.
 * Never available in production. Delete this route after release QA.
 */
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { storePrivate, readPrivate, deletePrivate, storageConfigured } from "@/lib/platform/storage";
import { ficProbe } from "@/lib/platform/fic";
import { adsMeasurementMode, sendConfirmedConversion, ADS_MEASUREMENT_VERSION } from "@/lib/platform/openai-ads";
import { approvalUrl, createPayPalOrder, capturePayPalOrder, fetchPayPalOrder, paypalSandboxOrdersReady, verifiedPayPalCapture } from "@/lib/platform/paypal";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const path = "/api/qa/paypal", name = "__Secure-proemios-paypal-qa";
const stateSchema = z.object({ orderId: z.string().uuid(), paypalOrderId: z.string().regex(/^[A-Z0-9-]{1,64}$/i), expires: z.number().int() });
type State = z.infer<typeof stateSchema>;
const digest = (v: string) => createHash("sha256").update(v).digest();
function same(a: string, b: string) { return timingSafeEqual(digest(a), digest(b)); }
function settings(request: Request) {
  const secret = process.env.PROEMIOS_PAYPAL_QA_TOKEN ?? "";
  const origin = process.env.PROEMIOS_PAYPAL_QA_ORIGIN ?? "";
  if (process.env.VERCEL_ENV !== "preview" || process.env.PROEMIOS_PAYPAL_QA !== "1" || secret.length < 32 || !paypalSandboxOrdersReady()) return null;
  let url: URL;
  try { url = new URL(origin); } catch { return null; }
  if (url.protocol !== "https:" || !url.hostname.endsWith(".vercel.app") || url.origin !== origin || new URL(request.url).origin !== origin) return null;
  return { secret, origin, merchantId: process.env.PAYPAL_SANDBOX_MERCHANT_ID! };
}
function sign(value: string, secret: string) { return createHmac("sha256", secret).update(value).digest("base64url"); }
function encode(state: State, secret: string) {
  const payload = Buffer.from(JSON.stringify(state)).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}
function getState(request: Request, secret: string): State | null {
  const value = request.headers.get("cookie")?.split(";").map(v => v.trim()).find(v => v.startsWith(name + "="))?.slice(name.length + 1);
  if (!value || value.length > 1024) return null;
  const [payload, signature, ...rest] = value.split(".");
  if (!payload || !signature || rest.length || !same(sign(payload, secret), signature)) return null;
  try {
    const state = stateSchema.parse(JSON.parse(Buffer.from(payload, "base64url").toString("utf8")));
    return state.expires > Date.now() ? state : null;
  } catch { return null; }
}
// same-origin omits referrers to PayPal while preserving the browser Origin on same-origin POSTs.
const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "same-origin", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; form-action 'self' https://www.sandbox.paypal.com; base-uri 'none'; frame-ancestors 'none'; style-src 'unsafe-inline'" };
function page(message: string, form = "", status = 200) {
  return new Response(`<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Proemios | PayPal Sandbox QA</title><style>body{font:16px/1.5 system-ui;color:#17233c;background:#f7f8fa;margin:2rem auto;max-width:38rem;padding:1rem}main{background:white;border:1px solid #dfe3ea;border-radius:12px;padding:2rem}input,button{font:inherit;padding:.6rem;max-width:100%;margin:.5rem 0}button{background:#18345d;color:white;border:0;border-radius:6px;cursor:pointer}label{display:block}</style><main><h1>Collaudo PayPal Sandbox</h1><p>Ambiente isolato: €1 simulato. Nessun incasso reale, nessun ordine nel sito.</p><p>${message}</p>${form}</main></html>`, { status, headers: { ...headers, "Content-Type": "text/html; charset=utf-8" } });
}
const start = `<form method="post" action="${path}"><label for="key">Chiave riservata di collaudo</label><input id="key" name="key" type="password" required autocomplete="off" maxlength="256"><div><button name="action" value="create">Crea ordine Sandbox da €1</button> <button name="action" value="storage">Collauda archivio privato con dati sintetici</button> <button name="action" value="fic">Verifica collegamento Fatture in Cloud (sola lettura)</button> <button name="action" value="ads">Valida gli eventi Ads senza inviarli in produzione</button></div></form>`;
const capture = `<form method="post" action="${path}"><input type="hidden" name="action" value="capture"><button>Verifica e cattura il pagamento simulato</button></form>`;
export async function GET(request: Request) {
  const cfg = settings(request);
  if (!cfg) return new Response("Not found", { status: 404, headers });
  const url = new URL(request.url);
  const state = getState(request, cfg.secret);
  if (url.searchParams.get("cancel") === "1") return page("Pagamento annullato: nessuna cattura.", start);
  if (url.searchParams.has("token")) {
    if (!state || url.searchParams.get("token") !== state.paypalOrderId) return page("Riferimento non valido o scaduto. Inizia un nuovo test.", start, 409);
    return page("Rientro da PayPal rilevato. Ora il server verifica l'approvazione e l'importo prima della cattura.", capture);
  }
  return page("Apri il checkout con un acquirente Sandbox, mai con il conto reale.", start);
}
export async function POST(request: Request) {
  const cfg = settings(request);
  if (!cfg) return new Response("Not found", { status: 404, headers });
  if (request.headers.get("origin") !== cfg.origin || request.headers.get("sec-fetch-site") === "cross-site") return page("Richiesta non autorizzata.", "", 403);
  const length = Number(request.headers.get("content-length") ?? 0);
  if (!Number.isFinite(length) || length > 4096) return page("Richiesta non valida.", "", 413);
  try {
    const raw = await request.text();
    if (raw.length > 4096 || !request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) return page("Richiesta non valida.", "", 400);
    const form = new URLSearchParams(raw);
    const action = form.get("action");
    if (action !== "capture") {
      const key = form.get("key") ?? "";
      if (key.length > 256 || !same(key, cfg.secret)) return page("Chiave non valida.", start, 403);
    }
    if (action === "storage") {
      if (!storageConfigured()) return page("Archivio non configurato.", start, 503);
      const bytes = Buffer.from("PROEMIOS-QA: file fittizio, non contiene manoscritti o dati personali.", "utf8");
      let key: string | undefined;
      try {
        key = await storePrivate(`qa-${randomUUID()}`, bytes, "text/plain");
        const verified = Buffer.from(await new Response(await readPrivate(key)).arrayBuffer());
        if (!verified.equals(bytes)) return page("ERRORE: contenuto letto diverso.", start, 409);
        const anonymous = await fetch(key, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10_000) });
        if (anonymous.ok) return page("ERRORE: URL accessibile senza credenziali.", start, 409);
        if (![401, 403, 404].includes(anonymous.status)) return page("Esito non conclusivo sul controllo anonimo.", start, 409);
        await deletePrivate(key);
        let inaccessible = false;
        try { await readPrivate(key); } catch { inaccessible = true; }
        if (!inaccessible) return page("ERRORE: il file cancellato è ancora leggibile.", start, 409);
        key = undefined;
        return page("SUCCESSO: archivio privato. Scrittura e lettura autenticata senza alterazioni; accesso anonimo rifiutato; cancellazione verificata. Solo dati sintetici.", start);
      } finally {
        if (key) await deletePrivate(key).catch(() => undefined);
      }
    }
    if (action === "fic") {
      const result = await ficProbe();
      if (!result.company || !result.vatTypes.length || !result.paymentAccounts.length || Object.keys(result.errors).length) return page("Collegamento incompleto: azienda, aliquote o conti non verificabili. Nessuna fattura creata.", start, 409);
      return page("SUCCESSO: token, azienda, aliquote IVA e conti di incasso leggibili. Nessuna fattura creata o trasmessa allo SDI.", start);
    }
    if (action === "ads") {
      if (adsMeasurementMode() !== "validate") return page("Modalità di validazione non disponibile. Nessun evento trasmesso.", start, 503);
      const now = Date.now(), grant = {version: ADS_MEASUREMENT_VERSION, acceptedAt: new Date(now).toISOString(), oppref: "qa_synthetic_click"};
      const lead = await sendConfirmedConversion({kind:"lead_created",eventKey:randomUUID(),at:now},grant);
      const purchase = await sendConfirmedConversion({kind:"order_created",eventKey:randomUUID(),at:now,capturedCents:100},grant);
      return page(`Esito validazione (non attribuzione) lead: ${lead}; ordine: ${purchase}. Nessun evento pubblicitario live.`, start, lead==="validated" && purchase==="validated" ? 200 : 409);
    }
    if (action === "create") {
      const orderId = randomUUID();
      const order = await createPayPalOrder({ orderId, amountCents: 100, merchantId: cfg.merchantId }, cfg.origin + path, cfg.origin + path + "?cancel=1");
      const state = encode({ orderId, paypalOrderId: order.id, expires: Date.now() + 30 * 60_000 }, cfg.secret);
      return new Response(null, { status: 303, headers: { ...headers, Location: approvalUrl(order), "Set-Cookie": `${name}=${state}; Secure; HttpOnly; SameSite=Lax; Path=${path}; Max-Age=1800` } });
    }
    if (form.get("action") === "capture") {
      const state = getState(request, cfg.secret);
      if (!state) return page("Sessione di test scaduta.", start, 403);
      const binding = { orderId: state.orderId, paypalOrderId: state.paypalOrderId, amountCents: 100, merchantId: cfg.merchantId };
      await capturePayPalOrder(binding);
      const verified = verifiedPayPalCapture(await fetchPayPalOrder(state.paypalOrderId), binding);
      const replay = verifiedPayPalCapture(await capturePayPalOrder(binding), binding, verified.captureId);
      if (replay.captureId !== verified.captureId) return page("Cattura non coerente.", "", 409);
      return page("SUCCESSO: PayPal conferma ordine COMPLETED, esattamente €1,00 EUR, riferimento locale e beneficiario corretti. Il nuovo tentativo ha restituito la medesima cattura: nessun doppio incasso.", start);
    }
    return page("Azione non valida.", start, 400);
  } catch (e) {
    // No errors containing provider payload, customer data or secrets.
    console.warn("paypal.sandbox.qa.failed", e instanceof Error ? e.name : "Unknown");
    return page("Test non completato: controlla l'approvazione Sandbox, il beneficiario e l'importo. Nessun effetto su ordini del sito.", start, 409);
  }
}
