"use client";

import Link from "next/link";
import type { Route } from "next";
import { Filetto, Etichetta, cx } from "@/components/ui/primitivi";
import { Bottone, BottoneLink } from "@/components/ui/bottone";
import { euro, numero } from "@/lib/format";
import { etichettaGulpease } from "@/lib/metrics";
import { ANALISI } from "@/config/copy";
import { BRAND } from "@/config/brand";
import type { ReportCompleto } from "@/lib/ai";

const LIVELLO: Record<ReportCompleto["livelloIntervento"], string> = {
  "nessun-intervento": "Nessun intervento sul testo",
  "correzione-bozze": "Correzione di bozze",
  "editing-leggero": "Editing leggero",
  "editing-profondo": "Editing profondo",
};

/** Metrica in registro da apparato: numero grande, etichetta piccola, filetto. */
function Metrica({
  etichetta,
  valore,
  nota,
  barra,
}: {
  etichetta: string;
  valore: string;
  nota?: string;
  barra?: number;
}) {
  return (
    <div className="rounded-scheda border-filetto bg-carta-alta border p-5">
      <p className="apparato text-stampa">{etichetta}</p>
      <p className="cifre text-inchiostro mt-2 text-3xl font-medium">{valore}</p>
      {barra !== undefined && (
        <div className="bg-filetto-notte mt-3 h-px w-full">
          <div
            className={cx(
              "h-px",
              barra >= 60 ? "bg-esito-positivo" : barra >= 40 ? "bg-ottone" : "bg-esito-critico",
            )}
            style={{ width: `${Math.max(2, Math.min(100, barra))}%` }}
          />
        </div>
      )}
      {nota && <p className="font-lettura text-stampa mt-3 text-sm leading-relaxed">{nota}</p>}
    </div>
  );
}

