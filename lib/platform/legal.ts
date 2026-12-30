import { createHash } from "node:crypto";
import { getDb } from "@/db";
import { legalAcceptances } from "@/db/platform-schema";
import { contractTerms, PAYPAL_TERMS_VERSION, PAYPAL_LIVE_TERMS_LEGACY_VERSION, PAYPAL_LIVE_TERMS_VERSION } from "@/config/contract-terms";
import { publishedVersion, purchaseDocuments, REGISTRATION_DOCUMENTS } from "@/lib/legal/registry";

type Db = Pick<ReturnType<typeof getDb>, "insert">;

/** Testo e impronta delle condizioni in vigore: la stessa copia che finisce nel contratto. */
export function termsSnapshot(version?:string) {
  const terms = contractTerms(version);
  const text = terms.sections.map((s) => `${s.title}\n${s.paragraphs.join("\n")}`).join("\n\n");
  return { ...terms, text, hash: createHash("sha256").update(text).digest("hex") };
}
// Solo le condizioni hanno un testo versionato nel codice; per gli altri documenti vale la versione.
const hashOf = (id: string, version:string) => (id === "condizioni-generali" ? termsSnapshot(version).hash : null);

async function record(db: Db, userId: string, context: "registration" | "purchase", docs: Array<{ id: string; version: string }>, contractId: string | null = null) {
  if (!docs.length) return;
  await db
    .insert(legalAcceptances)
    .values(docs.map((d) => ({ eventKey: `${context}:${userId}:${d.id}@${d.version}:${contractId ?? "-"}`, userId, documentId: d.id, version: d.version, hash: hashOf(d.id,d.version), context, contractId })))
    .onConflictDoNothing();
}
/** Alla registrazione: termini accettati e informativa presentata (una presa visione, non un consenso). */
export const recordRegistration = (userId: string, db: Db = getDb()) => record(db, userId, "registration", REGISTRATION_DOCUMENTS.map((id) => publishedVersion(id)));
/** All'acquisto, nella stessa transazione del contratto: i documenti pubblicati per i servizi scelti. */
export const recordPurchase = (db: Db, userId: string, contractId: string, services: string[], termsVersion?:string) => record(db, userId, "purchase", purchaseDocuments(services).map(d=>d.id==="condizioni-generali"&&(termsVersion === PAYPAL_TERMS_VERSION || termsVersion === PAYPAL_LIVE_TERMS_LEGACY_VERSION || termsVersion === PAYPAL_LIVE_TERMS_VERSION) ? {...d,version:termsVersion}:d), contractId);
