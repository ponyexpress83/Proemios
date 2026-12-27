/**
 * Isolated merchant/buyer Sandbox check. No DB, real orders, email, CRM, or Ads.
 * Run locally using protected sandbox credentials, not live credentials.
 * The buyer must approve in the separate PayPal Sandbox session.
 */
import { randomUUID } from "node:crypto";
import { approvalUrl, capturePayPalOrder, createPayPalOrder, fetchPayPalOrder, paypalSandboxOrdersReady, verifiedPayPalCapture } from "../lib/platform/paypal";

async function main() {
  if (process.env.VERCEL_ENV === "production" || process.env.PROEMIOS_PAYPAL_QA !== "1" || !paypalSandboxOrdersReady()) {
    throw new Error("Sandbox QA disabled or missing Sandbox configuration");
  }
  const merchantId = process.env.PAYPAL_SANDBOX_MERCHANT_ID!;
  const [action, first, second] = process.argv.slice(2);
  if (action === "create") {
    if (!first) throw new Error("Provide an authorized HTTPS Vercel preview URL");
    const preview = new URL(first);
    if (preview.protocol !== "https:" || !preview.hostname.endsWith(".vercel.app") || preview.username || preview.password || preview.port) throw new Error("Preview only");
    const callback = new URL("/preventivo", preview.origin).href;
    const orderId = randomUUID();
    const order = await createPayPalOrder({ orderId, amountCents: 100, merchantId }, callback, callback);
    console.log(JSON.stringify({ sandbox: true, orderId, paypalOrderId: order.id, approveUrl: approvalUrl(order), amountCents: 100 }));
    return;
  }
  if (action === "capture" && first && second && /^[0-9a-f-]{36}$/i.test(first) && /^[a-z0-9-]{1,64}$/i.test(second)) {
    const binding = { orderId: first, paypalOrderId: second, amountCents: 100, merchantId };
    await capturePayPalOrder(binding);
    const verified = verifiedPayPalCapture(await fetchPayPalOrder(second), binding);
    // The second call exercises the no-second-capture path.
    const replay = verifiedPayPalCapture(await capturePayPalOrder(binding), binding, verified.captureId);
    console.log(JSON.stringify({ sandbox: true, verified, replayCaptureUnchanged: replay.captureId === verified.captureId }));
    return;
  }
  throw new Error("Usage: create <preview-url> OR capture <local-order-uuid> <paypal-order-id>");
}
main().catch(() => { console.error("Sandbox QA failed. Check configuration, buyer approval and merchant binding; no secrets logged."); process.exitCode = 1; });
