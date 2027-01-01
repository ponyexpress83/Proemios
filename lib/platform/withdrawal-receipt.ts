/**
 * The durable acknowledgment uses the recorded time and the declaration
 * actually provided, rather than a newly generated date on each retry.
 * All strings from this function must be escaped by the HTML renderer.
 */
export function withdrawalReceipt(input: { contractReference: string; requestedAt: Date; name: string; note?: string | null }) {
  const localDateTime = new Intl.DateTimeFormat("it-IT", {
    timeZone: "Europe/Rome", dateStyle: "long", timeStyle: "medium",
  }).format(input.requestedAt);
  return {
    reference: input.contractReference,
    submittedBy: input.name,
    localDateTime: localDateTime + " (ora italiana)",
    timestamp: input.requestedAt.toISOString(),
    declaration: "Ho esercitato il diritto di recesso dal contratto indicato.",
    note: input.note?.trim() || null,
  };
}
