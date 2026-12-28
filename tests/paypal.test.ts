import { afterEach, describe, expect, it, vi } from "vitest";
import { approvalUrl, centsToPayPal, paypalSandboxReady, verifiedPayPalCapture, verifyPayPalWebhook, type PayPalOrder } from "@/lib/platform/paypal";

const binding = { orderId: "local-order", amountCents: 122099, merchantId: "MERCHANT", paypalOrderId: "PAYPAL-ORDER" };
const order: PayPalOrder = { id: "PAYPAL-ORDER", status: "COMPLETED", purchase_units: [{ reference_id: binding.orderId, custom_id: binding.orderId, amount: { currency_code: "EUR", value: "1220.99" }, payee: { merchant_id: "MERCHANT" }, payments: { captures: [{ id: "CAPTURE", status: "COMPLETED", amount: { currency_code: "EUR", value: "1220.99" } }] } }] };
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
describe("PayPal sandbox", () => {
  it("uses integer cents, never floating point", () => {
    expect(centsToPayPal(100001)).toBe("1000.01");
    expect(() => centsToPayPal(1.1)).toThrow();
    expect(() => centsToPayPal(-100)).toThrow();
  });
  it("matches the local order, merchant, amount, reference and completed capture", () => {
    expect(verifiedPayPalCapture(order, binding, "CAPTURE")).toEqual({ captureId: "CAPTURE", orderId: "PAYPAL-ORDER", amountCents: 122099, currency: "eur" });
    for (const bad of [{ ...binding, amountCents: 122098 }, { ...binding, merchantId: "OTHER" }, { ...binding, paypalOrderId: "OTHER" }, { ...binding, orderId: "OTHER" }]) expect(() => verifiedPayPalCapture(order, bad)).toThrow();
    expect(() => verifiedPayPalCapture({ ...order, status: "APPROVED" }, binding)).toThrow();
    expect(() => verifiedPayPalCapture(order, binding, "OTHER")).toThrow();
  });
  it("rejects foreign redirects", () => {
    expect(approvalUrl({ ...order, links: [{ rel: "approve", href: "https://www.sandbox.paypal.com/checkoutnow?token=abc" }] })).toContain("sandbox.paypal.com");
    expect(() => approvalUrl({ ...order, links: [{ rel: "approve", href: "https://www.sandbox.paypal.com.evil.example/" }] })).toThrow();
  });
  it("always blocks production, even with sandbox secrets", () => {
    for (const key of ["CLIENT_ID", "CLIENT_SECRET", "WEBHOOK_ID", "MERCHANT_ID"]) vi.stubEnv(`PAYPAL_SANDBOX_${key}`, "synthetic");
    vi.stubEnv("PAYPAL_SANDBOX_CHECKOUT_ENABLED", "1");
    vi.stubEnv("VERCEL_ENV", "production");
    expect(paypalSandboxReady()).toBe(false);
  });
  it("requires the signature and rejects unverified events; passes original body to PayPal", async () => {
    for (const key of ["CLIENT_ID", "CLIENT_SECRET", "WEBHOOK_ID", "MERCHANT_ID"]) vi.stubEnv(`PAYPAL_SANDBOX_${key}`, "synthetic");
    vi.stubEnv("PAYPAL_SANDBOX_CHECKOUT_ENABLED", "1");
    vi.stubEnv("VERCEL_ENV", "preview");
    const mock = vi.fn().mockResolvedValueOnce(Response.json({ access_token: "mock", expires_in: 300 })).mockResolvedValueOnce(Response.json({ verification_status: "FAILURE" })).mockResolvedValueOnce(Response.json({ verification_status: "SUCCESS" }));
    vi.stubGlobal("fetch", mock);
    const raw = '{ "id": "EVENT-1", "event_type": "PAYMENT.CAPTURE.COMPLETED", "resource": {} }';
    await expect(verifyPayPalWebhook(raw, new Headers())).rejects.toThrow("mancante");
    expect(mock).not.toHaveBeenCalled();
    const headers = new Headers(Object.fromEntries(["auth-algo", "cert-url", "transmission-id", "transmission-sig", "transmission-time"].map((k) => [`paypal-${k}`, "synthetic"])));
    await expect(verifyPayPalWebhook(raw, headers)).rejects.toThrow("non valida");
    expect(mock.mock.calls[1]?.[1]?.body).toContain(raw);
    expect(await verifyPayPalWebhook(raw, headers)).toMatchObject({ id: "EVENT-1" });
  });
});


it("creates a single full payment schedule and keeps previous schedules unchanged",async()=>{const {installmentSchedule}=await import("@/lib/platform/schedule");expect(installmentSchedule(200000,80000,null,"paypal_full")).toEqual([{kind:"full",sequence:1,amountCents:200000,label:"Pagamento integrale"}]);expect(installmentSchedule(200000,80000,null).map(s=>s.amountCents)).toEqual([80000,120000]);});
it("keeps the previous terms version and makes PayPal test terms a separately versioned draft",async()=>{const {contractTerms,PAYPAL_TERMS_VERSION}=await import("@/config/contract-terms");expect(contractTerms().version).not.toBe(PAYPAL_TERMS_VERSION);const t=contractTerms(PAYPAL_TERMS_VERSION);expect(t.status).toBe("draft");expect(t.sections.find(s=>s.title==="Prezzi e pagamento")?.paragraphs.join(" ")).toContain("PayPal");});
