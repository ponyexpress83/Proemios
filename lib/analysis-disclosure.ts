/** Versione congelata dell'avviso e della dichiarazione, condivisa da UI e server. */
export const ANALYSIS_DISCLOSURE_VERSION = "2026-12-28-excerpt-v1";
export function analysisRightsAccepted(form: Pick<FormData,"get">) {
  return form.get("analysisDisclosureVersion") === ANALYSIS_DISCLOSURE_VERSION && form.get("analysisRights") === "true";
}
