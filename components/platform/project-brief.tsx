"use client";

import { useEffect, useState } from "react";
import { platformApi } from "@/components/platform/workspace";

type Brief = { version: number; status: string; data: Record<string, string>; note: string | null; missing: string[]; history: Array<{ version: number; status: string; createdAt: string; note: string | null }> };
type Response = { brief: Brief; fields: Record<string, string>; contract: { service: string; packageName: string; wordCount: number; revisions: string; deliveries: string; deadlines: string; aiMode: string | null } | null; canApprove: boolean };

const STATUS: Record<string, string> = { draft: "In compilazione", submitted: "Inviato, da validare", needs_clarification: "Serve un chiarimento", approved: "Approvato", change_requested: "Modificato, da riapprovare" };
const COMMON = ["titoloProvvisorio", "genere", "obiettivo", "pianoConcordato", "pubblico", "materiali", "riferimenti", "stileTono", "voce", "intoccabili", "esigenze", "scadenze", "decisioniAperte"];

/**
 * Fascicolo del progetto, stesso componente per l'autore e per il team. Il
 * server decide chi può salvare, chiedere chiarimenti e approvare; qui si
 * mostrano solo i pulsanti coerenti con la risposta.
 */
export function ProjectBrief({ projectId, cardClass }: { projectId: string; cardClass: string }) {
  const [state, setState] = useState<Response | null>(null), [draft, setDraft] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [note, setNote] = useState(""), [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    platformApi<Response>(`projects/${projectId}/brief`).then((r) => { if (active) { setState(r); setDraft(r.brief.data); } }).catch((e) => active && setError(e.message));
    return () => { active = false; };
  }, [projectId, reload]);
  if (!state) return error ? <article className={cardClass}><h2>Fascicolo del progetto</h2><p role="alert" className="platform-error">{error}</p></article> : null;
  const { brief, fields, contract, canApprove } = state;
  async function send(action: "save" | "submit" | "clarify" | "approve") {
    setBusy(true); setError("");
    try {
      await platformApi(`projects/${projectId}/brief`, "POST", { expectedVersion: brief.version, action, ...(action === "save" || action === "submit" ? { data: draft } : {}), ...(note.trim() ? { note: note.trim() } : {}) });
      setNote(""); setReload((x) => x + 1);
    } catch (e) { setError(e instanceof Error ? e.message : "Salvataggio non riuscito."); }
    finally { setBusy(false); }
  }
  const area = (k: string) => (
    <label key={k} className="author-upload">{fields[k]}
      <textarea rows={k === "materiali" || k === "esigenze" ? 3 : 2} maxLength={4000} value={draft[k] ?? ""} onChange={(e) => setDraft((d) => ({ ...d, [k]: e.target.value }))} />
    </label>
  );
  return (
    <article className={cardClass} aria-labelledby={`brief-${projectId}`}>
      <h2 id={`brief-${projectId}`}>Fascicolo del progetto</h2>
      <p><strong>{STATUS[brief.status] ?? brief.status}</strong>{brief.version ? ` · versione ${brief.version}` : " · precompilato dal preventivo"}</p>
      {brief.note && brief.status === "needs_clarification" && <p className="platform-notice">Richiesta del team: {brief.note}</p>}
      {contract && (
        <details>
          <summary>Cosa prevede il contratto (non si modifica qui)</summary>
          <ul>
            <li>{contract.service} · {contract.packageName} · {contract.wordCount.toLocaleString("it-IT")} parole</li>
            <li>Revisioni: {contract.revisions}</li>
            <li>Consegne: {contract.deliveries}</li>
            <li>Tempi: {contract.deadlines}</li>
            {contract.aiMode && <li>Modalità di lavorazione: {contract.aiMode}</li>}
          </ul>
          <small>Una richiesta che cambia servizio, quantità, tempi o modalità è una modifica del contratto: scrivila al team, che ti propone un’integrazione.</small>
        </details>
      )}
      <p>Completa o integra il piano concordato: dopo l’invio il responsabile operativo lo valida. Non inserire dati personali di altre persone se non servono al libro.</p>
      {COMMON.map(area)}
      <details>
        <summary>Indicazioni per servizio</summary>
        {Object.keys(fields).filter((k) => !COMMON.includes(k)).map(area)}
      </details>
      {brief.missing.length > 0 && <small>Per inviarlo servono: {brief.missing.map((k) => fields[k]).join(", ")}.</small>}
      {canApprove && (brief.status === "submitted" || brief.status === "change_requested") && (
        <label className="author-upload">Nota per l’autore (per chiedere un chiarimento)
          <textarea rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
      )}
      {error && <p role="alert" className="platform-error">{error}</p>}
      <div className="platform-actions">
        <button type="button" className="platform-button" disabled={busy} onClick={() => send("save")}>Salva la bozza</button>
        <button type="button" className="author-cta" disabled={busy} onClick={() => send("submit")}>Invia al team</button>
        {canApprove && (brief.status === "submitted" || brief.status === "change_requested") && <>
          <button type="button" className="platform-button" disabled={busy || !note.trim()} onClick={() => send("clarify")}>Chiedi un chiarimento</button>
          <button type="button" className="author-cta" disabled={busy} onClick={() => send("approve")}>Approva il fascicolo</button>
        </>}
      </div>
      {brief.history.length > 1 && <details><summary>Cronologia</summary><ul>{brief.history.map((h) => <li key={h.version}>Versione {h.version} · {STATUS[h.status] ?? h.status} · {new Date(h.createdAt).toLocaleString("it-IT")}</li>)}</ul></details>}
    </article>
  );
}
