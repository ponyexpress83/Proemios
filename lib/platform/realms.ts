/**
 * Le tre aree della piattaforma e come si sceglie quella giusta per una
 * persona. È l'unico posto dove la mappa ruolo → area esiste: la usano il
 * middleware, i moduli di accesso, le pagine delle aree e la verifica in due
 * passaggi. Funzioni pure, usabili anche nel browser.
 */
export type Realm = "author" | "staff" | "partner";
export const REALM_HOME: Record<Realm, string> = {
  author: "/area-autore",
  staff: "/area-team",
  partner: "/partner",
};
export const REALM_LOGIN: Record<Realm, string> = {
  author: "/accedi",
  staff: "/accesso-team",
  partner: "/accesso-partner",
};
const TEAM_ROLES = ["owner", "admin", "editor", "seller", "finance", "coordinator", "marketing"];
/** Team prima di tutto, poi partner, poi autore: chi ha più ruoli va dove lavora. */
export function realmFor(roles: readonly string[]): Realm {
  if (roles.some((r) => TEAM_ROLES.includes(r))) return "staff";
  if (roles.includes("affiliate")) return "partner";
  return "author";
}
/** Può entrare in un'area chi vi appartiene; il team può aprire anche l'area partner se è affiliato. */
export function allowedIn(roles: readonly string[], realm: Realm): boolean {
  if (realm === "staff") return roles.some((r) => TEAM_ROLES.includes(r));
  if (realm === "partner") return roles.includes("affiliate");
  return realmFor(roles) === "author";
}
/** Un percorso di ritorno interno, mai un URL esterno né un protocollo. */
export function safeReturnPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  return /^\/[a-z0-9\-/]*(\?[a-zA-Z0-9=&%._-]*)?$/i.test(value) ? value : null;
}

/** Canonical staff deep links carry only a known selector, never an arbitrary redirect. */
export function staffReturnPath(params: URLSearchParams): string {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  for (const key of ["preventivo", "progetto", "lead"] as const) {
    const value = params.get(key);
    if (value && uuid.test(value)) return `/area-team?${key}=${value}`;
  }
  const tab = params.get("tab");
  return tab && /^[a-z0-9_-]{1,48}$/i.test(tab) ? `/area-team?tab=${tab}` : "/area-team";
}

/** A successful credential login must never point back to an authentication form. */
export function credentialDestination(realm: Realm, candidate?: string | null): string {
  const valid = safeReturnPath(candidate);
  const pathname = valid?.split("?")[0];
  const authPaths = ["/accedi", "/accesso-team", "/accesso-partner", "/registrati", "/recupera-accesso", "/nuova-password", "/verifica-accesso"];
  if (!valid || !pathname || authPaths.includes(pathname)) return REALM_HOME[realm];
  // For team and partner accounts, keep the target within the requested realm.
  if (realm !== "author" && pathname !== REALM_HOME[realm] && !pathname.startsWith(REALM_HOME[realm] + "/")) return REALM_HOME[realm];
  return valid;
}
export function securityPath(realm: Realm): string {
  return realm === "author" ? "/sicurezza" : "/sicurezza?area=" + realm;
}
export function securityRealm(value: unknown): Realm {
  return value === "staff" || value === "partner" ? value : "author";
}
