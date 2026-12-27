/** Commercial guidance, independent of prices, payment eligibility and contact consent. */
import type { QuoteRequestDetails, ServiceCatalog, ExtraItem } from "./service-catalog";
import type { PricingInput, QuotePackage } from "./pricing";

type Details = Pick<QuoteRequestDetails, "commercialLane" | "journey" | "budget" | "introCallRequested" | "totals">;
export function budgetCeiling(budget: Details["budget"], grossCents: number): number | undefined {
  switch (budget) {
    case "fino-500": return 50_000;
    case "500-1500": return 150_000;
    case "1500-3000": return 300_000;
    // Open-ended: a value above 3k is unknown, not an incompatible budget.
    case "oltre-3000": return grossCents <= 300_000 ? 300_000 : undefined;
    default: return undefined;
  }
}
export function commercialFollowup(details: Details): { priority: "low" | "normal" | "high"; nextAction: string; budgetCeilingCents?: number } {
  const gross = details.totals.grossCents, limit = budgetCeiling(details.budget, gross);
  const base = limit === undefined ? {} : { budgetCeilingCents: limit };
  const below = limit !== undefined && limit < gross;
  if (details.commercialLane === "strategic") return { ...base, priority: "high", nextAction: below ? "Responsabile: chiarire budget e perimetro per iscritto; valutare colloquio strategico." : "Responsabile: qualificare il progetto, poi 1–2 colloqui commerciali mirati; kickoff editoriale dopo l'incasso." };
  if (details.commercialLane === "sales" || details.journey === "consultation") {
    return { ...base, priority: !below && limit !== undefined ? "high" : "normal", nextAction: below ? "Qualificare per iscritto: verificare budget, servizio e tempi; proporre un percorso sostenibile prima di una call." : gross > 200_000 ? "Qualificare per iscritto, poi un colloquio mirato; secondo incontro solo se serve per chiudere." : "Verificare budget e tempi per iscritto; fissare un breve colloquio commerciale se utile alla conferma." };
  }
  if (details.introCallRequested) return { ...base, priority: "normal", nextAction: "Rispondere per iscritto e, se il cliente lo desidera, concordare un breve colloquio conoscitivo (10–15 minuti). Non bloccare la proposta." };
  return { ...base, priority: "low", nextAction: "Verificare fattibilità e inviare la proposta per iscritto; assistenza su richiesta. Nessuna call obbligatoria." };
}

/** Suggestions never add a service automatically and are limited to active items. */
export function suggestedExtras(catalog: ServiceCatalog, input: Pick<PricingInput, "textState" | "projectType" | "singleService" | "writingOnly" | "requestedServices">, selected?: Pick<QuotePackage, "lineItems">): ExtraItem[] {
  const included = new Set(selected?.lineItems.map(l => l.key) ?? []);
  const keys = input.textState === "solo-materiali" || input.writingOnly
    ? ["scheda-editoriale", "sinossi-quarta", "copertina-cartacea"]
    : input.singleService === "editing" || input.singleService === "proofreading"
      ? ["scheda-editoriale", "seconda-correzione", "sinossi-quarta"]
      : input.projectType === "solo-grafica" || ["cover", "layout", "epub"].includes(input.singleService ?? "")
        ? ["copertina-cartacea", "sinossi-quarta", "logo-stemma"]
        : ["sinossi-quarta", "lancio-amazon-ads", "kit-social-lancio", "scheda-editoriale", "sito-autore"];
  // Signature already includes launch materials; don't recommend a potentially overlapping sale.
  const allowed = keys.filter(k => !included.has("launchStrategy") || !["lancio-amazon-ads", "kit-social-lancio"].includes(k));
  return allowed.map(k => catalog.items.find(i => i.active && i.key === k)).filter((i): i is ExtraItem => Boolean(i)).slice(0, 3);
}
