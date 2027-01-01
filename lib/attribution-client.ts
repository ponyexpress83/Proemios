/**
 * Attribuzione di sessione, lato browser, senza cookie: i parametri di
 * campagna della visita restano in sessionStorage e viaggiano solo con la
 * richiesta che la persona invia (preventivo, contatto). Niente identificatori
 * persistenti, niente dati personali negli URL. Solo dopo un consenso facoltativo;
 * con Do Not Track o Global Privacy Control attivo non si conserva nulla.
 *
 * Regola documentata: prima origine nota per pagina di atterraggio, referrer e
 * data della prima visita; ultima origine nota per UTM, click id e campagna.
 * Cambio di dispositivo, nuova sessione o consenso negato = origine sconosciuta.
 */
import { attributionLandingPath, attributionReferrer, sanitizeAttribution, type LeadAttribution } from "./attribution";

const KEY = "proemios-attribution-v1", VISITOR = "proemios-visitor-v1", CHOICE = "proemios-attribution-choice-v1";
const PARAMS: Record<string, keyof LeadAttribution> = { utm_source: "utmSource", utm_medium: "utmMedium", utm_campaign: "utmCampaign", utm_content: "utmContent", utm_term: "utmTerm", gclid: "gclid", fbclid: "fbclid", pc: "campaignId" };
function privacyAllows(): boolean {
  return typeof window !== "undefined" && typeof sessionStorage !== "undefined" && typeof navigator !== "undefined" && navigator.doNotTrack !== "1" && (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl !== true;
}
export function readAttributionChoice(): boolean | null {
  if (!privacyAllows()) return false;
  try {
    const preference = sessionStorage.getItem(CHOICE);
    return preference === "yes" ? true : preference === "no" ? false : null;
  } catch { return false; }
}
export function setAttributionChoice(value: boolean): void {
  if (!privacyAllows()) return;
  try {
    sessionStorage.setItem(CHOICE, value ? "yes" : "no");
    if (value) captureSessionAttribution();
    else { sessionStorage.removeItem(KEY); sessionStorage.removeItem(VISITOR); }
  } catch { /* No measurement if preferences cannot be kept. */ }
}
export function canAskAttribution(): boolean {
  if (!privacyAllows()) return false;
  try {
    const url = new URL(window.location.href);
    if (!attributionLandingPath(url.pathname)) return false;
    const external = attributionReferrer(document.referrer);
    return Object.keys(PARAMS).some((key) => url.searchParams.has(key)) || Boolean(external && external !== url.origin);
  } catch { return false; }
}
function allowed(): boolean { return readAttributionChoice() === true; }
export function captureSessionAttribution(href = typeof location !== "undefined" ? location.href : ""): void {
  if (!allowed() || !href) return;
  try {
    const url = new URL(href);
    if (!attributionLandingPath(url.pathname)) return;
    const existing = readSessionAttribution() ?? {};
    const next: LeadAttribution = { ...existing, landingPath: existing.landingPath ?? attributionLandingPath(url.pathname), referrer: existing.referrer ?? attributionReferrer(document.referrer), firstSeenAt: existing.firstSeenAt ?? new Date().toISOString() };
    let campaign = false;
    for (const [param, key] of Object.entries(PARAMS)) {
      const value = url.searchParams.get(param)?.trim();
      if (value) { next[key] = value.slice(0, 500); campaign = true; }
    }
    if (!campaign && Object.keys(existing).length) return;
    sessionStorage.setItem(KEY, JSON.stringify(sanitizeAttribution(next)));
  } catch { /* la misurazione non blocca mai la pagina */ }
}
export function readSessionAttribution(): LeadAttribution | null {
  if (!allowed()) return null;
  try { const raw = sessionStorage.getItem(KEY); return raw ? sanitizeAttribution(JSON.parse(raw)) : null; } catch { return null; }
}
/** Chiave di sessione anonima per contare passi e abbandoni del configuratore: vive quanto la scheda. */
export function sessionVisitorKey(): string | undefined {
  if (!allowed()) return undefined;
  try {
    let key = sessionStorage.getItem(VISITOR);
    if (!key) { key = crypto.randomUUID(); sessionStorage.setItem(VISITOR, key); }
    return key;
  } catch { return undefined; }
}