function Elenco({
  titolo,
  voci,
  vuoto,
  tono = "neutro",
}: {
  titolo: string;
  voci: string[];
  vuoto: string;
  tono?: "forza" | "intervento" | "neutro";
}) {
  const segno =
    tono === "forza" ? "bg-esito-positivo" : tono === "intervento" ? "bg-ottone" : "bg-carta/30";
  return (
    <div className="rounded-scheda border-filetto bg-carta-alta border p-6">
      <h3 className="font-display text-inchiostro text-lg font-medium">{titolo}</h3>
      <Filetto className="my-4" tono="carta" />
      {voci.length === 0 ? (
        <p className="font-lettura text-stampa text-sm">{vuoto}</p>
      ) : (
        <ul className="space-y-3">
          {voci.map((v, i) => (
            <li key={i} className="flex gap-3">
              <span className={cx("mt-2.5 h-px w-3 shrink-0", segno)} aria-hidden />
              <span className="font-lettura text-stampa text-sm leading-relaxed">{v}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Report({
  report,
  demo = false,
  onContinue,
}: {
  report: ReportCompleto;
  demo?: boolean;
  onContinue?: () => void;
}) {
  const m = report.metriche;

  const hrefPreventivo =
    // L'estratto non è il libro: la lunghezza del libro completo la chiede il preventivatore.
    "/preventivo" as Route;

  return (
    <div className="space-y-6">
      {demo && (
        <div className="rounded-scheda border-ottone/50 bg-carta-alta border border-dashed p-5">
          <p className="apparato text-ottone">Report dimostrativo</p>
          <p className="font-lettura text-stampa mt-2 text-sm leading-relaxed">
            Le misure qui sotto — parole, pagine, leggibilità, periodare — sono calcolate davvero
            sul file che hai caricato. Le osservazioni editoriali, invece, sono di esempio: in
            questa versione il giudizio non viene prodotto, si vede solo come si presenta.
          </p>
        </div>
      )}

      {/* Sintesi */}
      <div className="rounded-scheda border-ottone/50 bg-carta-alta border p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <Etichetta tono="ottone">Prima diagnosi</Etichetta>
          <span className="apparato text-stampa">
            {numero(m.parole)} parole · {numero(m.pagineStimate)} pagine stimate
          </span>
        </div>
        <p className="prosa-grande text-stampa mt-5">{report.sintesi}</p>
        {report.ambito ? (
          <p className="glossa text-stampa mt-3">
            {report.ambito.estratto
              ? `Ambito dell'analisi: il giudizio editoriale riguarda le prime ${numero(report.ambito.paroleAnalizzate)} parole su ${numero(report.ambito.paroleTotali)}. Le misure riguardano tutto il file.`
              : `Ambito dell'analisi: tutto il testo caricato (${numero(report.ambito.paroleTotali)} parole).`}
          </p>
        ) : null}

        <Filetto className="my-6" tono="carta" />

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <p className="apparato text-stampa">Intervento consigliato</p>
            <p className="font-display text-inchiostro mt-2 text-xl font-medium">
              {LIVELLO[report.livelloIntervento]}
            </p>
          </div>
          <div>
            <p className="apparato text-stampa">Fascia di costo indicativa</p>
            <p className="cifre text-inchiostro mt-2 text-xl font-medium">
              {euro(report.fasciaCosto.min)} – {euro(report.fasciaCosto.max)}
            </p>
          </div>
        </div>
      </div>

      {/* Metriche misurate */}
      <div>
        <p className="apparato text-ottone mb-3">Misurato sul file</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <Metrica
            etichetta="Leggibilità (Gulpease)"
            valore={String(m.gulpease)}
            barra={m.gulpease}
            nota={etichettaGulpease(m.gulpease)}
          />
          <Metrica
            etichetta="Parole per frase"
            valore={String(m.parolePerFrase)}
            nota={
              m.parolePerFrase > 28
                ? "Periodare lungo: la lettura richiede attenzione."
                : "Lunghezza nella norma per la narrativa italiana."
            }
          />
          <Metrica
            etichetta="Frasi oltre 35 parole"
            valore={`${m.quotaFrasiLunghe}%`}
            barra={100 - m.quotaFrasiLunghe}
            nota={
              m.quotaFrasiLunghe > 20
                ? "Una quota alta: valuta di spezzare i periodi più lunghi."
                : "Distribuzione equilibrata."
            }
          />
        </div>
        <p className="glossa text-stampa mt-3">
          Queste metriche sono calcolate direttamente sul testo, non stimate.
        </p>
      </div>

      {/* Giudizio editoriale */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Elenco
          titolo="Punti di forza"
          voci={report.puntiForza}
          vuoto="Nessuno rilevato nell'estratto."
          tono="forza"
        />
        <Elenco
          titolo="Aree di intervento"
          voci={report.areeIntervento}
          vuoto="Nessuna priorità evidente."
          tono="intervento"
        />
      </div>

      {report.criticita?.length ? (
        <div>
          <p className="apparato text-ottone mb-3">Criticità, con la prova nel testo</p>
          <ol className="space-y-4">
            {report.criticita.map((c, i) => (
              <li key={i} className="rounded-scheda border-filetto bg-carta-alta border p-5">
                <p className="font-display text-inchiostro text-lg font-medium">{c.titolo}</p>
                <p className="apparato text-stampa mt-1">Gravità {c.gravita} · confidenza del giudizio {c.confidenza}</p>
                <blockquote className="font-lettura text-stampa border-ottone/60 mt-3 border-l-2 pl-3 text-sm italic leading-relaxed">«{c.evidenza}»</blockquote>
                <p className="font-lettura text-stampa mt-3 text-sm leading-relaxed">{c.spiegazione}</p>
                <p className="font-lettura text-inchiostro mt-2 text-sm leading-relaxed"><strong>Cosa fare:</strong> {c.suggerimento}</p>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {report.limiti?.length ? (
        <Elenco
          titolo="Limiti di questa valutazione"
          voci={report.limiti}
          vuoto=""
        />
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Elenco
          titolo="Ripetizioni e tic ricorrenti"
          voci={report.ripetizioni}
          vuoto="Nessuna ripetizione significativa nell'estratto."
        />
        <Elenco
          titolo="Cliché rilevati"
          voci={report.cliche}
          vuoto="Nessun cliché evidente. Buon segno."
        />
      </div>

      {/* Inquadramento */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-scheda border-filetto bg-carta-alta border p-5">
          <p className="apparato text-stampa">Ritmo</p>
          <p className="font-lettura text-stampa mt-2 text-sm leading-relaxed">
            {report.ritmo.giudizio}
          </p>
        </div>
        <div className="rounded-scheda border-filetto bg-carta-alta border p-5">
          <p className="apparato text-stampa">Tempi verbali</p>
          <p className="font-lettura text-stampa mt-2 text-sm leading-relaxed">
            {report.coerenza.tempiVerbali}
          </p>
        </div>
        <div className="rounded-scheda border-filetto bg-carta-alta border p-5">
          <p className="apparato text-stampa">Punto di vista</p>
          <p className="font-lettura text-stampa mt-2 text-sm leading-relaxed">
            {report.coerenza.puntoDiVista}
          </p>
        </div>
        <div className="rounded-scheda border-filetto bg-carta-alta border p-5">
          <p className="apparato text-stampa">Genere e lettore</p>
          <p className="font-display text-inchiostro mt-2 text-base">{report.genere}</p>
          <p className="font-lettura text-stampa mt-1 text-sm leading-relaxed">
            {report.lettoreTipo}
          </p>
        </div>
      </div>

      {/* Nota legale */}
      <div className="rounded-scheda border-filetto border border-dashed p-5">
        <p className="font-lettura text-stampa text-sm leading-relaxed">
          {BRAND.aiAnalysisNotice} {BRAND.aiDisclaimer}
        </p>
      </div>

      {/* CTA */}
      <div className="rounded-scheda bg-carta text-inchiostro flex flex-col items-start gap-5 p-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-2xl font-medium">{ANALISI.ctaPreventivo}</h3>
          <p className="prosa mt-2 max-w-md">{ANALISI.ctaPreventivoTesto}</p>
        </div>
        {onContinue ? (
          <Bottone misura="grande" onClick={onContinue}>
            Torna al tuo preventivo →
          </Bottone>
        ) : (
          <BottoneLink href={hrefPreventivo} misura="grande" className="shrink-0">
            Calcola il preventivo
          </BottoneLink>
        )}
      </div>

      <p className="text-center">
        <Link href={"/contatti" as Route} className="apparato text-stampa hover:text-ottone">
          Preferisci parlarne con una persona? →
        </Link>
      </p>
    </div>
  );
}
