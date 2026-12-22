import { describe, it, expect } from "vitest";
import { ROLE_GRANTS, can, type Role } from "@/lib/platform/permissions";

const g = (r: Role) => ROLE_GRANTS[r];

describe("permessi del team interno (ADR 003)", () => {
  it("i commerciali non leggono i manoscritti né i file", () => {
    for (const r of ["seller", "marketing", "affiliate", "finance"] as Role[]) {
      expect(can(g(r), "file.read", { own: true, assigned: true }), r).toBe(false);
      expect(can(g(r), "project.read", { own: true, assigned: true }), r).toBe(false);
    }
  });
  it("editor e coordinatore vedono solo i progetti assegnati", () => {
    for (const r of ["editor", "coordinator"] as Role[]) {
      expect(can(g(r), "file.read", { assigned: true }), r).toBe(true);
      expect(can(g(r), "file.read", {}), r).toBe(false);
    }
  });
  it("l'autore vede solo ciò che è suo e non i messaggi interni", () => {
    expect(can(g("author"), "project.read", { own: true })).toBe(true);
    expect(can(g("author"), "project.read", { assigned: true })).toBe(false);
    expect(can(g("author"), "message.internal", { own: true })).toBe(false);
  });
  it("l'admin non ha finanza, rimborsi, ruoli e impostazioni senza delega", () => {
    for (const p of ["finance.read", "refund.authorize", "role.manage", "settings.manage", "integrations.manage"] as const) expect(can(g("admin"), p), p).toBe(false);
  });
  it("i rimborsi restano a quattro occhi: chi prepara non autorizza per ruolo", () => {
    expect(can(g("finance"), "refund.authorize")).toBe(false);
  });
});
