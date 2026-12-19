"use client";
/**
 * Parti interattive della proposta di fase 5 (/varianti/d, solo anteprima).
 *
 * - `AnteprimaPreventivo`: quattro scelte del preventivatore vero, che si
 *   portano dietro nel link (`tipo`, `stato`, `parole`, `tempi`, gli stessi
 *   parametri letti da `quotePrefill`). Nessun prezzo nel browser: lo calcola
 *   il server nel preventivatore.
 * - `AreaAutoreDemo`: schermate reali dell'area autore, con i dati
 *   dimostrativi di un progetto di prova dichiarati come tali.
 */
import { useId, useRef, useState } from "react";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import Link from "@/components/editorial/link";
import { TIPI_PROGETTO, STATI_TESTO, PRESET_PAROLE, TEMPI } from "@/components/preventivo/opzioni";

const numero = (n: number) => n.toLocaleString("it-IT", { useGrouping: "always" });

function Scelte<T extends string | number>({
  legenda,
  opzioni,
  valore,
  onScegli,
}: {
  legenda: string;
  opzioni: { valore: T; label: string }[];
  valore: T;
  onScegli: (v: T) => void;
}) {
  return (
    <fieldset className="ar-conf__gruppo">
      <legend>{legenda}</legend>
      <div className="ar-conf__scelte">
        {opzioni.map((o) => (
          <button key={String(o.valore)} type="button" aria-pressed={valore === o.valore} onClick={() => onScegli(o.valore)}>
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function AnteprimaPreventivo() {
  const tipi = TIPI_PROGETTO.filter((t) => t.valore !== "solo-grafica");
  const [tipo, setTipo] = useState(tipi[0]!.valore);
  const [stato, setStato] = useState(STATI_TESTO[1]!.valore);
  const [parole, setParole] = useState<number>(PRESET_PAROLE[1]);
  const [tempi, setTempi] = useState(TEMPI[0]!.valore);
  const soloMateriali = stato === "solo-materiali";
  const href = `/preventivo?${new URLSearchParams({ tipo, stato, parole: String(parole), tempi }).toString()}`;
  const etichetta = (lista: { valore: string; label: string }[], v: string) => lista.find((o) => o.valore === v)?.label ?? "";
  return (
    <div className="ar-conf">
      <div className="ar-conf__testa">
        <span className="ar-conf__punto" aria-hidden="true" />
        <span>Il preventivatore, in breve</span>
      </div>
      <Scelte legenda="Che libro è?" opzioni={tipi} valore={tipo} onScegli={setTipo} />
      <Scelte legenda="A che punto è il testo?" opzioni={STATI_TESTO} valore={stato} onScegli={setStato} />
      <Scelte
        legenda={soloMateriali ? "Quanto lungo sarà il libro?" : "Quanto è lungo?"}
        opzioni={PRESET_PAROLE.map((n) => ({ valore: n as number, label: `${numero(n)} parole` }))}
        valore={parole}
        onScegli={setParole}
      />
      <Scelte legenda="Tempi" opzioni={TEMPI} valore={tempi} onScegli={setTempi} />
      <div className="ar-conf__riepilogo" aria-live="polite">
        <p>
          <strong>{etichetta(tipi, tipo)}</strong> · {etichetta(STATI_TESTO, stato).toLowerCase()} · circa {numero(parole)} parole · consegna {etichetta(TEMPI, tempi).toLowerCase()}
        </p>
        <Link href={href} className="hp-btn hp-btn--primary">
          Scopri quanto costa il tuo progetto <ArrowRight size={18} aria-hidden />
        </Link>
      </div>
      <p className="ar-conf__nota">La stima la calcola il preventivatore dal listino, con queste scelte già impostate. Puoi cambiarle lì.</p>
    </div>
  );
}

const VISTE = [
  { id: "panoramica", label: "Panoramica", testo: "Appena entri, la prossima cosa da fare.", alt: "Panoramica dell’area autore: il saluto all’autrice e la prossima azione, approvare la versione 1 del capitolo 1" },
  { id: "avanzamento", label: "Avanzamento", testo: "Le otto fasi del progetto e quella in corso.", alt: "Scheda del progetto con le otto fasi, dal brief alla consegna, e la fase di revisione in corso" },
  { id: "messaggi", label: "Messaggi", testo: "Lo scambio con il tuo referente, dentro il progetto.", alt: "Messaggi fra l’autrice e il referente del progetto" },
  { id: "approvazioni", label: "Approvazioni", testo: "Ogni consegna: la approvi o chiedi una revisione.", alt: "Consegne da approvare, con i pulsanti per approvare o chiedere una revisione" },
] as const;

export function AreaAutoreDemo() {
  const [attiva, setAttiva] = useState(0);
  const id = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const vista = VISTE[attiva]!;
  return (
    <figure className="ar-demo">
      <div className="ar-demo__schede" role="tablist" aria-label="Esplora l’area autore">
        {VISTE.map((v, i) => (
          <button
            key={v.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${id}-${v.id}`}
            aria-selected={attiva === i}
            aria-controls={`${id}-pannello`}
            tabIndex={attiva === i ? 0 : -1}
            onClick={() => setAttiva(i)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              const n = (i + (e.key === "ArrowRight" ? 1 : VISTE.length - 1)) % VISTE.length;
              setAttiva(n);
              tabs.current[n]?.focus();
            }}
          >
            <span className="ar-demo__n" aria-hidden="true">0{i + 1}</span>
            <span>
              <strong>{v.label}</strong>
              <small>{v.testo}</small>
            </span>
          </button>
        ))}
      </div>
      <div className="ar-demo__schermo" role="tabpanel" id={`${id}-pannello`} aria-labelledby={`${id}-${vista.id}`}>
        <div className="ar-demo__barra" aria-hidden="true">
          <i />
          <i />
          <i />
          <span>proemios.io/area-autore</span>
        </div>
        <div className="ar-demo__immagini">
          {VISTE.map((v, i) => (
            <Image
              key={v.id}
              src={`/images/fase5/area-${v.id}.webp`}
              alt={attiva === i ? v.alt : ""}
              aria-hidden={attiva === i ? undefined : true}
              width={1600}
              height={1000}
              sizes="(max-width: 900px) 100vw, 62vw"
              className={attiva === i ? "is-attiva" : undefined}
            />
          ))}
        </div>
      </div>
      <figcaption>Area autore reale, con i dati dimostrativi di un progetto di prova («La casa sul fiume»): nessun cliente vero.</figcaption>
    </figure>
  );
}
