/** Riepilogo commerciale senza nuovi campi o dati dei manoscritti nel CRM. */
type Order = {
  status: string;
  amountCents: number;
  currency: string;
  paymentProvider: string;
  paypalCaptureId: string | null;
  stripePaymentIntentId: string | null;
};

export function verifiedCommercialOrder(order: Order, eventProvider: string | null, eventAmountCents: number) {
  if (order.status !== "paid" || order.currency.toLowerCase() !== "eur" ||
    !Number.isSafeInteger(order.amountCents) || order.amountCents <= 0 ||
    order.amountCents !== eventAmountCents ||
    (eventProvider !== null && order.paymentProvider !== eventProvider)) return false;
  if (order.paymentProvider === "paypal_live") return Boolean(order.paypalCaptureId?.trim());
  if (order.paymentProvider === "stripe") return Boolean(order.stripePaymentIntentId?.trim());
  return false;
}

function euro(cents: number) {
  return (cents / 100).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
}

export function confirmedPaymentStatus(amountCents: number, provider: string) {
  return `Incasso verificato · ${euro(amountCents)} · ${provider === "paypal_live" ? "PayPal" : "Stripe (storico)"}`;
}

/** Anche su HubSpot Free, il campo prossima azione mostra l'avanzamento quando
 * il campo specifico della produzione non è disponibile. */
export function compactProductionStatus(label: string | null, available: ReadonlySet<string>): Record<string, string> {
  if (!label) return {};
  if (available.has("proemios_stato_produzione")) return { proemios_stato_produzione: label };
  if (available.has("proemios_prossima_azione")) return { proemios_prossima_azione: `Produzione: ${label}` };
  return {};
}

export function sellerCommissionSummary(payouts: ReadonlyArray<{ eventKey: string; status: string; amountCents: number }>) {
  const seller = payouts.filter(p => p.eventKey.startsWith("commission:") && p.eventKey.endsWith(":seller") && p.amountCents > 0);
  if (!seller.length) return null;
  const labels: Record<string, string> = { pending: "da liquidare", held: "sospesa", paid: "liquidata" };
  return `Provvigione vendita al momento della sincronizzazione (verificare eventuali storni nel registro): ${seller.map(p => `${euro(p.amountCents)} · ${labels[p.status] ?? "da verificare"}`).join("; ")}`;
}
