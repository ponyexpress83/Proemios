import { describe, it, expect } from "vitest";
import { allowedIn, realmFor, safeReturnPath, staffReturnPath, REALM_HOME, credentialDestination, securityPath, securityRealm } from "@/lib/platform/realms";

describe("one destination per person", () => {
  it("sends the team to its workspace, partners to theirs and authors to the author area", () => {
    expect(realmFor(["author"])).toBe("author");
    expect(realmFor([])).toBe("author");
    expect(realmFor(["affiliate"])).toBe("partner");
    expect(realmFor(["author", "affiliate"])).toBe("partner");
    for (const role of ["owner", "admin", "editor", "seller", "finance", "coordinator"]) expect(realmFor([role])).toBe("staff");
    expect(realmFor(["author", "seller"])).toBe("staff");
    expect(REALM_HOME[realmFor(["author"])]).toBe("/area-autore");
  });
  it("keeps every area to those who belong there", () => {
    expect(allowedIn(["author"], "author")).toBe(true);
    expect(allowedIn(["author"], "staff")).toBe(false);
    expect(allowedIn(["author"], "partner")).toBe(false);
    expect(allowedIn(["seller"], "staff")).toBe(true);
    expect(allowedIn(["seller"], "author")).toBe(false);
    expect(allowedIn(["affiliate"], "partner")).toBe(true);
    expect(allowedIn(["seller", "affiliate"], "partner")).toBe(true);
  });
  it("only follows internal return paths", () => {
    expect(safeReturnPath("/area-autore?preventivo=abc")).toBe("/area-autore?preventivo=abc");
    expect(safeReturnPath("/collega-preventivo?token=a-b_c")).toBe("/collega-preventivo?token=a-b_c");
    expect(safeReturnPath("https://evil.example/")).toBeNull();
    expect(safeReturnPath("//evil.example")).toBeNull();
    expect(safeReturnPath("/path\\evil")).toBeNull();
    expect(safeReturnPath("javascript:alert(1)")).toBeNull();
    expect(safeReturnPath(null)).toBeNull();
  });
});

describe("staff email links", () => {
  const id = "63edc52c-d33e-4f28-a915-bd9a514f6e3f";
  it("preserves staff resource selectors", () => {
    for (const key of ["lead", "preventivo", "progetto"]) expect(staffReturnPath(new URLSearchParams({ [key]: id }))).toBe(`/area-team?${key}=${id}`);
    expect(staffReturnPath(new URLSearchParams({ tab: "approvals" }))).toBe("/area-team?tab=approvals");
  });
  it("drops unsafe and malformed return parameters", () => {
    expect(staffReturnPath(new URLSearchParams({ lead: "https://evil.example", ritorno: "//evil.example" }))).toBe("/area-team");
    expect(staffReturnPath(new URLSearchParams({ tab: "../admin" }))).toBe("/area-team");
  });
});

describe("credential login and MFA routing", () => {
  it("goes to the requested guarded workspace, not the login page", () => {
    expect(credentialDestination("staff")).toBe("/area-team");
    expect(credentialDestination("staff", "/accesso-team?verificata=1")).toBe("/area-team");
    expect(credentialDestination("staff", "/area-team?lead=abc")).toBe("/area-team?lead=abc");
    expect(credentialDestination("staff", "/area-autore")).toBe("/area-team");
    expect(credentialDestination("partner", "/accedi")).toBe("/partner");
    expect(credentialDestination("author", "/area-autore/analisi")).toBe("/area-autore/analisi");
    expect(credentialDestination("author", "/nuova-password")).toBe("/area-autore");
    expect(credentialDestination("author", "//evil.example")).toBe("/area-autore");
  });
  it("preserves the security area without trusting arbitrary role values", () => {
    expect(securityPath("staff")).toBe("/sicurezza?area=staff");
    expect(securityPath("partner")).toBe("/sicurezza?area=partner");
    expect(securityPath("author")).toBe("/sicurezza");
    expect(securityRealm("staff")).toBe("staff");
    expect(securityRealm("partner")).toBe("partner");
    expect(securityRealm("owner")).toBe("author");
  });
});
