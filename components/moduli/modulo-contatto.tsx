"use client";
import { readSessionAttribution } from "@/lib/attribution-client";

import { useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Bottone } from "@/components/ui/bottone";
import { Campo, Input, AreaTesto, Consenso } from "@/components/ui/campi";
import { Filetto } from "@/components/ui/primitivi";
import { UI } from "@/config/copy";

type Stato = "compilazione" | "invio" | "inviato" | "errore";

export function ModuloContatto({
  motivo,
  quote,
  intake = false,
  demoMode = false,
}: {
  motivo?: string;
  quote?: string;
  intake?: boolean;
  demoMode?: boolean;
}) {
  const [stato, setStato] = useState<Stato>("compilazione");
  const [reference,setReference] = useState("");
  const [errore, setErrore] = useState("");
  const [consenso, setConsenso] = useState(false);
  const [demoResponse, setDemoResponse] = useState(demoMode);
  const [marketing, setMarketing] = useState(false);

  async function invia(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!consenso) {
      setErrore(UI.consensoRichiesto);
      return;
    }
    setStato("invio");
    setErrore("");

    const form = e.currentTarget;
    const fd = new FormData(form);

    try {
      const res = await fetch("/api/contatto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(readSessionAttribution() ? { attribution: readSessionAttribution() } : {}),
          nome: String(fd.get("nome") ?? ""),
          email: String(fd.get("email") ?? ""),
          telefono: String(fd.get("telefono") ?? ""),
          messaggio: `${motivo === "editor" ? "Richiesta: confronto con un editor.\n" : ""}${quote ? `Riferimento preventivo: ${quote}.\n` : ""}${String(fd.get("messaggio") ?? "")}`,
          consensoPrivacy: consenso,
          consensoMarketing: marketing,
          sito: String(fd.get("sito") ?? ""),
        }),
      });
      const dati = (await res.json()) as { errore?: string; demo?: boolean; emailStatus?:string; requestId?:string };
      if (!res.ok) throw new Error(dati.errore ?? UI.erroreGenerico);
      if (dati.emailStatus === "disabled" && dati.requestId) setReference(dati.requestId.slice(0,8).toUpperCase());
      setDemoResponse(dati.demo === true);
      setStato("inviato");
      form.reset();
    } catch (err) {
      setStato("errore");
      setErrore(err instanceof Error ? err.message : UI.erroreGenerico);
    }
  }

  if (stato === "inviato") {
    return (
      <div className="rounded-scheda border-esito-positivo/40 bg-carta-alta border p-8">
        <p className="apparato text-esito-positivo">
          {demoResponse ? "Invio simulato" : "Messaggio ricevuto"}
        </p>
        <h3 className="font-display mt-3 text-xl font-medium">
          {demoResponse ? "Hai provato il modulo." : "Grazie per averci scritto."}
        </h3>
        <p className="prosa mt-3">
          {reference ? "Riferimento "+reference+". La richiesta è registrata in beta. Nessuna email inviata." : demoResponse
            ? "Nessuna email è stata inviata e nessuna persona riceverà questa richiesta. Puoi continuare a esplorare il sito."
            : "La richiesta è disponibile al team. Puoi anche esplorare i percorsi nel configuratore di preventivo."}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={invia} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo id="ct-nome" label="Nome" obbligatorio>
          {(p) => <Input {...p} name="nome" required minLength={2} autoComplete="name" />}
        </Campo>
        <Campo id="ct-email" label="Email" obbligatorio>
          {(p) => <Input {...p} name="email" type="email" required autoComplete="email" />}
        </Campo>
      </div>

      <Campo id="ct-tel" label="Telefono" hint="Facoltativo">
        {(p) => <Input {...p} name="telefono" type="tel" autoComplete="tel" />}
      </Campo>

      <Campo
        id="ct-msg"
        label="Il tuo progetto"
        hint="A che punto sei e cosa ti serve. Bastano due frasi."
        obbligatorio
      >
        {(p) => (
          <AreaTesto
            {...p}
            name="messaggio"
            required
            minLength={10}
            rows={5}
            defaultValue={
              motivo === "editor" ? "Vorrei parlare con un editor del mio progetto." : ""
            }
          />
        )}
      </Campo>

      <div className="hidden" aria-hidden>
        <label htmlFor="ct-sito">Non compilare</label>
        <input id="ct-sito" name="sito" tabIndex={-1} autoComplete="off" />
      </div>

      <Filetto />

      <div className="space-y-3">
        <Consenso id="ct-privacy" name="consensoPrivacy" checked={consenso} onChange={setConsenso}>
          Ho letto la{" "}
          <Link href={"/privacy" as Route} className="hover:text-alloro underline">
            privacy policy
          </Link>{" "}
          e acconsento al trattamento dei dati per essere ricontattato. *
        </Consenso>
        {!intake && <Consenso
          id="ct-marketing"
          name="consensoMarketing"
          checked={marketing}
          onChange={setMarketing}
        >
          Mandatemi anche le guide sull&rsquo;autopubblicazione. Facoltativo.
        </Consenso>}
      </div>

      {errore && (
        <p className="text-esito-critico text-sm" role="alert">
          {errore}
        </p>
      )}

      <Bottone type="submit" misura="grande" disabled={stato === "invio"}>
        {stato === "invio" ? UI.caricamento : "Invia il messaggio"}
      </Bottone>
    </form>
  );
}
