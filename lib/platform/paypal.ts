/**
 * Adapter PayPal Orders v2 lato server. Sandbox e Live esplicitamente separati.
 * Nessun import nel browser, nessuna chiave pubblica, nessuna decisione
 * commerciale presa dal provider. Da collegare al ledger solo a checkout
 * verificato, con un riferimento locale univoco e un incasso COMPLETED.
 */
import { z } from "zod";
import { createHash } from "node:crypto";
import { PlatformError, unavailable } from "./http";

const requestKey = (action: string, order: string) => createHash("sha256").update(`${action}:${order}`).digest("hex").slice(0, 32);
export type PayPalEnvironment = "sandbox" | "live";
const API: Record<PayPalEnvironment,string> = { sandbox: "https://api-m.sandbox.paypal.com", live: "https://api-m.paypal.com" };
const id = z.string().regex(/^[A-Z0-9-]{1,64}$/i);
const money = z.object({ currency_code: z.literal("EUR"), value: z.string().regex(/^\d{1,9}\.\d{2}$/) });
const captureSchema = z.object({ id, status: z.string(), amount: money });
const orderSchema = z.object({
  id, status: z.string(),
  links: z.array(z.object({ href: z.string(), rel: z.string() })).optional(),
  purchase_units: z.array(z.object({
    reference_id: z.string().optional(), custom_id: z.string().optional(),
    amount: money, payee: z.object({ merchant_id: z.string().optional() }).optional(),
    payments: z.object({ captures: z.array(captureSchema).optional() }).optional(),
  })),
});
export type PayPalOrder = z.infer<typeof orderSchema>;
export type PayPalBinding = { orderId: string; amountCents: number; merchantId: string; paypalOrderId?: string };
const tokenSchema = z.object({ access_token: z.string().min(1), expires_in: z.number().positive() });
const eventSchema = z.object({ id, event_type: z.string(), resource: z.unknown() }).passthrough();
/** A smoke test of Orders v2 does not need a webhook; real checkout gates still do. */
export function paypalSandboxOrdersReady() {
  return process.env.VERCEL_ENV !== "production" && process.env.PAYPAL_SANDBOX_CHECKOUT_ENABLED === "1" &&
    Boolean(process.env.PAYPAL_SANDBOX_CLIENT_ID && process.env.PAYPAL_SANDBOX_CLIENT_SECRET && process.env.PAYPAL_SANDBOX_MERCHANT_ID);
}
export function paypalSandboxReady() {
  return paypalSandboxOrdersReady() && Boolean(process.env.PAYPAL_SANDBOX_WEBHOOK_ID);
}
/** Live è impossibile da attivare in anteprima, e richiede una configurazione separata e completa. */
export function paypalLiveReconciliationReady() {
  return process.env.VERCEL_ENV === "production" && process.env.PROEMIOS_TEST_RUN !== "1" &&
    Boolean(process.env.PAYPAL_LIVE_CLIENT_ID && process.env.PAYPAL_LIVE_CLIENT_SECRET && process.env.PAYPAL_LIVE_MERCHANT_ID && process.env.PAYPAL_LIVE_WEBHOOK_ID);
}
export function paypalLiveReady() {
  return paypalLiveReconciliationReady() && process.env.PAYPAL_LIVE_CHECKOUT_ENABLED === "1";
}
function config(mode: PayPalEnvironment) {
  if (mode === "sandbox") {
    if (!paypalSandboxOrdersReady()) throw unavailable();
    return { clientId: process.env.PAYPAL_SANDBOX_CLIENT_ID!, secret: process.env.PAYPAL_SANDBOX_CLIENT_SECRET!, webhookId: process.env.PAYPAL_SANDBOX_WEBHOOK_ID!, merchantId: process.env.PAYPAL_SANDBOX_MERCHANT_ID! };
  }
  if (!paypalLiveReconciliationReady()) throw unavailable();
  return { clientId: process.env.PAYPAL_LIVE_CLIENT_ID!, secret: process.env.PAYPAL_LIVE_CLIENT_SECRET!, webhookId: process.env.PAYPAL_LIVE_WEBHOOK_ID!, merchantId: process.env.PAYPAL_LIVE_MERCHANT_ID! };
}
export function paypalMerchantId(mode: PayPalEnvironment) { return config(mode).merchantId; }
type CachedToken = { clientId: string; secret: string; value: string; validUntil: number };
const cached: Partial<Record<PayPalEnvironment,CachedToken>> = {};
export function centsToPayPal(cents: number) {
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > 99_999_999_999) throw new PlatformError(422, "INVALID_AMOUNT", "Importo non valido.");
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}
function mismatch(): never { throw new PlatformError(409, "PAYPAL_MISMATCH", "Riferimento, beneficiario o importo PayPal non corrispondente."); }
export function verifyPayPalOrder(order: PayPalOrder, binding: PayPalBinding) {
  const unit = order.purchase_units[0];
  if (order.purchase_units.length !== 1 || !unit ||
      (binding.paypalOrderId && order.id !== binding.paypalOrderId) ||
      unit.reference_id !== binding.orderId || unit.custom_id !== binding.orderId ||
      unit.payee?.merchant_id !== binding.merchantId ||
      unit.amount.currency_code !== "EUR" || unit.amount.value !== centsToPayPal(binding.amountCents)) mismatch();
  return unit;
}
/** La prova deriva dal GET dell'ordine PayPal, non dal browser o dal solo payload webhook. */
export function verifiedPayPalCapture(order: PayPalOrder, binding: PayPalBinding, expectedCaptureId?: string) {
  const unit = verifyPayPalOrder(order, binding);
  const captures = unit.payments?.captures ?? [];
  if (order.status !== "COMPLETED" || captures.length !== 1 || captures[0]?.status !== "COMPLETED") mismatch();
  const capture = captures[0]!;
  if (capture.amount.currency_code !== "EUR" || capture.amount.value !== centsToPayPal(binding.amountCents) || (expectedCaptureId && capture.id !== expectedCaptureId)) mismatch();
  return { captureId: capture.id, orderId: order.id, amountCents: binding.amountCents, currency: "eur" as const };
}
export function approvalUrl(order: PayPalOrder, mode: PayPalEnvironment = "sandbox") {
  const link = order.links?.find((l) => l.rel === "approve" || l.rel === "payer-action");
  if (!link) throw new PlatformError(409, "PAYPAL_APPROVAL_MISSING", "Nessun collegamento per approvare il pagamento.");
  const url = new URL(link.href);
  if (url.protocol !== "https:" || url.hostname !== (mode === "sandbox" ? "www.sandbox.paypal.com" : "www.paypal.com") || url.username || url.password || url.port) mismatch();
  return url.href;
}
async function token(mode: PayPalEnvironment) {
  const c = config(mode);
  const saved = cached[mode];
  if (saved?.clientId === c.clientId && saved.secret === c.secret && saved.validUntil > Date.now()) return saved.value;
  const response = await fetch(`${API[mode]}/v1/oauth2/token`, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(10_000), redirect: "error",
    headers: { authorization: `Basic ${Buffer.from(`${c.clientId}:${c.secret}`).toString("base64")}`, "content-type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  if (!response.ok) throw unavailable();
  const data = tokenSchema.parse(await response.json());
  cached[mode] = { clientId: c.clientId, secret: c.secret, value: data.access_token, validUntil: Date.now() + Math.max(0, data.expires_in - 60) * 1000 };
  return data.access_token;
}
async function paypal(mode: PayPalEnvironment, path: string, method: "GET" | "POST", body?: string, requestId?: string) {
  const response = await fetch(`${API[mode]}${path}`, {
    method, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15_000),
    headers: { authorization: `Bearer ${await token(mode)}`, "content-type": "application/json", ...(requestId ? { "PayPal-Request-Id": requestId, Prefer: "return=representation" } : {}) },
    ...(body !== undefined ? { body } : {}),
  });
  if (!response.ok) {
    // Solo codice e debug id: mai payload con dati del cliente o credenziali.
    console.warn(`paypal.${mode}.request_failed`, response.status, response.headers.get("paypal-debug-id"));
    if (response.status === 422) throw new PlatformError(409, "PAYPAL_NOT_APPROVED", "Il pagamento non è stato completato. Verifica lo stato nella tua area.");
    throw unavailable();
  }
  return response.json();
}
export async function createPayPalOrder(binding: PayPalBinding, returnUrl: string, cancelUrl: string, mode: PayPalEnvironment = "sandbox") {
  if (mode === "live" && !paypalLiveReady()) throw unavailable();
  const c = config(mode);
  if (!z.string().uuid().safeParse(binding.orderId).success || binding.merchantId !== c.merchantId) mismatch();
  const result = orderSchema.parse(await paypal(mode, "/v2/checkout/orders", "POST", JSON.stringify({
    intent: "CAPTURE",
    purchase_units: [{ reference_id: binding.orderId, custom_id: binding.orderId, invoice_id: binding.orderId, amount: { currency_code: "EUR", value: centsToPayPal(binding.amountCents) }, payee: { merchant_id: c.merchantId } }],
    payment_source: { paypal: { experience_context: { brand_name: "Proemios", user_action: "PAY_NOW", shipping_preference: "NO_SHIPPING", return_url: returnUrl, cancel_url: cancelUrl } } },
  }), requestKey("create", binding.orderId)));
  verifyPayPalOrder(result, binding);
  return result;
}
export async function fetchPayPalOrder(paypalId: string, mode: PayPalEnvironment = "sandbox") {
  return orderSchema.parse(await paypal(mode, `/v2/checkout/orders/${id.parse(paypalId)}`, "GET"));
}
export async function capturePayPalOrder(binding: PayPalBinding & { paypalOrderId: string }, mode: PayPalEnvironment = "sandbox") {
  if (mode === "live" && !paypalLiveReady()) throw unavailable();
  const before = await fetchPayPalOrder(binding.paypalOrderId, mode);
  verifyPayPalOrder(before, binding);
  if (before.status === "COMPLETED") return before;
  if (before.status !== "APPROVED") throw new PlatformError(409, "PAYPAL_NOT_APPROVED", "Approva prima l'ordine su PayPal.");
  // La chiave stabile sopravvive ai retry del browser e alle risposte perse.
  const result = orderSchema.parse(await paypal(mode, `/v2/checkout/orders/${id.parse(binding.paypalOrderId)}/capture`, "POST", "{}", requestKey("capture", binding.orderId)));
  verifyPayPalOrder(result, binding);
  return result;
}
export async function verifyPayPalWebhook(raw: string, headers: Headers, mode: PayPalEnvironment = "sandbox") {
  if (mode === "sandbox" ? !paypalSandboxReady() : !paypalLiveReconciliationReady()) throw unavailable();
  const c = config(mode);
  if (raw.length > 1_000_000) throw new PlatformError(413, "TOO_LARGE", "Richiesta troppo grande.");
  const required = ["auth-algo", "cert-url", "transmission-id", "transmission-sig", "transmission-time"] as const;
  const values = Object.fromEntries(required.map((k) => [k.replaceAll("-", "_"), headers.get(`paypal-${k}`)]));
  if (Object.values(values).some((v) => !v)) throw new PlatformError(400, "INVALID_SIGNATURE", "Firma PayPal mancante.");
  let event: z.infer<typeof eventSchema>;
  try { event = eventSchema.parse(JSON.parse(raw)); } catch { throw new PlatformError(400, "INVALID_BODY", "Evento PayPal non valido."); }
  // Il body originale è incluso senza riformattare il JSON dell'evento.
  const envelope = JSON.stringify({ ...values, webhook_id: c.webhookId });
  const result = z.object({ verification_status: z.string() }).parse(await paypal(mode, "/v1/notifications/verify-webhook-signature", "POST", `${envelope.slice(0, -1)},"webhook_event":${raw}}`));
  if (result.verification_status !== "SUCCESS") throw new PlatformError(400, "INVALID_SIGNATURE", "Firma PayPal non valida.");
  return event;
}
