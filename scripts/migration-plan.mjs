/**
 * Decide se una build su Vercel applica le migrazioni. Funzione pura, così la
 * regola si prova senza database.
 *
 * - Anteprima: solo con `RUN_MIGRATIONS_ON_PREVIEW=1`.
 * - Produzione: mai in automatico. Si migra solo dentro una finestra dichiarata
 *   dal titolare con `PRODUCTION_MIGRATION_UNTIL` (data e ora ISO, al massimo
 *   due ore avanti): scaduta la finestra le build tornano a non migrare, anche
 *   se la variabile resta impostata. `RUN_MIGRATIONS_ON_PREVIEW` in produzione
 *   continua a bloccare la build.
 */
export const MAX_WINDOW_MS = 2 * 60 * 60 * 1000;

/**
 * @param {{ env?: string, preview?: string, until?: string, now?: number }} input
 * @returns {{ action: "migrate" | "skip" | "fail", scope?: "preview" | "production", reason: string }}
 */
export function migrationPlan({ env = "", preview = "", until = "", now = Date.now() }) {
  const wanted = preview === "1";
  const window = until.trim();
  if (env === "production") {
    if (wanted) return { action: "fail", reason: "RUN_MIGRATIONS_ON_PREVIEW è attivo in produzione: rimuovilo. In produzione si migra solo dentro una finestra dichiarata (PRODUCTION_MIGRATION_UNTIL)." };
    if (!window) return { action: "skip", reason: "produzione: nessuna finestra di migrazione dichiarata" };
    const end = Date.parse(window);
    if (Number.isNaN(end)) return { action: "fail", reason: "PRODUCTION_MIGRATION_UNTIL non è una data ISO valida: correggila o rimuovila." };
    if (end - now > MAX_WINDOW_MS) return { action: "fail", reason: "PRODUCTION_MIGRATION_UNTIL è oltre due ore da adesso: la finestra deve essere breve." };
    if (now > end) return { action: "skip", reason: `produzione: finestra di migrazione scaduta il ${new Date(end).toISOString()}` };
    return { action: "migrate", scope: "production", reason: `produzione: finestra aperta fino al ${new Date(end).toISOString()}` };
  }
  if (env === "preview") return wanted ? { action: "migrate", scope: "preview", reason: "anteprima con RUN_MIGRATIONS_ON_PREVIEW=1" } : { action: "skip", reason: "anteprima senza richiesta di migrazione" };
  return { action: "skip", reason: wanted ? `RUN_MIGRATIONS_ON_PREVIEW ignorato: ambiente «${env || "locale"}», non anteprima` : "ambiente locale" };
}

/**
 * In produzione un database che contiene già dati si migra solo se il titolare
 * indica la copia di sicurezza verificata (`PRODUCTION_MIGRATION_BACKUP`).
 * Un database nuovo, senza migrazioni registrate, non ha nulla da ripristinare.
 */
export function backupRequired({ scope, applied, backup = "" }) {
  return scope === "production" && applied > 0 && !backup.trim();
}
