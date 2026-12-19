"use client";
import Link from "next/link";
import type { Route } from "next";
import { Consenso } from "@/components/ui/campi";
import { CONSENT_TEXTS } from "@/config/consent-texts";

export type CanalePreferito = "email" | "telefono" | "whatsapp";
export type SceltaContatto = { canale: CanalePreferito; marketingEmail: boolean; marketingWhatsapp: boolean };
export const sceltaIniziale: SceltaContatto = { canale: "email", marketingEmail: false, marketingWhatsapp: false };

/**
 * Scelte di contatto dei moduli pubblici. La richiesta non dipende da nessuna
 * casella: il servizio si riceve anche senza consensi promozionali.
 * - canale preferito per la risposta (relativo alla richiesta, non marketing);
 * - comunicazioni promozionali per email e, solo con un telefono, su WhatsApp:
 *   due scelte separate, mai preselezionate.
 */
export function ScelteContatto({ id, valore, onChange, haTelefono, tono = "carta" }: { id: string; valore: SceltaContatto; onChange: (v: SceltaContatto) => void; haTelefono: boolean; tono?: "carta" | "notte" }) {
  const canali: Array<{ key: CanalePreferito; label: string; serveTelefono: boolean }> = [
    { key: "email", label: "Email", serveTelefono: false },
    { key: "telefono", label: "Telefonata", serveTelefono: true },
    { key: "whatsapp", label: "WhatsApp", serveTelefono: true },
  ];
  const testo = tono === "notte" ? "text-carta/75" : "text-stampa";
  return (
    <div className="space-y-3">
      <fieldset>
        <legend className={`text-sm font-medium ${tono === "notte" ? "text-carta" : "text-inchiostro"}`}>Come preferisci che ti rispondiamo?</legend>
        <div className="mt-2 flex flex-wrap gap-2" role="radiogroup">
          {canali.map((c) => {
            const disabled = c.serveTelefono && !haTelefono;
            return (
              <label key={c.key} htmlFor={`${id}-canale-${c.key}`} className={`scelta-canale inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm ${disabled ? "cursor-not-allowed opacity-50" : ""} ${valore.canale === c.key ? "border-inchiostro" : "border-filetto-forte"} ${testo}`}>
                <input id={`${id}-canale-${c.key}`} type="radio" name={`${id}-canale`} value={c.key} checked={valore.canale === c.key} disabled={disabled} onChange={() => onChange({ ...valore, canale: c.key })} className="accent-alloro" />
                {c.label}
              </label>
            );
          })}
        </div>
        {!haTelefono && <p className={`mt-1.5 text-xs ${testo}`}>Per telefonata o WhatsApp indica un numero.</p>}
      </fieldset>
      <p className={`text-sm leading-relaxed ${testo}`}>
        {CONSENT_TEXTS.informativaRichiesta}{" "}
        <Link href={"/privacy" as Route} className="underline">Informativa privacy</Link>.
      </p>
      <Consenso id={`${id}-mkt-email`} name="marketingEmail" checked={valore.marketingEmail} onChange={(v) => onChange({ ...valore, marketingEmail: v })} tono={tono}>
        {CONSENT_TEXTS.marketingEmail}
      </Consenso>
      {haTelefono && (
        <Consenso id={`${id}-mkt-wa`} name="marketingWhatsapp" checked={valore.marketingWhatsapp} onChange={(v) => onChange({ ...valore, marketingWhatsapp: v })} tono={tono}>
          {CONSENT_TEXTS.marketingWhatsapp}
        </Consenso>
      )}
    </div>
  );
}
/** Campi da inviare all'API: WhatsApp promozionale e canali telefonici solo con un numero. */
export function scelteDaInviare(s: SceltaContatto, haTelefono: boolean) {
  return {
    consensoMarketing: s.marketingEmail,
    marketingWhatsapp: haTelefono && s.marketingWhatsapp,
    canalePreferito: s.canale !== "email" && !haTelefono ? "email" : s.canale,
  } as const;
}
