import { describe, expect, it } from "vitest";
import { allowedSessionPath, requiresCredentialSession } from "../lib/platform/session-policy";
describe("credential session policy", () => {
  it("allows email links only for ordinary author accounts", () => {
    const ordinary = requiresCredentialSession({ email: "author@example.test", roles: ["author"] });
    expect(ordinary).toBe(false);
    expect(allowedSessionPath(ordinary, "/magic-link/verify")).toBe(true);
  });
  it("protects the configured owner even before bootstrap", () => {
    const protectedAccount = requiresCredentialSession({ email: "Owner@example.test", ownerEmail: " owner@example.test ", roles: ["author"] });
    expect(protectedAccount).toBe(true);
    expect(allowedSessionPath(protectedAccount, "/magic-link/verify")).toBe(false);
  });
  it("rejects links and social callbacks for privileged roles", () => {
    for (const role of ["owner", "admin", "seller", "editor", "affiliate"]) {
      const protectedAccount = requiresCredentialSession({ email: "a@example.test", roles: ["author", role] });
      expect(allowedSessionPath(protectedAccount,"/magic-link/verify")).toBe(false);
      expect(allowedSessionPath(protectedAccount,"/callback/google")).toBe(false);
      expect(allowedSessionPath(protectedAccount, undefined)).toBe(false);
      expect(allowedSessionPath(protectedAccount,"/sign-in/email")).toBe(true);
      expect(allowedSessionPath(protectedAccount,"/two-factor/verify-totp")).toBe(true);
      expect(allowedSessionPath(protectedAccount,"/two-factor/verify-backup-code")).toBe(true);
    }
  });
  it("preserves MFA for authors that voluntarily enabled it", () => {
    expect(requiresCredentialSession({ email: "a@example.test", roles: ["author"], mfaEnabled: true })).toBe(true);
  });
});
