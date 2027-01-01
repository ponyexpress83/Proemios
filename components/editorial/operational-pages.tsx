import type { CustomProjectKind } from "@/lib/custom-projects";
import { featureEnabled } from "@/lib/platform/launch";
import { checkoutAvailable } from "@/lib/platform/payments";
import { publicFormReady } from "@/lib/platform/public-forms";
import { demoAttiva } from "@/lib/demo";
import type { QuotePrefill } from "@/lib/quote-brief";
import { Eyebrow } from "./elements";
import Link from "./link";
import { Configuratore } from "@/components/preventivo/configuratore";
import { ModuloContatto } from "@/components/moduli/modulo-contatto";
import { ModuloAgenzia } from "@/components/moduli/modulo-agenzia";
import { publicEnv } from "@/lib/env";
import type { ServiceCatalog, VatPolicy } from "@/lib/service-catalog";
import { authConfigured, mailConfigured } from "@/lib/platform/config";
import { consultationPriceLabel, type ConsultationCatalog, type ConsultationKind } from "@/lib/consultations";
import { BRAND } from "@/config/brand";
import { configuredWhatsapp, whatsappHref } from "@/lib/whatsapp";
import { WhatsappInline } from "@/components/marketing/whatsapp-inline";
export function QuotePage({ precompilato, catalog, vat }: { precompilato?: QuotePrefill; catalog?: ServiceCatalog; vat?: VatPolicy }) {
  const whatsapp = configuredWhatsapp(publicEnv.NEXT_PUBLIC_WHATSAPP_NUMBER, BRAND.whatsapp);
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
            demoMode={demoAttiva()}
            accountsReady={demoAttiva() || (authConfigured() && mailConfigured())}
            purchaseReady={demoAttiva() || (checkoutAvailable() && featureEnabled("contracts"))}
            leadCaptureReady={demoAttiva() || publicFormReady()}
            calendarUrl={publicEnv.NEXT_PUBLIC_CALENDAR_URL ?? null}
            whatsappUrl={whatsapp ? whatsappHref(whatsapp, "/preventivo") : null}
            catalog={catalog}
            vat={vat}
          />
          <WhatsappInline pathname="/preventivo" testo="Hai un dubbio sul preventivo?" />
        </div>
      </div>
    </section>
  );
}
export function AnalysisPage({ available }: { available: boolean }) {
  return (
    <section className="operative">
      <div className="container">
        <div className="operative-intro">
          <h1>Scopri il potenziale del tuo <em>manoscritto.</em></h1>
          <p>Un primo passo per capire come valorizzare il tuo libro e scegliere i servizi editoriali più adatti.</p>
        </div>
        <div className="mx-auto max-w-4xl space-y-8 pb-12">
          <section aria-labelledby="analisi-riservata" className="rounded-scheda border-filetto bg-carta-alta border p-6 sm:p-10">
            <h2 id="analisi-riservata" className="font-display text-inchiostro text-3xl leading-tight sm:text-4xl">Una valutazione per il tuo libro</h2>
            <p className="text-stampa mt-4 max-w-2xl leading-relaxed">Accedi al tuo spazio personale per conoscere le modalità della valutazione. Potrai scegliere se condividere un estratto, dopo aver letto come viene elaborato, conservato e cancellato.</p>
            <ul className="mt-6 grid gap-3 text-sm text-stampa sm:grid-cols-2">
              <li>✓ Accesso al tuo spazio riservato</li>
              <li>✓ Nessun testo nei moduli pubblici</li>
              <li>✓ Condivisione sempre facoltativa</li>
              <li>✓ Informazioni sul trattamento prima dell’invio</li>
            </ul>
            {!available && <p role="status" className="mt-6 text-sm leading-relaxed text-stampa">La valutazione automatica non è ancora disponibile. Puoi già consultare il preventivatore e scegliere i servizi.</p>}
            <div className="mt-8">
              <Link className={available ? "button" : "button secondary"} href="/area-autore/analisi">{available ? "Inizia la valutazione gratuita" : "Accedi allo spazio riservato"} →</Link>
            </div>
          </section>
          <section aria-labelledby="stima-servizi" className="border-filetto border-t pt-8">
            <h2 id="stima-servizi" className="font-display text-inchiostro text-2xl leading-tight">Sai già quali servizi ti interessano?</h2>
            <p className="text-stampa mt-3 max-w-2xl leading-relaxed">Indica il genere, la lunghezza indicativa e i servizi desiderati per conoscere subito una stima del prezzo, senza registrarti né inviare il testo.</p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <Link className={available ? "button secondary" : "button"} href="/preventivo">Calcola il preventivo gratuito →</Link>
              <Link className="text-alloro underline underline-offset-4" href="/area-autore">Ho già un preventivo</Link>
            </div>
          </section>
          <p className="text-stampa text-sm leading-relaxed">Non inviare il manoscritto per email o WhatsApp. Usa esclusivamente lo spazio riservato quando il caricamento è disponibile.</p>
          <WhatsappInline pathname="/analisi-manoscritto" testo="Hai una domanda sui servizi editoriali?" />
        </div>
      </div>
    </section>
  );
}
export function ContactPage({ motivo, quote, consulenze, tipoConsulenza, progetto }: { motivo?: string; quote?: string; consulenze?: ConsultationCatalog; tipoConsulenza?: ConsultationKind; progetto?: CustomProjectKind }) {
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
          {!quote && !motivo && (
            <div className="mt-6">
              <Link href="/preventivo" className="button">Scopri il percorso giusto per il tuo progetto</Link>
              <p className="mt-3 text-sm">Per editing, correzione bozze e altri servizi editoriali, parti dalla stima: è gratuita e senza impegno. Il modulo resta disponibile per domande specifiche o assistenza.</p>
            </div>
          )}
        </div>
        <div className="form-card">
          <FormDemoNotice />
          {(demoAttiva() || publicFormReady()) ? <ModuloContatto motivo={motivo} quote={quote} demoMode={demoAttiva()} consulenze={consulenze} tipoConsulenza={tipoConsulenza} progettoIniziale={progetto} /> : <p role="status">Il modulo online non è ancora disponibile. Scrivici a <a href="mailto:info@proemios.io">info@proemios.io</a>.</p>}
          <WhatsappInline pathname="/contatti" />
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
