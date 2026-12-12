export const ATTRIBUTION_COOKIE = "proemios_attribution";

export type LeadAttribution = {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  gclid?: string;
  fbclid?: string;
  landingPath?: string;
  referrer?: string;
  firstSeenAt?: string;
  /** Id della campagna dal link tracciato (parametro «pc»). */
  campaignId?: string;
};

const MAX_VALUE = 500;

function clean(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().slice(0, MAX_VALUE);
  return normalized || undefined;
}

export function sanitizeAttribution(input: unknown): LeadAttribution | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  const result: LeadAttribution = {
    utmSource: clean(raw.utmSource),
    utmMedium: clean(raw.utmMedium),
    utmCampaign: clean(raw.utmCampaign),
    utmContent: clean(raw.utmContent),
    utmTerm: clean(raw.utmTerm),
    gclid: clean(raw.gclid),
    fbclid: clean(raw.fbclid),
    landingPath: clean(raw.landingPath),
    referrer: clean(raw.referrer),
    firstSeenAt: clean(raw.firstSeenAt),
    campaignId: typeof raw.campaignId === "string" && /^[0-9a-f-]{36}$/.test(raw.campaignId) ? raw.campaignId : undefined,
  };

  return Object.values(result).some(Boolean) ? result : null;
}

export function attributionFromRequest(req: Request): LeadAttribution | null {
  const cookie = req.headers.get("cookie") ?? "";
  const encoded = cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${ATTRIBUTION_COOKIE}=`))
    ?.slice(ATTRIBUTION_COOKIE.length + 1);

  if (!encoded) return null;

  try {
    const decoded = decodeURIComponent(encoded);
    return sanitizeAttribution(JSON.parse(decoded));
  } catch {
    return null;
  }
}
