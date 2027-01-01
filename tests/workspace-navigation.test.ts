import { describe, expect, it } from "vitest";
import { workspacePersona, workspaceNavigation, navigationGroup } from "../lib/platform/workspace-navigation";
const tabs = ["overview","control","work","ceo-sales","production","finance","affiliates","ceo-settings","projects","studio","sales-home","commissions","operations","notifications","preferences","leads","quotes","ceo-margins"];
describe("role-specific workspace navigation", () => {
  it("uses the owner workspace even with an additional author role", () => {
    const p = workspacePersona(["author","owner"]);
    const nav = workspaceNavigation(p,tabs);
    expect(nav.start).toBe("control");
    expect(nav.sidebar).toEqual(["control","work","ceo-sales","production","finance","affiliates","ceo-settings"]);
    expect(nav.allowed).not.toContain("sales-home");
    expect(nav.allowed).not.toContain("projects");
    expect(nav.allowed).not.toContain("studio");
    expect(nav.allowed).not.toContain("commissions");
    expect(navigationGroup(p,"operations")).toBe("ceo-settings");
    expect(navigationGroup(p,"ceo-margins")).toBe("finance");
  });
  it("makes production the editor and coordinator default", () => {
    for (const role of ["editor","coordinator"]) {
      const nav = workspaceNavigation(workspacePersona([role]),tabs);
      expect(nav.start).toBe("production");
      expect(nav.allowed).toContain("studio");
      expect(nav.allowed).not.toContain("finance");
      expect(nav.allowed).not.toContain("sales-home");
    }
  });
  it("keeps a seller focused on leads, offers, and assigned work", () => {
    const nav = workspaceNavigation(workspacePersona(["seller"]),tabs);
    expect(nav.start).toBe("sales-home");
    expect(nav.allowed).toContain("quotes");
    expect(nav.allowed).toContain("leads");
    expect(nav.allowed).not.toContain("studio");
    expect(nav.allowed).not.toContain("finance");
  });
  it("never adds tabs not already permitted", () => {
    expect(workspaceNavigation("ceo",["notifications"]).allowed).toEqual(["notifications"]);
    expect(workspaceNavigation("operations",["projects","work"]).start).toBe("projects");
    expect(workspaceNavigation("sales",["quotes","work"]).start).toBe("quotes");
  });
  it("keeps CEO-only routes out of other roles", () => {
    expect(workspaceNavigation("other",tabs).allowed.some(t=>t.startsWith("ceo-"))).toBe(false);
  });
});
