/**
 * Registro dei documenti legali (Prompt 06B §2). Un solo elenco versionato:
 * cosa esiste, in che stato è, dove si legge. Si cambia solo con una
 * revisione del codice approvata dal titolare; una versione già accettata non
 * si modifica: un testo nuovo è una versione nuova (lo controlla
 * tests/legal-registry.test.ts con l'impronta delle versioni pubblicate).
 *
 * Solo i documenti `published` si mostrano come vincolanti e si registrano
 * nelle accettazioni. Le bozze stanno in docs/legale e non si pubblicano.
 */
import { termsVersion } from "@/lib/platform/config";
import { AGGIORNAMENTO_DOCUMENTI } from "@/config/legal";

export const LEGAL_STATUSES = ["draft", "in_review", "approved", "published", "retired"] as const;
export type LegalStatus = (typeof LEGAL_STATUSES)[number];
export type LegalDocument = {
  id: string;
  title: string;
  version: string;
  status: LegalStatus;
  locale: "it";
  regime: "b2c" | "b2b" | "all";
  /** Pagina pubblica (solo per i pubblicati) o bozza in docs/legale. */
  route?: string;
  draft?: string;
  /** Categorie di servizio a cui si applica; assente = tutte. */
  services?: string[];
};

export const LEGAL_DOCUMENTS: LegalDocument[] = [
  // In vigore: la pagina /termini unisce oggi uso del sito e condizioni di vendita; è il testo del contratto.
  { id: "condizioni-generali", title: "Termini di servizio e condizioni generali", version: termsVersion, status: "published", locale: "it", regime: "all", route: "/termini" },
  { id: "privacy", title: "Informativa privacy", version: AGGIORNAMENTO_DOCUMENTI, status: "published", locale: "it", regime: "all", route: "/privacy" },
  { id: "cookie", title: "Cookie policy", version: AGGIORNAMENTO_DOCUMENTI, status: "published", locale: "it", regime: "all", route: "/cookie" },
  // Bozze del 06B: da rivedere con un legale, non pubblicate.
  { id: "condizioni-generali-vendita", title: "Condizioni generali di vendita (B2C e B2B)", version: "bozza-2026-12-v1", status: "draft", locale: "it", regime: "all", draft: "docs/legale/condizioni-generali-vendita.md" },
  { id: "termini-utilizzo", title: "Termini di utilizzo del sito e dell'area autore", version: "bozza-2026-12-v1", status: "draft", locale: "it", regime: "all", draft: "docs/legale/termini-utilizzo.md" },
  { id: "riservatezza-manoscritti", title: "Riservatezza e condizioni di caricamento dei manoscritti", version: "bozza-2026-12-v1", status: "draft", locale: "it", regime: "all", draft: "docs/legale/riservatezza-manoscritti.md" },
  { id: "metodologia-editoriale", title: "Metodologia editoriale e uso dell'intelligenza artificiale", version: "bozza-2026-12-v1", status: "draft", locale: "it", regime: "all", draft: "docs/legale/metodologia-editoriale.md" },
  { id: "diritto-di-recesso", title: "Istruzioni e modulo tipo di recesso", version: "bozza-2026-12-v1", status: "draft", locale: "it", regime: "b2c", draft: "docs/legale/diritto-di-recesso.md" },
  { id: "reclami-e-assistenza", title: "Reclami e assistenza", version: "bozza-2026-12-v1", status: "draft", locale: "it", regime: "all", draft: "docs/legale/reclami-e-assistenza.md" },
  { id: "condizioni-servizio", title: "Condizioni specifiche per categoria di servizio", version: "bozza-2026-12-v1", status: "draft", locale: "it", regime: "all", draft: "docs/legale/condizioni-servizio.md" },
  { id: "incarico-individuale", title: "Modello di incarico individuale, allegato specifiche e ordine di modifica", version: "bozza-2026-12-v1", status: "draft", locale: "it", regime: "all", draft: "docs/legale/incarico-individuale.md" },
];

export function legalDocument(id: string) {
  const doc = LEGAL_DOCUMENTS.find((d) => d.id === id);
  if (!doc) throw new Error(`Documento legale sconosciuto: ${id}`);
  return doc;
}
/** La versione vincolante di un documento: solo se pubblicata. */
export function publishedVersion(id: string) {
  const doc = legalDocument(id);
  if (doc.status !== "published") throw new Error(`${id} non è pubblicato (${doc.status})`);
  return { id: doc.id, version: doc.version };
}
/** Documenti presentati alla registrazione: termini da accettare, informativa da leggere (non è un consenso). */
export const REGISTRATION_DOCUMENTS = ["condizioni-generali", "privacy"] as const;
/** Documenti presentati all'acquisto, oltre alla scheda d'ordine: i pubblicati che valgono per i servizi scelti. */
export function purchaseDocuments(services: string[]) {
  return LEGAL_DOCUMENTS.filter((d) => d.status === "published" && d.id !== "cookie" && (!d.services || d.services.some((s) => services.includes(s)))).map((d) => ({ id: d.id, version: d.version }));
}
