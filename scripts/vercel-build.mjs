/**
 * Build su Vercel (script `vercel-build`). Applica le migrazioni solo se
 * richiesto in modo esplicito (regola in `migration-plan.mjs`):
 *   - anteprima: VERCEL_ENV=preview e RUN_MIGRATIONS_ON_PREVIEW=1;
 *   - produzione: solo dentro la finestra dichiarata dal titolare con
 *     PRODUCTION_MIGRATION_UNTIL (data e ora ISO, al massimo due ore avanti).
 *     Fuori dalla finestra una build di produzione non migra mai. Se il
 *     database contiene già dati serve anche PRODUCTION_MIGRATION_BACKUP con il
 *     nome della copia di sicurezza verificata.
 * In anteprima va attivato solo se il database è separato da quello di
 * produzione. Le migrazioni Drizzle sono registrate e idempotenti: una seconda
 * build non ripete quelle già applicate.
 */
import { spawnSync } from "node:child_process";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { backupRequired, migrationPlan } from "./migration-plan.mjs";

const plan = migrationPlan({ env: process.env.VERCEL_ENV, preview: process.env.RUN_MIGRATIONS_ON_PREVIEW, until: process.env.PRODUCTION_MIGRATION_UNTIL });
if (plan.action === "fail") {
  console.error(plan.reason);
  process.exit(1);
}
if (plan.action === "migrate") {
  if (!process.env.DATABASE_URL) {
    console.error(`Migrazione richiesta (${plan.reason}) ma DATABASE_URL manca: nessuna migrazione applicata.`);
    process.exit(1);
  }
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 15_000 });
  await client.connect();
  try {
    const registered = async () => {
      const { rows } = await client.query("select to_regclass('drizzle.__drizzle_migrations') as t");
      if (!rows[0].t) return 0;
      return (await client.query("select count(*)::int as n from drizzle.__drizzle_migrations")).rows[0].n;
    };
    const before = await registered();
    if (backupRequired({ scope: plan.scope, applied: before, backup: process.env.PRODUCTION_MIGRATION_BACKUP })) {
      console.error("Il database di produzione contiene già dati: indica in PRODUCTION_MIGRATION_BACKUP la copia di sicurezza verificata prima di migrare.");
      process.exit(1);
    }
    await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
    console.log(`Migrazioni (${plan.reason}): ${before} registrate prima, ${await registered()} dopo.`);
  } finally {
    await client.end();
  }
} else {
  console.log(`Nessuna migrazione in questa build: ${plan.reason}.`);
}
const build = spawnSync("npx", ["next", "build"], { stdio: "inherit" });
process.exit(build.status ?? 1);
