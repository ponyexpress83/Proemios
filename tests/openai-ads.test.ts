import { describe, it, expect } from "vitest";
import { adsMeasurementMode, buildConversionEvent, sendConfirmedConversion, validAdsGrant, ADS_MEASUREMENT_VERSION } from "../lib/platform/openai-ads";

const secret = "a".repeat(32);
const env = { VERCEL_ENV: "preview", OPENAI_ADS_CAPI_MODE: "validate", OPENAI_ADS_PIXEL_ID: "pixel_test", OPENAI_ADS_CAPI_KEY: "test_only", OPENAI_ADS_EVENT_HMAC_SECRET: secret };
const grant = () => ({ version: ADS_MEASUREMENT_VERSION, acceptedAt: new Date().toISOString(), oppref: "click_ref-test" });
const lead = () => ({ kind: "lead_created" as const, eventKey: "local-quote-test", at: Date.now() });

describe("ads measurement: fail closed", () => {
  it("only allows validation outside production and separately approved live production", () => {
    expect(adsMeasurementMode(env)).toBe("validate");
    expect(adsMeasurementMode({ ...env, OPENAI_ADS_CAPI_KEY: "" })).toBe("off");
    expect(adsMeasurementMode({ ...env, PROEMIOS_TEST_RUN: "1" })).toBe("off");
    expect(adsMeasurementMode({ ...env, VERCEL_ENV: "production" })).toBe("off");
    expect(adsMeasurementMode({ ...env, OPENAI_ADS_CAPI_MODE: "live", OPENAI_ADS_PRIVACY_APPROVED: "1" })).toBe("off");
    expect(adsMeasurementMode({ ...env, VERCEL_ENV: "production", OPENAI_ADS_CAPI_MODE: "live" })).toBe("off");
    expect(adsMeasurementMode({ ...env, VERCEL_ENV: "production", OPENAI_ADS_CAPI_MODE: "live", OPENAI_ADS_PRIVACY_APPROVED: "1" })).toBe("live");
  });
  it("rejects expired, future, malformed or missing consent", () => {
    expect(validAdsGrant(grant())).toBe(true);
    expect(validAdsGrant(null)).toBe(false);
    expect(validAdsGrant({ ...grant(), acceptedAt: new Date(Date.now() - 86401000).toISOString() })).toBe(false);
    expect(validAdsGrant({ ...grant(), acceptedAt: new Date(Date.now() + 100000).toISOString() })).toBe(false);
    expect(validAdsGrant({ ...grant(), oppref: "name@example.com" })).toBe(false);
  });
  it("constructs an opaque, deterministic lead event without customer fields", () => {
    const confirmed = lead(), consent = grant(), event = buildConversionEvent(confirmed, consent, secret)!;
    expect(event.id).toMatch(/^[a-f0-9]{64}$/);
    expect(event.id).toBe(buildConversionEvent(confirmed, consent, secret)!.id);
    expect(event.type).toBe("lead_created");
    expect(event.data).toEqual({ type: "customer_action" });
    expect(event.opt_out).toBe(true);
    expect(event.source_url).toBe("https://proemios.io/preventivo");
    expect(JSON.stringify(event)).not.toContain(confirmed.eventKey);
    expect(event).not.toHaveProperty("user");
  });
  it("accepts only positive integer minor-unit captured amounts", () => {
    const order = { kind: "order_created" as const, eventKey: "paid-order-test", at: Date.now(), capturedCents: 97600 };
    expect(buildConversionEvent(order, grant(), secret)!.data).toEqual({ type: "contents", amount: 97600, currency: "EUR" });
    for (const capturedCents of [-1, 0, 1.5, NaN]) expect(buildConversionEvent({ ...order, capturedCents }, grant(), secret)).toBeNull();
  });
  it("never sends if off or missing consent; sends validation only in preview", async () => {
    let calls = 0;
    const transport: typeof fetch = async (input, init) => {
      calls++;
      expect(String(input)).toBe("https://bzr.openai.com/v1/events?pid=pixel_test");
      expect(JSON.parse(String(init?.body)).validate_only).toBe(true);
      return new Response("{}", { status: 200 });
    };
    expect(await sendConfirmedConversion(lead(), null, env, transport)).toBe("skipped");
    expect(await sendConfirmedConversion(lead(), grant(), {}, transport)).toBe("skipped");
    expect(calls).toBe(0);
    expect(await sendConfirmedConversion(lead(), grant(), env, transport)).toBe("validated");
    expect(calls).toBe(1);
  });
});
