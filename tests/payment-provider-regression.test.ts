import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Only isolate the Next.js HTTP wrapper: evaluate the real provider adapters.
vi.mock("../lib/platform/http", () => {
  class PlatformError extends Error {
    constructor(public status: number, public code: string, message: string) { super(message); }
  }
  return { PlatformError, unavailable: () => new PlatformError(503, "SERVICE_UNAVAILABLE", "Unavailable") };
});

import {
  approvalUrl, capturePayPalOrder, centsToPayPal, createPayPalOrder,
  paypalLiveReady, paypalSandboxOrdersReady, paypalSandboxReady,
  verifiedPayPalCapture, verifyPayPalWebhook, type PayPalOrder,
} from "../lib/platform/paypal";
import { ficCreateInvoice, ficIssuanceEnabled, ficProbe, ficSendInvoice, type FicInvoiceInput } from "../lib/platform/fic";

const binding = { orderId: "ba583a3e-683c-42d9-9b82-aee224c5e317", paypalOrderId: "TEST-ORDER-ONLY", merchantId: "SYNTHETIC-MERCHANT", amountCents: 43920 };
const order = (state: string = "APPROVED"): PayPalOrder => ({
  id: binding.paypalOrderId, status: state,
  links: [{ rel: "approve", href: "https://www.sandbox.paypal.com/checkoutnow?token=TEST-ORDER-ONLY" }],
  purchase_units: [{
    reference_id: binding.orderId, custom_id: binding.orderId, payee: { merchant_id: binding.merchantId },
    amount: { currency_code: "EUR", value: "439.20" },
    ...(state === "COMPLETED" ? { payments: { captures: [{ id: "TEST-CAPTURE", status: "COMPLETED", amount: { currency_code: "EUR", value: "439.20" } }] } } : {})
  }]
});
const headers = new Headers({
  "paypal-auth-algo": "SHA256withRSA", "paypal-cert-url": "https://api-m.sandbox.paypal.com/test-cert",
  "paypal-transmission-id": "fake-transmission", "paypal-transmission-sig": "synthetic-signature", "paypal-transmission-time": "2026-12-31T12:00:00Z"
});
const event = '{ "id": "TEST-EVENT", "event_type": "PAYMENT.CAPTURE.COMPLETED", "resource": { "id": "TEST-CAPTURE" } }';
const response = (data: unknown, status = 200) => Response.json(data, { status });
const fetchMock = vi.fn<typeof fetch>();
let sequence = 0;
beforeEach(() => {
  // Always install a non-networking mock before invoking any adapter.
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => { throw new Error("Unconfigured synthetic transport"); });
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("VERCEL_ENV", "preview");
  vi.stubEnv("VERCEL", undefined);
  vi.stubEnv("PROEMIOS_TEST_RUN", "1");
  vi.stubEnv("PAYPAL_SANDBOX_CHECKOUT_ENABLED", "1");
  vi.stubEnv("PAYPAL_SANDBOX_CLIENT_ID", "synthetic-client-" + ++sequence);
  vi.stubEnv("PAYPAL_SANDBOX_CLIENT_SECRET", "synthetic-secret");
  vi.stubEnv("PAYPAL_SANDBOX_MERCHANT_ID", binding.merchantId);
  vi.stubEnv("PAYPAL_SANDBOX_WEBHOOK_ID", "SYNTHETIC-WEBHOOK");
  for (const [k,v] of Object.entries({
    PAYPAL_LIVE_CLIENT_ID: "synthetic-live-client", PAYPAL_LIVE_CLIENT_SECRET: "synthetic-live-secret",
    PAYPAL_LIVE_MERCHANT_ID: "synthetic-live-merchant", PAYPAL_LIVE_WEBHOOK_ID: "synthetic-live-webhook",
    PAYPAL_LIVE_CHECKOUT_ENABLED: "1", FIC_ACCESS_TOKEN: "fic-synthetic-only", FIC_COMPANY_ID: "100",
    FIC_ISSUANCE_ENABLED: "1", FIC_SEND_TO_SDI: "0",
  })) vi.stubEnv(k,v);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
const oauth = () => response({ access_token: "mock-test-token", expires_in: 300 });

describe("PayPal provider adapter: synthetic only", () => {
  it("keeps live disabled in preview and test mode; never sends live requests", async () => {
    expect(paypalSandboxReady()).toBe(true);
    expect(paypalLiveReady()).toBe(false);
    await expect(createPayPalOrder(binding, "https://example.test/ok", "https://example.test/cancel", "live")).rejects.toMatchObject({ status: 503 });
    vi.stubEnv("VERCEL_ENV", "production");
    expect(paypalSandboxOrdersReady()).toBe(false);
    expect(paypalLiveReady()).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("builds the Sandbox order server-side with exact EUR amount, merchant and stable idempotency key", async () => {
    fetchMock.mockResolvedValueOnce(oauth()).mockResolvedValueOnce(response(order())).mockResolvedValueOnce(response(order()));
    await createPayPalOrder(binding, "https://example.test/ok", "https://example.test/cancel");
    await createPayPalOrder(binding, "https://example.test/ok", "https://example.test/cancel");
    const calls = fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/v2/checkout/orders"));
    expect(calls).toHaveLength(2);
    expect(String(calls[0][0])).toBe("https://api-m.sandbox.paypal.com/v2/checkout/orders");
    const body = JSON.parse(String(calls[0][1]?.body));
    expect(body.intent).toBe("CAPTURE");
    expect(body.purchase_units[0]).toMatchObject({ reference_id: binding.orderId, custom_id: binding.orderId, amount: { currency_code: "EUR", value: "439.20" }, payee: { merchant_id: binding.merchantId } });
    expect(new Headers(calls[0][1]?.headers).get("PayPal-Request-Id")).toMatch(/^[a-f0-9]{32}$/);
    expect(new Headers(calls[0][1]?.headers).get("PayPal-Request-Id")).toBe(new Headers(calls[1][1]?.headers).get("PayPal-Request-Id"));
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("api-m.paypal.com"))).toBe(false);
  });

  it("accepts exactly one confirmed capture and rejects mismatched or incomplete settlement", () => {
    expect(verifiedPayPalCapture(order("COMPLETED"), binding)).toEqual({ captureId: "TEST-CAPTURE", orderId: binding.paypalOrderId, amountCents: 43920, currency: "eur" });
    for (const wrong of [
      { ...binding, amountCents: 43921 }, { ...binding, merchantId: "WRONG" }, { ...binding, orderId: "WRONG" }, { ...binding, paypalOrderId: "WRONG" }
    ]) expect(() => verifiedPayPalCapture(order("COMPLETED"), wrong)).toThrow();
    expect(() => verifiedPayPalCapture(order("APPROVED"), binding)).toThrow();
    expect(() => verifiedPayPalCapture(order("COMPLETED"), binding, "WRONG-CAPTURE")).toThrow();
    const duplicate = order("COMPLETED");
    duplicate.purchase_units[0].payments!.captures!.push({ id: "SECOND", status: "COMPLETED", amount: { currency_code: "EUR", value: "439.20" } });
    expect(() => verifiedPayPalCapture(duplicate, binding)).toThrow();
    expect(centsToPayPal(1)).toBe("0.01");
    expect(() => centsToPayPal(0)).toThrow();
  });

  it("captures only after approval and does not send a second capture on replay", async () => {
    fetchMock.mockResolvedValueOnce(oauth()).mockResolvedValueOnce(response(order("APPROVED"))).mockResolvedValueOnce(response(order("COMPLETED"))).mockResolvedValueOnce(response(order("COMPLETED")));
    expect(verifiedPayPalCapture(await capturePayPalOrder(binding), binding).captureId).toBe("TEST-CAPTURE");
    expect(verifiedPayPalCapture(await capturePayPalOrder(binding), binding).captureId).toBe("TEST-CAPTURE");
    const captures = fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/capture"));
    expect(captures).toHaveLength(1);
    expect(captures[0][1]?.method).toBe("POST");
    expect(new Headers(captures[0][1]?.headers).get("PayPal-Request-Id")).toBeTruthy();
  });

  it("rejects foreign checkout destinations and a Live URL in Sandbox", () => {
    expect(approvalUrl(order())).toContain("https://www.sandbox.paypal.com/");
    for (const href of ["https://www.paypal.com/checkoutnow", "https://www.sandbox.paypal.com.example.test/", "http://www.sandbox.paypal.com/", "https://other.example.test/"]) {
      expect(() => approvalUrl({ ...order(), links: [{ rel: "approve", href }] })).toThrow();
    }
  });

  it("fails closed on missing webhook headers and an unsuccessful provider signature check", async () => {
    await expect(verifyPayPalWebhook(event, new Headers())).rejects.toMatchObject({ code: "INVALID_SIGNATURE" });
    expect(fetchMock).not.toHaveBeenCalled();
    fetchMock.mockResolvedValueOnce(oauth()).mockResolvedValueOnce(response({ verification_status: "FAILURE" }));
    await expect(verifyPayPalWebhook(event, headers)).rejects.toMatchObject({ code: "INVALID_SIGNATURE" });
    const envelope = fetchMock.mock.calls.at(-1)?.[1]?.body;
    expect(String(envelope)).toContain('"webhook_event":' + event);
  });

  it("accepts an event only after the mocked provider explicitly returns SUCCESS", async () => {
    fetchMock.mockResolvedValueOnce(oauth()).mockResolvedValueOnce(response({ verification_status: "SUCCESS" }));
    expect(await verifyPayPalWebhook(event, headers)).toMatchObject({ id: "TEST-EVENT", event_type: "PAYMENT.CAPTURE.COMPLETED" });
    expect(String(fetchMock.mock.calls.at(-1)?.[0])).toBe("https://api-m.sandbox.paypal.com/v1/notifications/verify-webhook-signature");
  });
});

const invoice: FicInvoiceInput = {
  entity: {name:"SYNTHETIC QA ONLY", address_street:"TEST", address_postal_code:"00000",address_city:"TEST",country:"Italy",country_iso:"IT"},
  date:"2026-12-31", item:{name:"QA only", description:"Synthetic",grossEuros:439.20,vatId:0},
  payment:{grossEuros:439.20,paidOn:"2026-12-31",accountId:123}, eiPaymentMethod:"MP08",subject:"TEST NOT A REAL INVOICE",
};
describe("Fatture in Cloud provider adapter: synthetic only", () => {
  it("cannot issue invoices from ordinary preview or a production test run", async () => {
    vi.stubEnv("VERCEL", "1");
    expect(ficIssuanceEnabled()).toBe(false);
    await expect(ficCreateInvoice(invoice)).rejects.toMatchObject({ code: "FIC_ISSUANCE_DISABLED" });
    vi.stubEnv("VERCEL_ENV", "production");
    expect(ficIssuanceEnabled()).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("maps confirmed gross amount, VAT scheme and PayPal settlement account to one synthetic fiscal payload", async () => {
    expect(ficIssuanceEnabled()).toBe(true);
    fetchMock.mockResolvedValueOnce(response({ data: { id: 100001, number: 1 } }));
    expect(await ficCreateInvoice(invoice)).toEqual({ id:100001, number:1 });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("https://api-v2.fattureincloud.it/c/100/issued_documents");
    expect(init?.method).toBe("POST");
    const body = JSON.parse(String(init?.body)).data;
    expect(body).toMatchObject({type:"invoice",use_gross_prices:true,e_invoice:true,items_list:[{gross_price:439.20,vat:{id:0}}],payments_list:[{amount:439.20,status:"paid",payment_account:{id:123}}]});
    await expect(ficSendInvoice(100001)).rejects.toMatchObject({code:"FIC_SDI_DISABLED"});
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("uses read-only calls when probing company, VAT types and payment accounts", async () => {
    fetchMock.mockResolvedValueOnce(response({data:{companies:[{id:100,name:"SYNTHETIC"}]}})).mockResolvedValueOnce(response({data:[{id:0,value:22,is_default:true}]})).mockResolvedValueOnce(response({data:[{id:123,name:"PayPal QA"}]}));
    const result = await ficProbe();
    expect(result.company?.id).toBe(100);
    expect(result.vatTypes[0].value).toBe(22);
    expect(result.paymentAccounts[0].id).toBe(123);
    expect(result.errors).toEqual({});
    expect(fetchMock.mock.calls.every(([,opts]) => !opts?.method || opts.method === "GET")).toBe(true);
  });
});
