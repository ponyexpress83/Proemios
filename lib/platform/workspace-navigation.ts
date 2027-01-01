/** Navigation only: API authorization remains unchanged. */
export type WorkspacePersona = "ceo" | "operations" | "sales" | "other";
export function workspacePersona(roles: readonly string[]): WorkspacePersona {
  if (roles.includes("owner")) return "ceo";
  if (roles.includes("coordinator") || roles.includes("editor")) return "operations";
  if (roles.includes("seller")) return "sales";
  return "other";
}
const CEO = ["control", "work", "ceo-sales", "production", "finance", "affiliates", "ceo-settings"];
const CEO_DETAILS = ["leads", "quotes", "deals", "contacts", "pool", "ceo-margins", "team", "people", "crm-setup", "crm-settings", "settings", "approvals", "operations", "support", "notifications", "preferences"];
const OPS = ["production", "projects", "studio", "work", "tasks", "support", "notifications", "preferences"];
const SALES = ["sales-home", "leads", "quotes", "work", "deals", "contacts", "pool", "approvals", "commissions", "support", "notifications", "preferences"];
export function workspaceNavigation(persona: WorkspacePersona, permitted: readonly string[]) {
  const sidebar = (persona === "ceo" ? CEO : persona === "operations" ? OPS : persona === "sales" ? SALES : permitted.filter(t => !t.startsWith("ceo-"))).filter(t => permitted.includes(t));
  const allowed = [...new Set([...sidebar, ...(persona === "ceo" ? CEO_DETAILS.filter(t => permitted.includes(t)) : [])])];
  return { sidebar, allowed, start: sidebar[0] };
}
export function navigationGroup(persona: WorkspacePersona, tab: string) {
  if (persona !== "ceo") return tab;
  if (["leads","quotes","deals","contacts","pool"].includes(tab)) return "ceo-sales";
  if (tab === "ceo-margins") return "finance";
  if (["team","people","crm-setup","crm-settings","settings","approvals","operations","support","notifications","preferences"].includes(tab)) return "ceo-settings";
  return tab;
}

