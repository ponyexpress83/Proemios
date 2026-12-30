import { afterEach, describe, expect, it, vi } from "vitest";
import { paypalLiveReady, paypalLiveReconciliationReady, paypalSandboxOrdersReady, approvalUrl } from "@/lib/platform/paypal";
import { contractTerms, PAYPAL_LIVE_TERMS_VERSION, PAYPAL_TERMS_VERSION, paypalLiveTermsApproved } from "@/config/contract-terms";

afterEach(()=>vi.unstubAllEnvs());
function liveCredentials() {
  vi.stubEnv("VERCEL_ENV","production");
  vi.stubEnv("PROEMIOS_TEST_RUN","0");
  vi.stubEnv("PAYPAL_LIVE_CLIENT_ID","synthetic-client");
  vi.stubEnv("PAYPAL_LIVE_CLIENT_SECRET","synthetic-secret");
  vi.stubEnv("PAYPAL_LIVE_MERCHANT_ID","synthetic-merchant");
  vi.stubEnv("PAYPAL_LIVE_WEBHOOK_ID","synthetic-hook");
}
describe("PayPal live launch and reconciliation gates",()=>{
  it("does not allow live checkout by supplying credentials alone",()=>{
    liveCredentials();
    vi.stubEnv("PAYPAL_LIVE_CHECKOUT_ENABLED","0");
    expect(paypalLiveReady()).toBe(false);
    expect(paypalLiveReconciliationReady()).toBe(true);
    vi.stubEnv("PAYPAL_LIVE_CHECKOUT_ENABLED","1");
    expect(paypalLiveReady()).toBe(true);
    vi.stubEnv("PAYPAL_LIVE_WEBHOOK_ID","");
    expect(paypalLiveReady()).toBe(false);
  });
  it("rejects production credentials for previews and synthetic runs",()=>{
    liveCredentials();
    vi.stubEnv("PAYPAL_LIVE_CHECKOUT_ENABLED","1");
    vi.stubEnv("PROEMIOS_TEST_RUN","1");
    expect(paypalLiveReady()).toBe(false);
    vi.stubEnv("PROEMIOS_TEST_RUN","0");
    vi.stubEnv("VERCEL_ENV","preview");
    expect(paypalLiveReady()).toBe(false);
  });
  it("rejects sandbox credentials and orders in production",()=>{
    liveCredentials();
    vi.stubEnv("PAYPAL_SANDBOX_CHECKOUT_ENABLED","1");
    vi.stubEnv("PAYPAL_SANDBOX_CLIENT_ID","test");
    vi.stubEnv("PAYPAL_SANDBOX_CLIENT_SECRET","test");
    vi.stubEnv("PAYPAL_SANDBOX_MERCHANT_ID","test");
    expect(paypalSandboxOrdersReady()).toBe(false);
  });
  it("requires the exact live terms version; sandbox remains a draft",()=>{
    vi.stubEnv("PAYPAL_LIVE_TERMS_APPROVED_VERSION",PAYPAL_TERMS_VERSION);
    expect(paypalLiveTermsApproved()).toBe(false);
    expect(contractTerms(PAYPAL_LIVE_TERMS_VERSION).status).toBe("draft");
    vi.stubEnv("PAYPAL_LIVE_TERMS_APPROVED_VERSION",PAYPAL_LIVE_TERMS_VERSION);
    expect(paypalLiveTermsApproved()).toBe(true);
    expect(contractTerms(PAYPAL_LIVE_TERMS_VERSION).status).toBe("approved");
    expect(contractTerms(PAYPAL_TERMS_VERSION).status).toBe("draft");
  });
  it("never redirects live buyers to sandbox and vice versa",()=>{
    const order={id:"test",status:"CREATED",purchase_units:[],links:[{rel:"approve",href:"https://www.sandbox.paypal.com/checkoutnow?token=test"}]};
    expect(()=>approvalUrl(order,"live")).toThrow();
    expect(approvalUrl(order,"sandbox")).toContain("sandbox.paypal.com");
    expect(()=>approvalUrl({...order,links:[{rel:"approve",href:"https://www.paypal.com/checkoutnow?token=test"}]},"sandbox")).toThrow();
  });
});
