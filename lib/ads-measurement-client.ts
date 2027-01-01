/** A separate, session-only choice. Neither GA statistics nor promotional-email consent grants this permission. */
const KEY = "proemios-ads-measurement-v1";
const VERSION = "proemios-ads-2026-12-v1";
type Choice = { allowed: boolean; acceptedAt: string; oppref?: string };

function privacySignal(): boolean {
  return typeof navigator === "undefined" || navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}
function validRef(value: string | null | undefined): value is string {
  return typeof value === "string" && /^[A-Za-z0-9._~+/=-]{1,512}$/.test(value);
}
export function currentAdsClick(): string | null {
  if (privacySignal()) return null;
  try { const ref = new URL(window.location.href).searchParams.get("oppref"); return validRef(ref) ? ref : null; } catch { return null; }
}
export function readAdsChoice(): Choice | null {
  if (privacySignal()) return null;
  try {
    const choice = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Choice | null;
    if (!choice || typeof choice.allowed !== "boolean" || typeof choice.acceptedAt !== "string") return null;
    const at = Date.parse(choice.acceptedAt);
    return Number.isFinite(at) && at <= Date.now() && Date.now() - at <= 86400_000 ? choice : null;
  } catch { return null; }
}
export function setAdsChoice(allowed: boolean): void {
  try {
    const ref = allowed ? currentAdsClick() : null;
    sessionStorage.setItem(KEY, JSON.stringify({ allowed: allowed && !privacySignal(), acceptedAt: new Date().toISOString(), ...(ref ? { oppref: ref } : {}) }));
  } catch { /* Deny if the preference cannot be retained. */ }
}
export function captureConsentedAdsClick(): void {
  const choice = readAdsChoice(), ref = currentAdsClick();
  if (!choice?.allowed || !ref) return;
  try { sessionStorage.setItem(KEY, JSON.stringify({ ...choice, oppref: ref })); } catch { /* No attribution. */ }
}
export function readAdsMeasurementGrant() {
  captureConsentedAdsClick();
  const choice = readAdsChoice();
  return choice?.allowed && validRef(choice.oppref) ? { version: VERSION, acceptedAt: choice.acceptedAt, oppref: choice.oppref } : undefined;
}
