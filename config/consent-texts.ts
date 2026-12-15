import { AGGIORNAMENTO_DOCUMENTI } from "./legal";

/**
 * Testi delle scelte facoltative mostrate nei moduli pubblici, versionati.
 * Il registro dei consensi salva la versione e il testo esatto mostrato: se un
 * testo cambia, cambia anche la versione (le scelte già registrate restano
 * legate al testo che la persona ha visto).
 *
 * Proposte tecniche: la formulazione definitiva va validata da un
 * professionista (vedi docs/CONSENT_MANAGEMENT.md).
 */
export const CONSENT_TEXT_VERSION = "scelte-2026-12-v1";
/** Versione dell'informativa in vigore quando la scelta è stata fatta. */
export const NOTICE_VERSION = `informativa-${AGGIORNAMENTO_DOCUMENTI}`;

export const CONSENT_TEXTS = {
  /** Contatto relativo alla richiesta: non è marketing. */
  ricontattoTelefono: "Vorrei essere ricontattato al telefono per questa richiesta.",
  ricontattoWhatsapp: "Potete scrivermi su WhatsApp per questa richiesta.",
  /** Comunicazioni promozionali, una scelta per canale. */
  marketingEmail: "Voglio ricevere via email novità, guide e offerte di Proemios. Facoltativo, revocabile quando vuoi.",
  marketingWhatsapp: "Voglio ricevere novità e offerte anche su WhatsApp al numero indicato. Facoltativo, revocabile quando vuoi.",
  /** Nota informativa breve: non è un consenso, il trattamento serve a rispondere. */
  informativaRichiesta: "Usiamo i tuoi dati per rispondere a questa richiesta e preparare la proposta. Le scelte qui sotto sono facoltative: senza, ricevi comunque il servizio.",
} as const;
export type ConsentTextKey = keyof typeof CONSENT_TEXTS;
