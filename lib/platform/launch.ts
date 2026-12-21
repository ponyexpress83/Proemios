/**
 * Funzioni critiche accese una per una. In produzione ognuna resta spenta
 * finché non ha il suo flag a "1", anche se le chiavi dei servizi ci sono:
 * dimenticare una variabile lascia la funzione spenta, non la apre. Anteprime,
 * sviluppo e test non cambiano. Le AI hanno flag propri, validi ovunque:
 * `EDITORIAL_AI_ENABLED` (lavorazioni), `ANALYSIS_ENABLED` (analisi del
 * manoscritto), `ERNESTO_ENABLED` (assistente commerciale).
 */
export const PRODUCTION_FLAGS = {
  checkout: "CHECKOUT_ENABLED",
  manuscripts: "MANUSCRIPT_UPLOADS_ENABLED",
  contracts: "CONTRACT_ACCEPTANCE_ENABLED",
} as const;
export type ProductionFeature = keyof typeof PRODUCTION_FLAGS;

export function featureEnabled(feature: ProductionFeature): boolean {
  return process.env.VERCEL_ENV !== "production" || process.env[PRODUCTION_FLAGS[feature]] === "1";
}
export const FEATURE_OFF_MESSAGE = "Funzione non ancora attiva: per ora Proemios raccoglie richieste e preventivi, il team ti contatta per i passi successivi.";
