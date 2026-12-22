"use client";
import { readSessionAttribution } from "@/lib/attribution-client";

import { useState } from "react";
import { Bottone } from "@/components/ui/bottone";
import { Campo, Input, AreaTesto } from "@/components/ui/campi";
import { ScelteContatto, sceltaIniziale, scelteDaInviare, type SceltaContatto } from "./scelte-contatto";
import { Filetto } from "@/components/ui/primitivi";
import { UI } from "@/config/copy";
import { consultationPriceLabel, type ConsultationCatalog, type ConsultationKind } from "@/lib/consultations";
import { CUSTOM_PROJECTS, CUSTOM_PROJECT_KINDS, type CustomProjectKind } from "@/lib/custom-projects";

type Stato = "compilazione" | "invio" | "inviato" | "errore";

export function ModuloContatto({
  motivo,
  quote,
  demoMode = false,
  consulenze,
  tipoConsulenza,
  progettoIniziale,
}: {
  motivo?: string;
  quote?: string;
  demoMode?: boolean;
  /** Con motivo «consulenza»: le voci attive del catalogo approvato (o della proposta predefinita). */
  consulenze?: ConsultationCatalog;
  tipoConsulenza?: ConsultationKind;
  /** Con motivo «progetto»: il tipo di progetto su misura da cui si parte. */
  progettoIniziale?: CustomProjectKind;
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
  const [progetto, setProgetto] = useState<CustomProjectKind>(progettoIniziale ?? "archivio");
  const [volume, setVolume] = useState<number | undefined>(undefined);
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
          ...(motivo === "progetto" ? { motivo: "progetto", progetto, ...(volume !== undefined ? { volume } : {}) } : {}),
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
        <h3 className="font-display text-inchiostro mt-3 text-xl font-medium">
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

      {motivo === "progetto" && (
        <>
          <Campo id="ct-progetto" label="Che progetto hai in mente?">
            {(p) => (
              <select {...p} className="campo-select text-inchiostro w-full rounded-campo border border-filetto-forte bg-carta-alta px-3 py-3" value={progetto} onChange={(e) => { setProgetto(e.target.value as CustomProjectKind); setVolume(undefined); }}>
                {CUSTOM_PROJECT_KINDS.map((k) => <option key={k} value={k}>{CUSTOM_PROJECTS[k].label}</option>)}
              </select>
            )}
          </Campo>
          <fieldset className="consult-choice">
            <legend className="font-ui text-inchiostro text-sm font-medium">Quanto lavoro immagini? <span className="text-stampa font-normal">Facoltativo, serve a preparare il preventivo</span></legend>
            {CUSTOM_PROJECTS[progetto].volume.map((label, i) => (
              <label key={label} className={"consult-option consult-option--compact" + (volume === i ? " is-selected" : "")}>
                <input type="radio" name="volume" value={i} checked={volume === i} onChange={() => setVolume(i)} />
                <span><strong>{label}</strong></span>
              </label>
            ))}
          </fieldset>
          <p className="glossa text-stampa pb-2">Per questi progetti non c’è un prezzo automatico: un consulente legge il tuo briefing, valuta con te tempi e fattibilità e poi ti propone un preventivo su misura, senza impegno.{CUSTOM_PROJECTS[progetto].limite ? ` ${CUSTOM_PROJECTS[progetto].limite}` : ""}</p>
        </>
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
        hint={motivo === "promozione" ? "Titolo, genere, dove si trova (se è in vendita) e cosa vorresti ottenere." : motivo === "progetto" ? CUSTOM_PROJECTS[progetto].hint : "A che punto sei e cosa ti serve. Bastano due frasi."}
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
        {stato === "invio" ? UI.caricamento : motivo === "consulenza" ? "Richiedi la consulenza" : motivo === "promozione" ? "Richiedi una proposta di promozione" : motivo === "progetto" ? "Richiedi un preventivo su misura" : "Invia il messaggio"}
      </Bottone>
    </form>
  );
}
