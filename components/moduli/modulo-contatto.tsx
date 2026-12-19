"use client";
import { readSessionAttribution } from "@/lib/attribution-client";

import { useState } from "react";
import { Bottone } from "@/components/ui/bottone";
import { Campo, Input, AreaTesto } from "@/components/ui/campi";
import { ScelteContatto, sceltaIniziale, scelteDaInviare, type SceltaContatto } from "./scelte-contatto";
import { Filetto } from "@/components/ui/primitivi";
import { UI } from "@/config/copy";
import { consultationPriceLabel, type ConsultationCatalog, type ConsultationKind } from "@/lib/consultations";

type Stato = "compilazione" | "invio" | "inviato" | "errore";

export function ModuloContatto({
  motivo,
  quote,
  demoMode = false,
  consulenze,
  tipoConsulenza,
}: {
  motivo?: string;
  quote?: string;
  demoMode?: boolean;
  /** Con motivo «consulenza»: le voci attive del catalogo approvato (o della proposta predefinita). */
  consulenze?: ConsultationCatalog;
  tipoConsulenza?: ConsultationKind;
}) {
  const voci = consulenze?.items.filter((i) => i.active) ?? [];
  const [tipo, setTipo] = useState<ConsultationKind | undefined>(
    motivo === "consulenza" ? (voci.find((v) => v.key === tipoConsulenza)?.key ?? voci[0]?.key) : undefined,
  );
  const [stato, setStato] = useState<Stato>("compilazione");
  const [errore, setErrore] = useState("");
  const [demoResponse, setDemoResponse] = useState(demoMode);
  const [scelte, setScelte] = useState<SceltaContatto>(sceltaIniziale);
  const [telefono, setTelefono] = useState("");
  const [statoLibro, setStatoLibro] = useState<"pubblicato" | "in-uscita" | "da-pubblicare">("pubblicato");

  async function invia(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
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
          ...(motivo === "assistenza" ? { motivo: "assistenza" } : {}),
          ...(motivo === "consulenza" && tipo ? { motivo: "consulenza", consulenza: tipo } : {}),
          ...(motivo === "promozione" ? { motivo: "promozione", statoLibro } : {}),
          messaggio: `${motivo === "editor" ? "Richiesta: confronto con un editor.\n" : motivo === "assistenza" ? "Richiesta di assistenza su un progetto in corso.\n" : ""}${quote ? `Riferimento preventivo: ${quote}.\n` : ""}${String(fd.get("messaggio") ?? "")}`,
          ...scelteDaInviare(scelte, telefono.trim().length > 0),
          sito: String(fd.get("sito") ?? ""),
        }),
      });
      const dati = (await res.json()) as { errore?: string; demo?: boolean };
      if (!res.ok) throw new Error(dati.errore ?? UI.erroreGenerico);
      setDemoResponse(dati.demo === true);
      setStato("inviato");
      form.reset();
      setScelte(sceltaIniziale);
      setTelefono("");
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
          {demoResponse
            ? "Nessuna email è stata inviata e nessuna persona riceverà questa richiesta. Puoi continuare a esplorare il sito."
            : "La richiesta è disponibile al team. Puoi anche esplorare i percorsi nel configuratore di preventivo."}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={invia} className="space-y-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo id="ct-nome" label="Nome" obbligatorio>
          {(p) => <Input {...p} name="nome" required minLength={2} autoComplete="name" />}
        </Campo>
        <Campo id="ct-email" label="Email" obbligatorio>
          {(p) => <Input {...p} name="email" type="email" required autoComplete="email" />}
        </Campo>
      </div>

      {motivo === "consulenza" && voci.length > 0 && (
        <fieldset className="consult-choice">
          <legend className="font-ui text-inchiostro text-sm font-medium">Che incontro ti serve?</legend>
          {voci.map((v) => (
            <label key={v.key} className={"consult-option" + (tipo === v.key ? " is-selected" : "")}>
              <input type="radio" name="consulenza" value={v.key} checked={tipo === v.key} onChange={() => setTipo(v.key)} />
              <span>
                <strong>{v.title}</strong>
                <small>{v.who}{v.duration ? ` · ${v.duration}` : ""} · {consultationPriceLabel(v, consulenze!)}</small>
              </span>
            </label>
          ))}
        </fieldset>
      )}

      {motivo === "promozione" && (
        <fieldset className="consult-choice">
          <legend className="font-ui text-inchiostro text-sm font-medium">Il tuo libro è…</legend>
          {([
            ["pubblicato", "Già pubblicato", "In vendita, da far conoscere a più lettori"],
            ["in-uscita", "In uscita", "Pronto o quasi, vuoi preparare il lancio"],
            ["da-pubblicare", "Ancora da pubblicare", "Vuoi pensare alla promozione fin da ora"],
          ] as const).map(([v, t, d]) => (
            <label key={v} className={"consult-option" + (statoLibro === v ? " is-selected" : "")}>
              <input type="radio" name="statoLibro" value={v} checked={statoLibro === v} onChange={() => setStatoLibro(v)} />
              <span>
                <strong>{t}</strong>
                <small>{d}</small>
              </span>
            </label>
          ))}
        </fieldset>
      )}

      <Campo id="ct-tel" label="Telefono" hint="Facoltativo">
        {(p) => <Input {...p} name="telefono" type="tel" autoComplete="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} />}
      </Campo>

      <Campo
        id="ct-msg"
        label={motivo === "promozione" ? "Il tuo libro" : "Il tuo progetto"}
        hint={motivo === "promozione" ? "Titolo, genere, dove si trova (se è in vendita) e cosa vorresti ottenere." : "A che punto sei e cosa ti serve. Bastano due frasi."}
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
              motivo === "editor" ? "Vorrei parlare con un editor del mio progetto." : motivo === "consulenza" ? "Vorrei un incontro per parlare del mio libro." : ""
            }
          />
        )}
      </Campo>

      <div className="hidden" aria-hidden>
        <label htmlFor="ct-sito">Non compilare</label>
        <input id="ct-sito" name="sito" tabIndex={-1} autoComplete="off" />
      </div>

      <Filetto />

      <ScelteContatto id="ct" valore={scelte} onChange={setScelte} haTelefono={telefono.trim().length > 0} />

      {errore && (
        <p className="text-esito-critico text-sm" role="alert">
          {errore}
        </p>
      )}

      <Bottone type="submit" misura="grande" disabled={stato === "invio"}>
        {stato === "invio" ? UI.caricamento : motivo === "consulenza" ? "Richiedi la consulenza" : motivo === "promozione" ? "Richiedi una proposta di promozione" : "Invia il messaggio"}
      </Bottone>
    </form>
  );
}
