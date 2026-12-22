import { SHOWCASE_MODE } from "@/lib/showcase";
import type { CustomProjectKind } from "@/lib/custom-projects";
import { featureEnabled } from "@/lib/platform/launch";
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
import { authConfigured, mailConfigured } from "@/lib/platform/config";
import { consultationPriceLabel, type ConsultationCatalog, type ConsultationKind } from "@/lib/consultations";
import { WhatsappInline } from "@/components/marketing/whatsapp-inline";
export function QuotePage({ precompilato, catalog, vat }: { precompilato?: QuotePrefill; catalog?: ServiceCatalog; vat?: VatPolicy }) {
  return (
    <section className="operative quote-operative">
      <div className="container">
        <div className="operative-intro">
          <Eyebrow>IL TUO LIBRO COMINCIA QUI</Eyebrow>
          <h1>
            Quanto costa il tuo <em>progetto?</em>
          </h1>
          <p>
            Rispondi a poche domande sul tuo libro e ottieni subito una stima indicativa, prima di
            lasciare i tuoi contatti. Il preventivo definitivo arriva dopo aver visto il testo.
          </p>
        </div>
        <div className="operative-surface">
          <FormDemoNotice />
          <Configuratore
            precompilato={precompilato}
            demoMode={!SHOWCASE_MODE && demoAttiva()}
            analysisReady={!SHOWCASE_MODE && (demoAttiva() || analysisConfigured())}
            accountsReady={!SHOWCASE_MODE && (demoAttiva() || (authConfigured() && mailConfigured()))}
            purchaseReady={!SHOWCASE_MODE && (demoAttiva() || (featureEnabled("checkout") && featureEnabled("contracts")))}
            retention={env.MANUSCRIPT_RETENTION_DAYS}
            catalog={catalog}
            vat={vat}
          />
          <WhatsappInline pathname="/preventivo" testo="Hai un dubbio sul preventivo?" />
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
          <WhatsappInline pathname="/analisi-manoscritto" testo="Vuoi un parere sul tuo testo?" />
          {!SHOWCASE_MODE && (demoAttiva() || analysisConfigured()) && (
            <>
              <h2 className="font-display text-inchiostro mt-12 mb-2 text-2xl font-medium">Una prima lettura automatica</h2>
              <p className="prosa text-stampa mb-6 text-sm">Facoltativa e distinta dalle statistiche qui sopra: il testo viene inviato al servizio di analisi secondo l&rsquo;informativa, e richiede nome ed email.</p>
              <FormDemoNotice analysis />
              <FlussoAnalisi giorniConservazione={retention} demoMode={demoAttiva()} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
export function ContactPage({ motivo, quote, consulenze, tipoConsulenza, progetto }: { motivo?: string; quote?: string; consulenze?: ConsultationCatalog; tipoConsulenza?: ConsultationKind; progetto?: CustomProjectKind }) {
  if (SHOWCASE_MODE) return <ShowcaseContact />;
  const scelta = motivo === "consulenza" && tipoConsulenza ? consulenze?.items.find((i) => i.key === tipoConsulenza && i.active) : undefined;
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
                : motivo === "progetto"
                ? "PROGETTO SU MISURA"
                : quote
                ? "PARLIAMO DEL TUO PREVENTIVO"
                : "PARLIAMONE"}
          </Eyebrow>
          {scelta ? (
            <h1>{scelta.title}</h1>
          ) : motivo === "progetto" ? (
            <h1>
              Raccontaci il progetto,
              <br />
              lo <em>costruiamo su misura.</em>
            </h1>
          ) : motivo === "promozione" ? (
            <h1>
              Il tuo libro merita
              <br />
              i suoi <em>lettori.</em>
            </h1>
          ) : (
            <h1>
              Ogni libro inizia
              <br />
              con un <em>dialogo.</em>
            </h1>
          )}
          {scelta && consulenze ? (
            <div className="consult-chosen">
              <p className="intro">{scelta.description}</p>
              <dl>
                <div><dt>Con chi</dt><dd>{scelta.who}</dd></div>
                {scelta.duration && <div><dt>Durata</dt><dd>{scelta.duration}</dd></div>}
                <div><dt>Costo</dt><dd>{consultationPriceLabel(scelta, consulenze)}</dd></div>
              </dl>
              <p className="consult-chosen__next">Ti scriviamo per concordare giorno e modalità. Nessun impegno finché non confermi.</p>
            </div>
          ) : motivo === "promozione" ? (
            <p className="intro">
              Promozione per libri già pubblicati, in uscita o ancora da pubblicare: materiali,
              presentazione e primi lettori. Raccontaci il libro e cosa vorresti ottenere: ti
              mandiamo una proposta su misura, senza impegno.
            </p>
          ) : motivo === "progetto" ? (
            <p className="intro">
              Ricerche e archivi, storie di famiglia, biografie, libri d’impresa, comunicazione,
              promozione e ufficio stampa cambiano molto da un caso all’altro: per questo non
              c’è un prezzo automatico. Lasci un briefing, un consulente lo legge, valuta tempi e
              fattibilità e ti propone un preventivo. Nessun impegno finché non confermi.
            </p>
          ) : motivo === "consulenza" ? (
            <p className="intro">
              Un professionista al tuo fianco. Scegli il tipo di incontro: ti scriviamo per
              concordare giorno, modalità e, se previsto, il costo prima di confermare.
            </p>
          ) : (
            <p className="intro">
              Un’idea da mettere a fuoco, una domanda sul manoscritto o un progetto da avviare.
              Raccontaci di cosa hai bisogno: il primo messaggio può essere breve.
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
          <ModuloContatto motivo={motivo} quote={quote} demoMode={demoAttiva()} consulenze={consulenze} tipoConsulenza={tipoConsulenza} progettoIniziale={progetto} />
          <WhatsappInline pathname="/contatti" />
        </div>
      </div>
    </section>
  );
}
export function AgencyForm() {
  if (SHOWCASE_MODE) return <ShowcaseContact agency />;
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
  if (SHOWCASE_MODE || !demoAttiva()) return null;
  return (
    <div className="form-demo-note">
      Demo: anteprima simulata, nessuna email sarà inviata e nessun pagamento sarà addebitato.{" "}
      {analysis
        ? "Non caricare manoscritti reali: usa un testo di esempio."
        : "Usa soltanto dati di prova."}
    </div>
  );
}

function ShowcaseContact({ agency = false }: { agency?: boolean }) {
  return (
    <section className="operative" id={agency ? "richiesta" : undefined}>
      <div className="form-layout container">
        <div><h1>{agency ? "Parliamo della tua agenzia." : "Ogni libro inizia con un dialogo."}</h1>
          <p className="intro">Raccontaci in poche parole il tuo progetto. Il team ti aiuterà a individuare i servizi e a definire una proposta personalizzata.</p>
        </div>
        <div className="form-card">
          <h2>Contattaci direttamente</h2>
          <p>Per ora le richieste vengono gestite dal team via email o WhatsApp. Non inviare manoscritti o documenti riservati in questa fase.</p>
          <a className="button" href="mailto:info@proemios.io">Scrivi a info@proemios.io</a>
          <WhatsappInline pathname={agency ? "/per-agenzie" : "/contatti"} />
          <p><Link href="/privacy" className="text-link">Informazioni sulla privacy</Link></p>
        </div>
      </div>
    </section>
  );
}
