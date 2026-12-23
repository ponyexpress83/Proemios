/**
 * Eventi di marketing verso Google Analytics 4, solo con consenso esplicito e
 * senza dati personali. Gli eventi operativi (notifiche, promemoria, pratiche)
 * non passano mai di qui; la fonte economica resta la piattaforma (ordini
 * verificati dal webhook), non gli eventi del browser.
 */
export type ConversionEvent =
  | "quote_started"
  | "estimate_viewed"
  | "package_chosen"
  | "proposal_viewed"
  | "checkout_opened"
  | "quote_generated"
  | "consultation_clicked"
  | "whatsapp_clicked"
  | "lead_submitted"
  | "manuscript_analysis_completed"
  | "purchase";
export const CONSENT_KEY = "proemios-consent-v1";
export type ConsentState = { analytics: boolean; at: string };
declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown> | IArguments>;
    gtag?: (...args: unknown[]) => void;
  }
}
export function readConsent(): ConsentState | null {
  if (typeof window === "undefined") return null;
  try { const raw = localStorage.getItem(CONSENT_KEY); return raw ? (JSON.parse(raw) as ConsentState) : null; } catch { return null; }
}
/** Nome dell'evento con cui tutti i componenti ricevono la nuova scelta, nella stessa scheda. */
export const CONSENT_EVENT = "proemios:consent";
export function writeConsent(analytics: boolean): ConsentState {
  const state = { analytics, at: new Date().toISOString() };
  try { localStorage.setItem(CONSENT_KEY, JSON.stringify(state)); } catch { /* memoria non disponibile */ }
  if (typeof window !== "undefined") {
    if (window.gtag) window.gtag("consent", "update", { analytics_storage: analytics ? "granted" : "denied" });
    const id = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID;
    if (id) (window as unknown as Record<string, unknown>)[`ga-disable-${id}`] = !analytics;
    if (!analytics) stopAnalytics();
    if (typeof window.dispatchEvent === "function" && typeof CustomEvent === "function")
      window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: state }));
  }
  return state;
}
/**
 * Revoca: uno script già caricato non si può scaricare, quindi si spegne
 * (ga-disable, impostato sopra), trackEvent non invia più nulla e si cancellano
 * i cookie _ga del dominio.
 */
function stopAnalytics() {
  if (typeof document === "undefined" || typeof location === "undefined") return;
  for (const name of document.cookie.split(";").map((c) => (c.split("=")[0] ?? "").trim()).filter((n) => n.startsWith("_ga"))) {
    const host = location.hostname;
    for (const domain of ["", host, "." + host.split(".").slice(-2).join(".")])
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? "; domain=" + domain : ""}`;
  }
}
/** Ascolta la scelta (stessa scheda e altre schede). Restituisce la funzione per smettere. */
export function onConsentChange(fn: (state: ConsentState | null) => void): () => void {
  const local = (e: Event) => fn((e as CustomEvent<ConsentState>).detail);
  const other = (e: StorageEvent) => { if (e.key === CONSENT_KEY) fn(readConsent()); };
  window.addEventListener(CONSENT_EVENT, local);
  window.addEventListener("storage", other);
  return () => { window.removeEventListener(CONSENT_EVENT, local); window.removeEventListener("storage", other); };
}
export function analyticsAllowed(): boolean {
  return typeof navigator !== "undefined" && navigator.doNotTrack !== "1" && readConsent()?.analytics === true;
}
/** Invia un evento a GA4 solo con consenso; i parametri ammessi sono numeri, booleani e stringhe brevi senza email. */
export function trackEvent(event: ConversionEvent, data: Record<string, string | number | boolean> = {}) {
  if (typeof window === "undefined" || !analyticsAllowed() || !window.gtag) return;
  const safe = Object.fromEntries(Object.entries(data).filter(([, v]) => typeof v !== "string" || (v.length <= 60 && !v.includes("@"))));
  window.gtag("event", event, safe);
}
