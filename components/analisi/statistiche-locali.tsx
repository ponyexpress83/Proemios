"use client";
import { SHOWCASE_MODE } from "@/lib/showcase";
/**
 * Statistiche gratuite dell'estratto, calcolate nel browser: il testo non viene
 * inviato né salvato e nessun modello generativo lo legge. Sono misure, non una
 * valutazione editoriale e non una verifica dell'uso di AI.
 */
import { useState } from "react";
import type { Route } from "next";
import { Bottone, BottoneLink } from "@/components/ui/bottone";
import { Campo, InputFile, AreaTesto } from "@/components/ui/campi";
import { Filetto } from "@/components/ui/primitivi";
import { numero } from "@/lib/format";
import { countWords, describeLength } from "@/lib/length";
import { localStats, LOCAL_MAX_WORDS, LOCAL_MIN_WORDS, type LocalStats } from "@/lib/local-stats";
import { textFromFile } from "@/lib/word-count";
import { ReportEmail } from "./report-email";

/** «8.000»: in italiano i numeri di quattro cifre non prendono il punto da soli. */
const MAX = String(LOCAL_MAX_WORDS).replace(/\B(?=(\d{3})+$)/g, ".");
export function StatisticheLocali() {
  const [text, setText] = useState("");
  const [stats, setStats] = useState<LocalStats | null>(null);
  const [message, setMessage] = useState("");
  const words = countWords(text);
  function calcola(source = text) {
    const result = localStats(source);
    if (!result.ok) { setStats(null); setMessage(`Servono almeno ${LOCAL_MIN_WORDS} parole: qui ce ne sono ${numero(result.parole)}.`); return; }
    setStats(result.stats);
    setMessage(result.stats.troncato ? `Il testo ha ${numero(result.stats.paroleTotali)} parole: le statistiche riguardano le prime ${MAX}.` : "");
  }
  async function leggi(file: File | undefined) {
    if (!file) return;
    try { const read = await textFromFile(file); setText(read.text); calcola(read.text); }
    catch (e) { setStats(null); setMessage(e instanceof Error ? e.message : "Il file non si legge: incolla il testo."); }
  }
  return (
    <section className="rounded-scheda border-filetto bg-carta-alta border p-6 sm:p-8" aria-labelledby="stat-titolo">
      <p className="apparato text-ottone">Gratis · nel tuo browser</p>
      <h2 id="stat-titolo" className="font-display text-inchiostro mt-2 text-2xl font-medium">Le statistiche del tuo estratto</h2>
      <p className="prosa text-stampa mt-2 text-sm">Incolla da {LOCAL_MIN_WORDS} a {MAX} parole, oppure scegli un file. Il calcolo avviene sul tuo dispositivo: il testo non viene inviato, non viene salvato e non lo legge nessuna intelligenza artificiale.</p>
      <div className="mt-5 space-y-4">
        <Campo id="stat-testo" label="Il tuo estratto" hint={words ? (words < LOCAL_MIN_WORDS ? `${numero(words)} parole: ne servono almeno ${LOCAL_MIN_WORDS}` : `${numero(words)} parole`) : `Almeno ${LOCAL_MIN_WORDS} parole: un capitolo o qualche pagina bastano.`}>{(p) => <AreaTesto {...p} tono="carta" rows={8} value={text} onChange={(e) => { setText(e.target.value); setMessage(""); }} />}</Campo>
        <Campo id="stat-file" label="Oppure scegli un file TXT o DOCX" hint="Il file resta sul tuo dispositivo. I PDF non si leggono qui: incolla il testo.">{(p) => <InputFile {...p} accept=".txt,.docx,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onFile={leggi} />}</Campo>
        <Bottone variante="primario" onClick={() => calcola()} disabled={!text.trim()}>Calcola le statistiche</Bottone>
        {message && <p className="glossa text-stampa" role="status">{message}</p>}
      </div>
      {stats && (
        <div className="mt-8" data-testid="statistiche" aria-live="polite">
          <Filetto tono="carta" />
          <dl className="mt-6 grid gap-5 sm:grid-cols-2">
            <Misura titolo="Lunghezza" valore={`${numero(stats.length.words)} parole`} nota={describeLength(stats.length).split(" · ").slice(1).join(" · ")} />
            <Misura titolo="Frasi" valore={`${numero(stats.metriche.parolePerFrase)} parole in media`} nota={`${numero(stats.metriche.frasi)} frasi · la più lunga ha ${numero(stats.fraseMassima)} parole · ${stats.metriche.quotaFrasiLunghe}% supera le 35 parole`} />
            <Misura titolo="Indice Gulpease" valore={`${stats.metriche.gulpease} su 100 · ${stats.leggibilita.toLowerCase()}`} nota="Dipende solo dalla lunghezza di parole e frasi. Un testo letterario può avere un indice basso ed essere ottimo." />
            <Misura titolo="Varietà lessicale" valore={`${stats.varietaLessicale} parole diverse su 100`} nota="Media su finestre di cento parole. Dipende molto dal genere: non esiste un valore giusto." />
            <Misura titolo="Avverbi in -mente" valore={`${numero(stats.avverbiMentePerMille)} ogni mille parole`} nota="Un conteggio, non un difetto: decide l'orecchio di chi scrive." />
            <Misura titolo="Righe di dialogo" valore={`${stats.quotaDialogo}%`} nota="Righe con caporali, virgolette o lineetta. La stima è approssimativa." />
          </dl>
          <div className="mt-6">
            <p className="apparato text-stampa">Parole piene più ripetute</p>
            {stats.ripetute.length ? <ul className="mt-2 flex flex-wrap gap-2">{stats.ripetute.map((r) => <li key={r.parola} className="rounded-campo border-filetto font-lettura text-stampa border px-3 py-1 text-sm">{r.parola} <span className="cifre">× {r.volte}</span></li>)}</ul> : <p className="glossa text-stampa mt-2">Nessuna parola piena ricorre almeno tre volte.</p>}
            <p className="glossa text-stampa mt-2">Nomi dei personaggi e parole chiave del tema compaiono qui per forza: non sono errori.</p>
          </div>
          <div className="border-ottone/50 rounded-scheda mt-6 border p-4" role="note">
            <p className="font-ui text-inchiostro text-sm font-medium">Cosa dicono, e cosa no, questi numeri</p>
            <p className="font-lettura text-stampa mt-1 text-sm">Sono misure statistiche. Non sono una valutazione editoriale professionale: non giudicano trama, voce, struttura o qualità. E non permettono di stabilire in modo affidabile se un testo è stato scritto con l&rsquo;intelligenza artificiale: nessuna statistica di questo tipo può farlo.</p>
          </div>
          {!SHOWCASE_MODE && <ReportEmail stats={stats} />}
          <p className="prosa text-stampa mt-6 text-sm">Vuoi capire quale lavorazione può aiutare il tuo libro? Esplora il preventivatore e ottieni una stima indicativa, oppure chiedi un parere professionale.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <BottoneLink href={"/preventivo" as Route}>Scopri il costo del tuo progetto →</BottoneLink>
            <BottoneLink href={"/contatti?motivo=consulenza&tipo=manoscritto" as Route} variante="secondario">Chiedi il parere di un editor</BottoneLink>
          </div>
        </div>
      )}
    </section>
  );
}
function Misura({ titolo, valore, nota }: { titolo: string; valore: string; nota: string }) {
  return <div><dt className="apparato text-stampa">{titolo}</dt><dd className="font-display text-inchiostro mt-1 text-lg">{valore}</dd><dd className="glossa text-stampa mt-1">{nota}</dd></div>;
}
