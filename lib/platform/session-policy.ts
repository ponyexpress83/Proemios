/**
 * Privileged accounts must use credential sign-in and the verified 2FA flow.
 * Keep the configured owner in this rule before the initial role assignment.
 */
export function requiresCredentialSession(input: { email: string; roles: readonly string[]; ownerEmail?: string | null; mfaEnabled?: boolean | null }): boolean {
  const owner = input.ownerEmail?.trim().toLowerCase();
  return Boolean(input.mfaEnabled || (owner && input.email.trim().toLowerCase() === owner) || input.roles.some(role => role !== "author"));
}

// The two-factor plugin handles the credential challenge and replaces its
// temporary credential session upon successful verification.
const CREDENTIAL_SESSION_PATHS = new Set([
  "/sign-in/email",
  "/two-factor/verify-totp",
  "/two-factor/verify-otp",
  "/two-factor/verify-backup-code",
]);
export function allowedSessionPath(privileged: boolean, path: string | null | undefined): boolean {
  return !privileged || (typeof path === "string" && CREDENTIAL_SESSION_PATHS.has(path));
}
