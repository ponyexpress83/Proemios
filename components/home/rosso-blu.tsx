"use client";
import { useId, useState } from "react";

/**
 * Lo stesso paragrafo visto con le due matite dell'editor: il rosso della
 * correzione bozze (forma) e il blu dell'editing (ritmo, chiarezza,
 * struttura). Testo dimostrativo, dichiarato come tale nella pagina.
 */
type Mode = "originale" | "correzione" | "editing";

const MODES: { id: Mode; label: string }[] = [
  { id: "originale", label: "Originale" },
  { id: "correzione", label: "Correzione bozze" },
  { id: "editing", label: "Editing" },
];

const NOTES: Record<Mode, { tone: "rosso" | "blu" | "neutro"; text: string }[]> = {
  originale: [
    { tone: "neutro", text: "Il testo come arriva: un primo paragrafo di romanzo, con qualche refuso e molte ripetizioni." },
  ],
  correzione: [
    { tone: "rosso", text: "Tempo verbale: torno → tornò." },
    { tone: "rosso", text: "Concordanza: le case era → erano." },
    { tone: "rosso", text: "Accenti: li, cosi, perchè." },
    { tone: "neutro", text: "Ripetizioni e ritmo restano come li ha scritti l’autore." },
  ],
  editing: [
    { tone: "blu", text: "La frase centrale dice due volte la stessa cosa: una sola immagine." },
    { tone: "blu", text: "«Sempre» torna tre volte: ne resta una." },
    { tone: "blu", text: "Il ricordo d’infanzia chiude il paragrafo, più asciutto." },
    { tone: "neutro", text: "Ogni proposta si discute: decide l’autore." },
  ],
};

/**
 * Una correzione di bozze: la parola sbagliata e quella giusta, tenute insieme
 * perché la proposta di fase 5 scrive la correzione sopra la riga, come sulle
 * bozze di stampa. Nella homepage pubblica resta in linea, come prima.
 */
function Fix({ from, to }: { from: string; to: string }) {
  return (
    <span className="hp-rb__fix">
      <del>{from}</del> <ins>{to}</ins>
    </span>
  );
}

function Paragraph({ mode }: { mode: Mode }) {
  if (mode === "originale")
    return (
      <p>
        Quando torno al paese si accorse che tutto era cambiato, ma anche che tutto era rimasto uguale. Le case era sempre li, e la piazza era sempre quella piazza che conosceva cosi bene, perchè ci aveva giocato da bambino.
      </p>
    );
  if (mode === "correzione")
    return (
      <p>
        Quando <Fix from="torno" to="tornò" /> al paese si accorse che tutto era cambiato, ma anche che tutto era rimasto uguale. Le case <Fix from="era" to="erano" /> sempre <Fix from="li" to="lì" />, e la piazza era sempre quella piazza che conosceva <Fix from="cosi" to="così" /> bene, <Fix from="perchè" to="perché" /> ci aveva giocato da bambino.
      </p>
    );
  return (
    <p className="is-editing">
      Quando tornò al paese<ins>,</ins> <del>si accorse che tutto era cambiato, ma anche che tutto era rimasto uguale</del> <ins>tutto gli sembrò diverso e, insieme, identico</ins>. Le case erano <del>sempre</del> <ins>ancora</ins> lì<del>, e la piazza era sempre quella piazza che conosceva così bene, perché ci aveva giocato da bambino</del>
      <ins>; la piazza era quella dei suoi giochi di bambino</ins>.
    </p>
  );
}

export function RossoBlu() {
  const [mode, setMode] = useState<Mode>("correzione");
  const id = useId();
  return (
    <div className="hp-rb" data-mode={mode}>
      <div className="hp-rb__tabs" role="tablist" aria-label="Scegli l’intervento">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            id={`${id}-${m.id}`}
            aria-selected={mode === m.id}
            aria-controls={`${id}-panel`}
            tabIndex={mode === m.id ? 0 : -1}
            className={"hp-rb__tab hp-rb__tab--" + m.id}
            onClick={() => setMode(m.id)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              const i = MODES.findIndex((x) => x.id === mode);
              const next = MODES[(i + (e.key === "ArrowRight" ? 1 : MODES.length - 1)) % MODES.length];
              if (!next) return;
              setMode(next.id);
              document.getElementById(`${id}-${next.id}`)?.focus();
            }}
          >
            {m.label}
          </button>
        ))}
      </div>
      <div className="hp-rb__sheet" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${mode}`}>
        <div className="hp-rb__text" key={mode}>
          <Paragraph mode={mode} />
        </div>
        <ul className="hp-rb__notes" aria-label="Note a margine" key={mode + "-notes"}>
          {NOTES[mode].map((n) => (
            <li key={n.text} className={"is-" + n.tone}>
              {n.text}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
