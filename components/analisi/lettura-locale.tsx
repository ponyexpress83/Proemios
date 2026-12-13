"use client";
import { useState } from "react";
import { ArrowRight, LockKeyhole, Printer } from "lucide-react";
import { readExcerpt } from "@/lib/reading";
import { numero } from "@/lib/format";
import Link from "@/components/editorial/link";

const example =
  "La stazione aveva ancora l’orologio fermo alle cinque. Marta scese dal treno con una valigia vuota. Di fronte alla stazione c’era la stessa edicola di vent’anni prima, con i giornali appesi a un filo e una bambina che aspettava il resto stringendo nella mano un biglietto piegato in quattro. Marta si voltò verso la stazione. L’orologio aveva ripreso a camminare.";

export function LetturaLocale() {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [report, setReport] = useState<ReturnType<typeof readExcerpt> | null>(null);
  const [full, setFull] = useState("");
  const change = (s: string) => {
    setError("");
    setReport(null);
    setFull("");
    setText(s);
  };
  const words = Number(full);
  const valid =
    Number.isInteger(words) && words >= (report?.length.words ?? 1) && words <= 2_000_000;
  return (
    <section className="reading container">
      <div className="reading-head">
        <span className="reading-kicker">Lettura gratuita · Proemios</span>
        <h1>
          Come suonano le <em>tue pagine?</em>
        </h1>
        <p>
          Scopri dove il ritmo cambia e quali parole ritornano. Puoi provare con un brano di esempio
          o incollare un estratto.
        </p>
      </div>
      <div className="reading-spread">
        <div className="reading-sheet">
          <div className="reading-tools">
            <label htmlFor="excerpt">Il tuo estratto</label>
            {text ? (
              <button onClick={() => change("")}>Cancella testo</button>
            ) : (
              <button onClick={() => change(example)}>Prova un esempio</button>
            )}
          </div>
          <textarea
            id="excerpt"
            value={text}
            placeholder="Incolla qui da 30 a 8.000 parole…"
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => change(event.target.value)}
          />
          <p className="reading-privacy">
            <LockKeyhole size={17} /> Il testo resta in questa pagina. Nessun invio al server o a
            servizi di IA.
          </p>
          {error && <p role="alert">{error}</p>}
          <button
            className="button"
            onClick={() => {
              try {
                setReport(readExcerpt(text));
                setError("");
                requestAnimationFrame(() => document.getElementById("notes-title")?.focus());
              } catch (e) {
                setError(e instanceof Error ? e.message : "Controlla il testo e riprova.");
              }
            }}
          >
            Analizza l’estratto <ArrowRight size={17} />
          </button>
        </div>
        <div className="reading-notes">
          <span className="reading-kicker">Appunti di lettura</span>
          {!report ? (
            <>
              <h2>
                Un primo sguardo al <em>ritmo.</em>
              </h2>
              <p>
                Vedrai la lunghezza del testo, la frase più lunga e le parole che compaiono almeno
                tre volte.
              </p>
              <p>
                Il conteggio è automatico. Per discutere voce, trama e personaggi puoi chiedere un
                confronto con un editor.
              </p>
            </>
          ) : (
            <>
              <h2 id="notes-title" tabIndex={-1}>
                Il brano in <em>cifre.</em>
              </h2>
              <dl>
                {[
                  [report.length.words, "parole"],
                  [report.length.chars, "battute"],
                  [report.length.cartelle, "cartelle"],
                ].map(([n, label]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{numero(Number(n))}</dd>
                  </div>
                ))}
              </dl>
              <p>
                Una cartella equivale a 1.800 battute, spazi inclusi. Gli spazi consecutivi contano
                una volta.
              </p>
              <h3>Ritmo della prosa</h3>
              <p>
                Ho individuato {report.sentences} {report.sentences === 1 ? "frase" : "frasi"}, in
                media {numero(report.average)} parole. La più lunga ne ha {report.longest.words}.
              </p>
              <blockquote>
                «{report.longest.text.slice(0, 300)}
                {report.longest.text.length > 300 ? "…" : ""}»
              </blockquote>
              <p>
                {report.longest.words > 35
                  ? "Leggila ad alta voce. Se il soggetto si perde, prova un punto dove cambia l’azione e confronta le due versioni."
                  : "Prova a leggere il passaggio ad alta voce. Nota se la pausa cade dove vuoi dare più peso alla scena."}
              </p>
              <h3>Parole che ritornano</h3>
              <p>
                {report.recurring.length
                  ? report.recurring.map(([word, n]) => word + " × " + n).join(" · ")
                  : "Nessuna parola di almeno cinque lettere ricorre tre volte."}
              </p>
              {report.recurring.length > 0 && (
                <p>
                  Controlla se le ricorrenze creano un richiamo voluto. Nomi propri e parole chiave
                  possono restare.
                </p>
              )}
              <p>
                Questi indizi riguardano solo il brano. Dialoghi e abbreviazioni possono alterare il
                conteggio delle frasi.
              </p>
              <button className="reading-print" onClick={() => window.print()}>
                <Printer size={16} /> Stampa o salva in PDF
              </button>
              <div className="reading-next">
                <label htmlFor="full-length">Quante parole ha l’opera intera?</label>
                <input
                  id="full-length"
                  type="number"
                  placeholder="Es. 50.000"
                  min={report.length.words}
                  max={2000000}
                  value={full}
                  onChange={(e) => setFull(e.target.value)}
                />
                {full && !valid && (
                  <p role="alert">
                    Indica almeno {numero(report.length.words)} parole e al massimo 2 milioni.
                  </p>
                )}
                {(!full || valid) && (
                  <Link
                    className="button"
                    href={valid ? "/preventivo?parole=" + words : "/preventivo"}
                  >
                    {valid ? "Calcola il preventivo" : "Continua senza conteggio"}{" "}
                    <ArrowRight size={17} />
                  </Link>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
