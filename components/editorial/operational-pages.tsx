import { demoAttiva } from "@/lib/demo";
import type { QuotePrefill } from "@/lib/quote-brief";
import { Eyebrow } from "./elements";
import Link from "./link";
import { Configuratore } from "@/components/preventivo/configuratore";
import { FlussoAnalisi } from "@/components/analisi/flusso";
import { StatisticheLocali } from "@/components/analisi/statistiche-locali";
import { ModuloContatto } from "@/components/moduli/modulo-contatto";
import { ModuloAgenzia } from "@/components/moduli/modulo-agenzia";
import { publicEnv, env } from "@/lib/env";
import type { ServiceCatalog, VatPolicy } from "@/lib/service-catalog";
import { analysisConfigured } from "@/lib/platform/analysis";
import type { ConsultationCatalog, ConsultationKind } from "@/lib/consultations";
export function QuotePage({ precompilato, catalog, vat }: { precompilato?: QuotePrefill; catalog?: ServiceCatalog; vat?: VatPolicy }) {
  return (
    <section className="operative quote-operative">
      <div className="container">
        <div className="operative-intro">
          <Eyebrow>IL TUO LIBRO COMINCIA QUI</Eyebrow>
          <h1>
            Quanto costa
            <br />
            il tuo <em>progetto?</em>
          </h1>
          <p>
            Racconta il tuo progetto, a voce o per iscritto. Confronta tre percorsi e scopri i costi
            prima di lasciare i tuoi contatti.
          </p>
        </div>
        <div className="operative-surface">
          <FormDemoNotice />
          <Configuratore
            precompilato={precompilato}
            demoMode={demoAttiva()}
            retention={env.MANUSCRIPT_RETENTION_DAYS}
            catalog={catalog}
            vat={vat}
          />
        </div>
      </div>
    </section>
  );
}
export function AnalysisPage({ retention }: { retention: number }) {
  return (
    <section className="operative">
      <div className="container">
        <div className="operative-intro">
          <Eyebrow>UN PRIMO SGUARDO SUL TESTO</Eyebrow>
          <h1>
            Il tuo manoscritto.
            <br />
            Un nuovo <em>sguardo.</em>
          </h1>
          <p>
            Incolla un estratto e guarda subito leggibilità, ritmo e ripetizioni: le statistiche si
            calcolano nel tuo browser, senza inviare il testo. Sono un punto di partenza: la
            valutazione professionale resta un lavoro editoriale.
          </p>
        </div>
        <div className="operative-surface">
          <StatisticheLocali />
          <h2 className="font-display text-inchiostro mt-12 mb-2 text-2xl font-medium">Una prima lettura automatica</h2>
          <p className="prosa text-stampa mb-6 text-sm">Facoltativa e distinta dalle statistiche qui sopra: il testo viene inviato al servizio di analisi secondo l&rsquo;informativa, e richiede nome ed email.</p>
          <FormDemoNotice analysis />
          {demoAttiva() || analysisConfigured() ? <FlussoAnalisi giorniConservazione={retention} demoMode={demoAttiva()} /> : <div className="platform-card"><h2>Analisi in attivazione</h2><p>Il servizio sarà disponibile dopo la verifica dei fornitori e delle condizioni sui testi. Puoi già confrontare una stima senza caricare il manoscritto.</p><Link href="/preventivo" className="button">Scopri la stima →</Link><Link href="/contatti?motivo=editor">Parla con un editor →</Link></div>}
        </div>
      </div>
    </section>
  );
}
export function ContactPage({ motivo, quote, consulenze, tipoConsulenza }: { motivo?: string; quote?: string; consulenze?: ConsultationCatalog; tipoConsulenza?: ConsultationKind }) {
  return (
    <section className="operative">
      <div className="form-layout container">
        <div>
          <Eyebrow>
            {motivo === "editor"
              ? "PARLA CON UN EDITOR"
              : motivo === "assistenza"
                ? "ASSISTENZA SUL TUO PROGETTO"
                : motivo === "consulenza"
                ? "CONSULENZE"
                : quote
                ? "PARLIAMO DEL TUO PREVENTIVO"
                : "PARLIAMONE"}
          </Eyebrow>
          <h1>
            Ogni libro inizia
            <br />
            con un <em>dialogo.</em>
          </h1>
          {motivo === "consulenza" ? (
            <p className="intro">
              Un professionista al tuo fianco. Scegli il tipo di incontro: ti scriviamo per
              concordare giorno, modalità e, se previsto, il costo prima di confermare.
            </p>
          ) : (
            <p className="intro">
              Un’idea da mettere a fuoco, una domanda sul manoscritto o un progetto da avviare.
              Raccontaci di cosa hai bisogno.
            </p>
          )}
          {publicEnv.NEXT_PUBLIC_CALENDAR_URL && (
            <Link
              href={publicEnv.NEXT_PUBLIC_CALENDAR_URL}
              className="button secondary"
              style={{ marginTop: 25 }}
            >
              Prenota una call
            </Link>
          )}
        </div>
        <div className="form-card">
          <FormDemoNotice />
          <ModuloContatto motivo={motivo} quote={quote} demoMode={demoAttiva()} consulenze={consulenze} tipoConsulenza={tipoConsulenza} />
        </div>
      </div>
    </section>
  );
}
export function AgencyForm() {
  return (
    <section id="richiesta" className="operative">
      <div className="form-layout container">
        <div>
          <Eyebrow>PROEMIOS PER I PARTNER</Eyebrow>
          <h2>
            Costruiamo
            <br />
            la <em>collaborazione.</em>
          </h2>
          <p className="intro">
            Raccontaci la tua agenzia, i servizi di cui hai bisogno e il volume previsto. Le
            condizioni vengono definite sul tuo modello di lavoro.
          </p>
        </div>
        <div className="form-card">
          <FormDemoNotice />
          <ModuloAgenzia />
        </div>
      </div>
    </section>
  );
}
export function FormDemoNotice({ analysis = false }: { analysis?: boolean }) {
  if (!demoAttiva()) return null;
  return (
    <div className="form-demo-note">
      Demo: anteprima simulata, nessuna email sarà inviata e nessun pagamento sarà addebitato.{" "}
      {analysis
        ? "Non caricare manoscritti reali: usa un testo di esempio."
        : "Usa soltanto dati di prova."}
    </div>
  );
}
