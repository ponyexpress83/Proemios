"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import type { Route } from "next";
import { authClient } from "@/lib/auth-client";
import { LOCALES, LOCALE_LABELS, LOCALE_PREFERENCE_KEY, parseLocale, type Locale } from "@/lib/i18n/locales";
import { authMessages, type AuthMessageKey } from "@/lib/i18n/auth";
import { REALM_HOME, REALM_LOGIN, realmFor, safeReturnPath, credentialDestination } from "@/lib/platform/realms";
type Mode = "login" | "register" | "reset" | "new-password" | "challenge";
/**
 * Accesso e registrazione. Il percorso di acquisto passa da qui: il parametro
 * `ritorno` (solo percorsi interni) conserva la proposta e il pacchetto scelti
 * attraverso registrazione, verifica dell'email e accesso. Gli autori possono
 * entrare anche con un link via email; il team sempre con password e codice.
 */
export function AuthForm({
  mode = "login",
  ready = true,
  team = false,
  realm = "author",
  token,
}: {
  mode?: Mode;
  ready?: boolean;
  team?: boolean;
  realm?: "author" | "staff" | "partner";
  token?: string;
}) {
  const [locale, setLocale] = useState<Locale>("it");
  const t = authMessages(locale);
  useEffect(() => {
    try { setLocale(parseLocale(localStorage.getItem(LOCALE_PREFERENCE_KEY))); } catch { /* no storage: default locale */ }
  }, []);
  const changeLocale = (value:string) => {
    const next = parseLocale(value);
    setLocale(next);
    try { localStorage.setItem(LOCALE_PREFERENCE_KEY,next); } catch { /* preference is optional */ }
  };
  const [error, setError] = useState<AuthMessageKey | "">(""),
    [notice, setNotice] = useState<AuthMessageKey | "">(""),
    [busy, setBusy] = useState(false),
    [backup, setBackup] = useState(false),
    [byLink, setByLink] = useState(false),
    [existing, setExisting] = useState<string | null>(null),
    [email, setEmail] = useState("");
  const [ritorno, setRitorno] = useState<string | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setRitorno(safeReturnPath(params.get("ritorno")));
    if (mode === "login" && params.get("verificata") === "1")
      setNotice(team ? "verifiedTeam" : "verifiedAuthor");
    if (team && params.get("area") === "non-autorizzata") setError("denied");
    if (mode === "login" && params.get("sessione") === "scaduta")
      setNotice("expired");
    if (mode === "login" && (params.get("error") || params.get("link") === "non-valido")) {
      if (!team) setByLink(true);
      setNotice(team ? "staffError" : "expiredLink");
    }
    if (mode === "register" && params.get("preventivo"))
      setNotice("registerQuote");
  }, [mode, team]);
  const withReturn = (path: string) => (ritorno ? `${path}${path.includes("?") ? "&" : "?"}ritorno=${encodeURIComponent(ritorno)}` : path);
  const resetPath = `/recupera-accesso${realm !== "author" ? `?area=${realm}` : ""}`;
  const loginPath = REALM_LOGIN[realm];
  async function destinationFor(): Promise<string> {
    if (ritorno) return credentialDestination(realm, ritorno);
    try {
      const response = await fetch("/api/platform/me", { credentials: "same-origin", cache: "no-store" });
      if (response.ok) {
        const body = (await response.json()) as { user?: { roles?: string[] } };
        return REALM_HOME[realmFor(body.user?.roles ?? [])];
      }
    } catch {
      /* il profilo non risponde: si cade sull'area della pagina di accesso */
    }
    return REALM_HOME[realm];
  }
  async function sendLink(address: string) {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const result = await authClient.signIn.magicLink({
        email: address,
        callbackURL: ritorno ?? REALM_HOME.author,
        errorCallbackURL: `/accedi?link=non-valido${ritorno ? `&ritorno=${encodeURIComponent(ritorno)}` : ""}`,
      });
      if (result.error) {
        setError(result.error.status === 403 ? "passwordRequired" : result.error.status === 429 ? "tooMany" : "linkFailed");
        return;
      }
      setExisting(null);
      setNotice("linkSent");
    } catch {
      setError("unavailable");
    } finally {
      setBusy(false);
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setExisting(null);
    const data = new FormData(event.currentTarget);
    const address = String(data.get("email") ?? "").trim(),
      password = String(data.get("password") ?? "");
    if (mode === "login" && byLink) return sendLink(address);
    setBusy(true);
    try {
      let result;
      if (mode === "register")
        result = await authClient.signUp.email({
          email: address,
          password,
          name: String(data.get("name")),
          privacyAccepted: data.get("privacy") === "on",
          callbackURL: `/accedi?verificata=1${ritorno ? `&ritorno=${encodeURIComponent(ritorno)}` : ""}`,
        });
      else if (mode === "reset")
        result = await authClient.requestPasswordReset({ email: address, redirectTo: realm === "author" ? "/nuova-password" : `/nuova-password?area=${realm}` });
      else if (mode === "new-password")
        result = await authClient.resetPassword({ newPassword: password, token });
      else if (mode === "challenge")
        result = backup
          ? await authClient.twoFactor.verifyBackupCode({ code: String(data.get("code")), disableSession: false })
          : await authClient.twoFactor.verifyTotp({ code: String(data.get("code")), trustDevice: false });
      // Better Auth redirects automatically when callbackURL is present. Point it at the guarded destination, not back at the sign-in form.
      else result = await authClient.signIn.email({ email: address, password, rememberMe: !team, callbackURL: credentialDestination(realm, ritorno) });
      if (result.error) {
        if (mode === "register" && /ALREADY_EXISTS/i.test(result.error.code ?? "")) {
          setExisting(address);
          setNotice("existing");
          return;
        }
        setError(
          mode === "login"
            ? result.error.code === "EMAIL_NOT_VERIFIED" ? "checkEmail" : "loginFailed"
            : mode === "challenge"
              ? "codeFailed"
              : "operationFailed",
        );
        return;
      }
      if (mode === "register")
        setNotice("registrationSent");
      else if (mode === "reset")
        setNotice("resetSent");
      else if (mode === "new-password") setNotice("passwordUpdated");
      else if (mode === "challenge") window.location.assign(await destinationFor());
      else if ("twoFactorRedirect" in (result.data ?? {}))
        window.location.assign(`/verifica-accesso?area=${realm}${ritorno ? `&ritorno=${encodeURIComponent(ritorno)}` : ""}`);
      else window.location.assign(await destinationFor());
    } catch {
      setError("unavailable");
    } finally {
      setBusy(false);
    }
  }
  const title = {
    login: realm === "partner" ? t.loginPartner : team ? t.loginStaff : t.loginAuthor,
    register: t.register,
    reset: t.reset,
    "new-password": t.newPassword,
    challenge: t.challenge,
  }[mode];
  const showPassword = ["register", "new-password"].includes(mode) || (mode === "login" && !byLink);
  return (
    <section className="platform-auth" lang={locale}>
      <label style={{display:"flex",alignItems:"center",justifyContent:"flex-end",gap:"0.5rem",fontSize:"0.9rem",marginBottom:"1.25rem"}}>
        <span>{t.language}</span>
        <select value={locale} onChange={(e)=>changeLocale(e.target.value)} aria-label={t.language} style={{padding:"0.45rem 0.6rem",border:"1px solid currentColor",background:"transparent",borderRadius:"0.3rem"}}>
          {LOCALES.map(lang => <option key={lang} value={lang} lang={lang}>{LOCALE_LABELS[lang]}</option>)}
        </select>
      </label>
      <p className="platform-eyebrow">PROEMIOS / {realm === "partner" ? "PARTNER" : team ? "TEAM" : t.writer}</p>
      <h1>{title}</h1>
      <p>
        {mode === "challenge"
          ? t.challengeBody
          : team
            ? t.teamBody
            : ritorno
              ? t.returnBody
              : t.writerBody}
      </p>
      {!ready ? (
        <div className="platform-notice" role="status">
          {t.starting} <Link href="/contatti">{t.contact}</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="platform-form" aria-busy={busy}>
          {mode === "login" && !team ? (
            <div className="platform-segmented" role="group" aria-label={t.signInMethod}>
              <button type="button" aria-pressed={!byLink} onClick={() => { setByLink(false); setError(""); }}>{t.withPassword}</button>
              <button type="button" aria-pressed={byLink} onClick={() => { setByLink(true); setError(""); }}>{t.withLink}</button>
            </div>
          ) : null}
          {mode === "register" ? (
            <label>
              {t.name}
              <input name="name" autoComplete="name" required minLength={2} maxLength={200} />
            </label>
          ) : null}
          {["login", "register", "reset"].includes(mode) ? (
            <label>
              {t.email}
              <input type="email" name="email" autoComplete="email" required maxLength={320} value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
          ) : null}
          {showPassword ? (
            <label>
              {t.password}
              <input
                type="password"
                name="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                minLength={mode === "login" ? 1 : 12}
                maxLength={128}
                required
              />
              {mode !== "login" ? <small>{t.minPassword}</small> : null}
            </label>
          ) : null}
          {mode === "login" && byLink ? <small>{t.oneTimeLink}</small> : null}
          {mode === "challenge" ? (
            <>
              <label>
                {backup ? t.recoveryCode : t.verificationCode}
                <input name="code" autoComplete="one-time-code" inputMode={backup ? "text" : "numeric"} required minLength={6} maxLength={64} />
              </label>
              <button type="button" className="platform-text-button" onClick={() => setBackup(!backup)}>
                {backup ? t.useApp : t.useRecovery}
              </button>
            </>
          ) : null}
          {mode === "register" ? (
            <>
            <label className="platform-check">
              <input type="checkbox" name="privacy" required />
              {t.privacyBefore}<Link href="/privacy">{t.privacy}</Link>{t.termsBefore}<Link href="/termini">{t.terms}</Link>{t.termsAfter}
            </label>
            <small>{t.salesTerms}</small>
            </>
          ) : null}
          {error ? <p role="alert" className="platform-error">{t[error]}</p> : null}
          {notice ? <p role="status" className="platform-notice">{t[notice]}</p> : null}
          {existing ? (
            <div className="platform-actions">
              <button type="button" className="platform-button" disabled={busy} onClick={() => sendLink(existing)}>{t.sendAccessLink}</button>
              <Link className="platform-text-button" href={withReturn("/accedi") as Route}>{t.loginPassword}</Link>
            </div>
          ) : (
            <button className="platform-button" disabled={busy}>
              {busy
                ? t.wait
                : mode === "login"
                  ? byLink ? t.sendLink + " →" : t.signIn + " →"
                  : mode === "register"
                    ? t.createAccount + " →"
                    : mode === "challenge"
                      ? t.verify + " →"
                      : mode === "reset"
                        ? t.sendReset + " →"
                        : t.updatePassword + " →"}
            </button>
          )}
        </form>
      )}
      <div className="platform-auth-links">
        {mode === "login" ? (
          <>
            <Link href={withReturn(resetPath) as Route}>{t.forgot}</Link>
            {team ? null : <Link href={withReturn("/registrati") as Route}>{t.createWriter}</Link>}
          </>
        ) : (
          <Link href={withReturn(loginPath) as Route}>{t.back}</Link>
        )}
      </div>
    </section>
  );
}
