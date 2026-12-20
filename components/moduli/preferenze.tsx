"use client";
import { useEffect, useState } from "react";
import { Bottone } from "@/components/ui/bottone";
import { Consenso } from "@/components/ui/campi";
import { CONSENT_TEXTS } from "@/config/consent-texts";

type Vista = { marketingEmail: boolean; marketingWhatsapp: boolean; callbackPhone: boolean; opposed: boolean; doNotContact: boolean; hasPhone: boolean; emailHint: string };

/** Preferenze di contatto dal link firmato: scelte libere, salvate per tutte le richieste della stessa persona. */
export function Preferenze({ token }: { token: string }) {
  const [vista, setVista] = useState<Vista | null>(null);
  const [bozza, setBozza] = useState({ marketingEmail: false, marketingWhatsapp: false, callbackPhone: false });
  const [errore, setErrore] = useState("");
  const [esito, setEsito] = useState("");
  const [invio, setInvio] = useState(false);
  useEffect(() => {
    if (!token) { setErrore("Link non valido o scaduto. Scrivici e provvediamo noi."); return; }
    fetch(`/api/consensi/preferenze?t=${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.errore ?? "Link non valido."); return d as Vista; })
      .then((d) => { setVista(d); setBozza({ marketingEmail: d.marketingEmail, marketingWhatsapp: d.marketingWhatsapp, callbackPhone: d.callbackPhone }); })
      .catch((e: Error) => setErrore(e.message));
  }, [token]);
  async function salva(action: "save" | "oppose" | "stop") {
    setInvio(true); setErrore(""); setEsito("");
    try {
      const r = await fetch("/api/consensi/preferenze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t: token, action, ...(action === "save" ? bozza : {}) }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.errore ?? "Non siamo riusciti a salvare.");
      setVista(d); setBozza({ marketingEmail: d.marketingEmail, marketingWhatsapp: d.marketingWhatsapp, callbackPhone: d.callbackPhone });
      setEsito(action === "stop" ? "Fatto: non ti contatteremo più, nemmeno sulle richieste aperte. Restano solo le comunicazioni dovute per legge o per un contratto in corso." : action === "oppose" ? "Fatto: opposizione registrata. Non riceverai comunicazioni promozionali su nessun canale." : "Preferenze salvate.");
    } catch (e) { setErrore(e instanceof Error ? e.message : "Errore."); }
    finally { setInvio(false); }
  }
  if (errore && !vista) return <p className="prosa" role="alert">{errore}</p>;
  if (!vista) return <p className="prosa">Caricamento…</p>;
  return (
    <div className="space-y-6">
      <p className="prosa text-stampa">Preferenze per {vista.emailHint}. Valgono per tutte le tue richieste a Proemios e puoi cambiarle quando vuoi.</p>
      {vista.doNotContact && <p className="rounded-scheda border p-4 text-sm">Hai chiesto di non essere più contattato. Se cambi idea, scegli qui sotto cosa ricevere.</p>}
      <div className="space-y-2">
        <Consenso id="pf-mkt-email" name="marketingEmail" checked={bozza.marketingEmail} onChange={(v) => setBozza({ ...bozza, marketingEmail: v })}>{CONSENT_TEXTS.marketingEmail}</Consenso>
        {vista.hasPhone && <Consenso id="pf-mkt-wa" name="marketingWhatsapp" checked={bozza.marketingWhatsapp} onChange={(v) => setBozza({ ...bozza, marketingWhatsapp: v })}>{CONSENT_TEXTS.marketingWhatsapp}</Consenso>}
        {vista.hasPhone && <Consenso id="pf-call" name="callbackPhone" checked={bozza.callbackPhone} onChange={(v) => setBozza({ ...bozza, callbackPhone: v })}>{CONSENT_TEXTS.ricontattoTelefono}</Consenso>}
      </div>
      <Bottone onClick={() => salva("save")} disabled={invio}>Salva le preferenze</Bottone>
      <div className="border-filetto space-y-3 border-t pt-6">
        <p className="text-sm">Altre scelte</p>
        <div className="flex flex-wrap gap-3">
          <Bottone variante="secondario" onClick={() => salva("oppose")} disabled={invio}>Mi oppongo a ogni comunicazione promozionale</Bottone>
          <Bottone variante="secondario" onClick={() => salva("stop")} disabled={invio}>Non contattatemi più</Bottone>
        </div>
        <p className="text-stampa text-xs">Per cancellare i tuoi dati o riceverne una copia scrivi all&rsquo;indirizzo indicato nell&rsquo;informativa privacy.</p>
      </div>
      {esito && <p className="text-esito-positivo text-sm" role="status">{esito}</p>}
      {errore && <p className="text-esito-critico text-sm" role="alert">{errore}</p>}
    </div>
  );
}
