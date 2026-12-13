import { describe, expect, it } from "vitest";
// @ts-expect-error modulo di script senza tipi
import { backupRequired, migrationPlan, MAX_WINDOW_MS } from "../scripts/migration-plan.mjs";

const now = Date.parse("2026-12-13T22:00:00Z");
const iso = (ms: number) => new Date(now + ms).toISOString();

describe("migrations during a Vercel build", () => {
  it("never migrates production unless the owner declared a short window", () => {
    expect(migrationPlan({ env: "production", now }).action).toBe("skip");
    expect(migrationPlan({ env: "production", until: iso(30 * 60_000), now })).toMatchObject({ action: "migrate", scope: "production" });
    // La finestra scade da sola: la variabile dimenticata non migra le build successive.
    expect(migrationPlan({ env: "production", until: iso(-1000), now }).action).toBe("skip");
    // Una scadenza lontana o illeggibile non apre la produzione: ferma la build.
    expect(migrationPlan({ env: "production", until: iso(MAX_WINDOW_MS + 60_000), now }).action).toBe("fail");
    expect(migrationPlan({ env: "production", until: "domani", now }).action).toBe("fail");
  });
  it("keeps refusing the preview switch in production and ignores the window in previews", () => {
    expect(migrationPlan({ env: "production", preview: "1", now }).action).toBe("fail");
    expect(migrationPlan({ env: "production", preview: "1", until: iso(60_000), now }).action).toBe("fail");
    expect(migrationPlan({ env: "preview", until: iso(60_000), now }).action).toBe("skip");
    expect(migrationPlan({ env: "preview", preview: "1", now })).toMatchObject({ action: "migrate", scope: "preview" });
    expect(migrationPlan({ env: "", preview: "1", now }).action).toBe("skip");
  });
  it("asks for the verified backup before touching a production database that already holds data", () => {
    expect(backupRequired({ scope: "production", applied: 0 })).toBe(false);
    expect(backupRequired({ scope: "production", applied: 16 })).toBe(true);
    expect(backupRequired({ scope: "production", applied: 16, backup: "  " })).toBe(true);
    expect(backupRequired({ scope: "production", applied: 16, backup: "neon: backup-2026-12-13" })).toBe(false);
    expect(backupRequired({ scope: "preview", applied: 16 })).toBe(false);
  });
});
