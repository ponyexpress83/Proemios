import { createHmac } from "node:crypto";

/** Server-to-server only. No Pixel SDK, advanced matching or customer data. */
export const ADS_MEASUREMENT_VERSION = "proemios-ads-2026-12-v1";
export type AdsGrant = { version: string; acceptedAt: string; oppref: string };
export type AdsMode = "off" | "validate" | "live";
type Environment = Record<string, string | undefined>;
export function adsMeasurementMode(env: Environment = process.env): AdsMode {
  if (env.PROEMIOS_TEST_RUN === "1" || !env.OPENAI_ADS_CAPI_KEY || !/^[A-Za-z0-9_-]{1,128}$/.test(env.OPENAI_ADS_PIXEL_ID ?? "") || (env.OPENAI_ADS_EVENT_HMAC_SECRET?.length ?? 0) < 32) return "off";
  if (env.VERCEL_ENV !== "production" && env.OPENAI_ADS_CAPI_MODE === "validate") return "validate";
  if (env.VERCEL_ENV === "production" && env.OPENAI_ADS_CAPI_MODE === "live" && env.OPENAI_ADS_PRIVACY_APPROVED === "1") return "live";
  return "off";
}
/** Reject arbitrary URLs, form content and malformed attribution values. Preserve valid click IDs byte-for-byte. */
export function validOppref(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9._~+/=-]{1,512}$/.test(value);
}
export function validAdsGrant(value: unknown, now = Date.now()): value is AdsGrant {
  if (!value || typeof value !== "object") return false;
  const grant = value as Partial<AdsGrant>;
  if (grant.version !== ADS_MEASUREMENT_VERSION || !validOppref(grant.oppref) || typeof grant.acceptedAt !== "string") return false;
  const at = Date.parse(grant.acceptedAt);
  return Number.isFinite(at) && at <= now && now - at <= 86400_000;
}
type ConfirmedOutcome = { kind: "lead_created"; eventKey: string; at: number } | { kind: "order_created"; eventKey: string; at: number; capturedCents: number };

/** Inputs are selected by a confirmed backend action, not forwarded browser payloads. */
export function buildConversionEvent(outcome: ConfirmedOutcome, grant: unknown, secret: string, now = Date.now()) {
  if (secret.length < 32 || !validAdsGrant(grant, now) || !/^[a-zA-Z0-9:_-]{1,120}$/.test(outcome.eventKey) || !Number.isSafeInteger(outcome.at) || outcome.at > now + 60_000 || now - outcome.at > 7 * 86400_000) return null;
  if (outcome.kind === "order_created" && (!Number.isSafeInteger(outcome.capturedCents) || outcome.capturedCents <= 0)) return null;
  return {
    id: createHmac("sha256", secret).update(`${outcome.kind}:${outcome.eventKey}`).digest("hex"),
    type: outcome.kind,
    timestamp_ms: outcome.at,
    oppref: grant.oppref,
    source_url: outcome.kind === "lead_created" ? "https://proemios.io/preventivo" : "https://proemios.io/area-autore",
    action_source: "web" as const,
    opt_out: true,
    data: outcome.kind === "lead_created" ? { type: "customer_action" as const } : { type: "contents" as const, amount: outcome.capturedCents, currency: "EUR" as const },
  };
}

/** Never log the payload, API key, click ID, internal identifiers or response body. */
export async function sendConfirmedConversion(outcome: ConfirmedOutcome, grant: unknown, env: Environment = process.env, transport: typeof fetch = fetch): Promise<"skipped" | "validated" | "sent" | "failed"> {
  const mode = adsMeasurementMode(env);
  if (mode === "off") return "skipped";
  const event = buildConversionEvent(outcome, grant, env.OPENAI_ADS_EVENT_HMAC_SECRET!);
  if (!event) return "skipped";
  try {
    const url = new URL("https://bzr.openai.com/v1/events");
    url.searchParams.set("pid", env.OPENAI_ADS_PIXEL_ID!);
    const response = await transport(url, {
      method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8_000),
      headers: { authorization: `Bearer ${env.OPENAI_ADS_CAPI_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ validate_only: mode === "validate", events: [event] }),
    });
    if (!response.ok) { console.warn("openai-ads.capi.failed", response.status); return "failed"; }
    return mode === "validate" ? "validated" : "sent";
  } catch { console.warn("openai-ads.capi.unavailable"); return "failed"; }
}
