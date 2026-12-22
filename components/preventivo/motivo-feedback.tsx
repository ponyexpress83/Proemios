"use client";
import { useState } from "react";

const MOTIVI: Array<[string, string]> = [
  ["prezzo", "Il prezzo supera il mio budget"],
  ["non_pronto", "Il testo non è ancora pronto"],
  ["servizio_incerto", "Non sono sicuro del servizio adatto"],
  ["rate", "Preferirei pagare a rate"],
  ["altre_proposte", "Sto valutando altre proposte"],
  ["informazioni", "Mi servono più informazioni"],
  ["altro", "Altro"],
];

/**
 * Domanda facoltativa e chiusa per default: niente popup, niente insistenza.
 * La risposta arriva al venditore come dato da valutare; non genera sconti
 * automatici né cambia il prezzo.
 */
export function MotivoFeedback({ quoteId, demo = false }: { quoteId: string; demo?: boolean }) {
  const [motivo, setMotivo] = useState("");
  const [nota, setNota] = useState("");
  const [inviato, setInviato] = useState(false);
  const [errore, setErrore] = useState("");
  async function invia(e: React.FormEvent) {
    e.preventDefault();
    if (!motivo) return;
    setErrore("");
    if (demo) { setInviato(true); return; }
    try {
      const r = await fetch("/api/preventivo/motivo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ quoteId, reason: motivo, ...(nota.trim() ? { note: nota.trim() } : {}) }) });
      if (!r.ok) throw new Error((await r.json()).errore ?? "Non siamo riusciti a registrare la risposta.");
      setInviato(true);
    } catch (err) { setErrore(err instanceof Error ? err.message : "Errore."); }
  }
  return (
    <details className="rounded-scheda border-filetto mt-8 border p-5">
      <summary className="cursor-pointer text-sm font-medium">Possiamo trovare una soluzione più adatta al tuo progetto?</summary>
      {inviato ? (
        <p className="prosa text-stampa mt-3 text-sm" role="status">Grazie: il team ne terrà conto. Se ci hai lasciato un recapito per essere ricontattato, ti scriviamo noi.</p>
      ) : (
        <form onSubmit={invia} className="mt-4 space-y-3">
          <p className="text-stampa text-sm">Facoltativo. Ci aiuta a proporti qualcosa di più adatto.</p>
          <fieldset className="space-y-1.5">
            <legend className="sr-only">Motivo</legend>
            {MOTIVI.map(([k, l]) => (
              <label key={k} className="flex min-h-11 items-center gap-3 text-sm"><input type="radio" name="motivo" value={k} checked={motivo === k} onChange={() => setMotivo(k)} className="accent-alloro" />{l}</label>
            ))}
          </fieldset>
          <label className="block text-sm">Vuoi aggiungere qualcosa? (facoltativo)
            <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={300} className="border-filetto-forte mt-1 block w-full rounded-md border bg-transparent px-3 py-2" />
          </label>
          <p className="text-stampa text-xs">Non scrivere qui parti del testo o dati personali.</p>
          {errore && <p className="text-esito-critico text-sm" role="alert">{errore}</p>}
          <button type="submit" disabled={!motivo} className="garbo rounded-campo border-filetto border px-4 py-2 text-sm">Invia la risposta</button>
        </form>
      )}
    </details>
  );
}
