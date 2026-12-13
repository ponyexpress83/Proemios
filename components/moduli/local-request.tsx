"use client";
import { useState } from "react";
import Link from "@/components/editorial/link";

/** Se il servizio non riceve richieste, non chiediamo indirizzi o recapiti. */
export function LocalRequest() {
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState("");
  return (
    <div className="local-request">
      <h2>Prepara la richiesta</h2>
      <p>
        L’invio è sospeso in questa versione. Puoi preparare un messaggio da copiare nella tua
        email. La bozza resta qui finché tieni aperta la pagina.
      </p>
      <label htmlFor="brief">Di cosa hai bisogno?</label>
      <textarea
        id="brief"
        rows={5}
        value={draft}
        maxLength={3000}
        onChange={(e) => {
          setDraft(e.target.value);
          setStatus("");
        }}
        placeholder="Vorrei un parere sull’editing di un romanzo di…"
      />
      <button
        className="button"
        disabled={!draft.trim()}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(draft);
            setStatus("Testo copiato. Puoi incollarlo nella tua email.");
          } catch {
            setStatus("Seleziona il testo e copialo con la tastiera.");
          }
        }}
      >
        Copia il messaggio
      </button>
      <p role="status">{status}</p>
      <Link href="/preventivo" className="text-link">
        Calcola la stima →
      </Link>
    </div>
  );
}
