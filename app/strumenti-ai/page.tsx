import type { Metadata } from "next";
import {
  Gabbia,
  Sezione,
  Impaginato,
  Folio,
  NotaMargine,
  Filetto,
  Titolo,
  Scheda,
} from "@/components/ui/primitivi";
import { BottoneLink } from "@/components/ui/bottone";
import { Faq } from "@/components/sezioni/faq";
import { STRUMENTI_AI, AZIONI } from "@/config/copy";
import { BRAND } from "@/config/brand";
import { metadatiPagina, JsonLd, faqJsonLd, breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = metadatiPagina({
  titolo: "Strumenti AI per il self-publishing",
  descrizione:
    "Analisi del manoscritto, assistente editoriale, ottimizzazione della scheda Amazon: gli strumenti di Proemios in abbonamento mensile o annuale. Strumenti in preparazione.",
  path: "/strumenti-ai",
});

const DISPONIBILI = [
  {
    titolo: "Analisi del manoscritto",
    testo:
      "Statistiche locali: indice Gulpease, ritmo, ripetizioni. Il testo resta nel browser.",
    stato: "Disponibile ora, gratis",
    href: "/analisi-manoscritto",
  },
  {
    titolo: "Configuratore di preventivo",
    testo:
      "Tre percorsi con prezzo calcolato sulle tariffe reali, non su una forbice generica. Con dentro e fuori dichiarati.",
    stato: "Disponibile ora, gratis",
    href: "/preventivo",
  },
];

const IN_ARRIVO = [
  "Assistente editoriale specializzato in self-publishing",
  "Ottimizzatore della scheda Amazon: titolo, sottotitolo, keyword, categorie",
  "Generatore di quarta di copertina e descrizione commerciale",
  "Suggerimenti su Kindle Unlimited e strategia di lancio",
  "Concept preliminari di copertina, da rifinire con il grafico",
  "Archivio dei manoscritti e delle versioni",
];

const FAQ = [
  {
    q: "L'abbonamento sostituisce il lavoro editoriale?",
    a: "No, e non deve. Gli strumenti accelerano diagnosi e preparazione: la decisione editoriale e la lavorazione restano in mano a chi le sa fare. Chi cerca un libro finito compra un servizio, non un abbonamento.",
  },
  {
    q: "Quanto costa e quando apre?",
    a: "I piani sono in preparazione. Costi e data di apertura saranno comunicati dopo la validazione.",
  },
  {
    q: "Iscriversi alla lista impegna a qualcosa?",
    a: "Puoi chiedere informazioni al team senza impegno. La lista d’attesa online non è attiva.",
  },
  {
    q: "Cosa posso usare già adesso?",
    a: "L'analisi del manoscritto e il configuratore di preventivo sono attivi, gratuiti e non richiedono registrazione.",
  },
];

export default function StrumentiAiPage() {
  return (
    <>
      <JsonLd
        data={[
          faqJsonLd(FAQ),
          breadcrumbJsonLd([
            { nome: "Home", path: "/" },
            { nome: "Strumenti AI", path: "/strumenti-ai" },
          ]),
        ]}
      />

      <section className="bg-carta pt-14 pb-12 sm:pt-20">
        <Gabbia>
          <Impaginato
            margine={
              <>
                <Folio n="00" etichetta="Strumenti" />
                <NotaMargine>
                  La tecnologia accelera il processo. Le decisioni editoriali restano umane.
                </NotaMargine>
              </>
            }
          >
            <h1 className="font-display text-[2.4rem] leading-[1.06] font-medium sm:text-[3.2rem]">
              {STRUMENTI_AI.titolo}
            </h1>
            <Filetto className="mt-6" />
            <p className="prosa-grande specchio mt-6">{STRUMENTI_AI.occhiello}</p>
          </Impaginato>
        </Gabbia>
      </section>

      {/* Già disponibili */}
      <Sezione fondo="bassa">
        <Impaginato margine={<Folio n={1} etichetta="Attivi" />}>
          <Titolo as="h2">Quello che puoi usare oggi</Titolo>
          <Filetto className="mt-5" />
          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {DISPONIBILI.map((d) => (
              <Scheda key={d.titolo} className="flex flex-col">
                <p className="apparato text-alloro">{d.stato}</p>
                <h3 className="font-display mt-3 text-xl font-medium">{d.titolo}</h3>
                <p className="prosa mt-2 flex-1 text-[0.95rem]">{d.testo}</p>
                <Filetto className="my-4" />
                <div>
                  <BottoneLink href={d.href} variante="secondario">
                    Provalo
                  </BottoneLink>
                </div>
              </Scheda>
            ))}
          </div>
        </Impaginato>
      </Sezione>

      {/* Piani, sul lato notte: è software */}
      <section className="bg-notte text-carta su-notte py-16 sm:py-24">
        <Gabbia>
          <div className="mb-10">
            <p className="apparato text-corallo">§ 02 · Abbonamento</p>
            <Titolo as="h2" tono="notte" className="mt-5">
              I piani
            </Titolo>
            <Filetto className="mt-5" tono="notte" />
            <p className="prosa-grande text-carta/75 mt-6 max-w-2xl">
              Tre livelli: uno gratuito che resta gratuito, uno per chi pubblica sul serio, uno per
              chi gestisce più libri. Mensile o annuale, senza vincoli di durata.
            </p>
          </div>
          <div className="rounded-scheda border border-filetto p-6"><h2 className="font-display text-xl">Proemios, strumenti in arrivo</h2><p>Abbonamenti e lista d’attesa online non sono ancora attivi. Per informazioni, contattaci direttamente.</p><BottoneLink href="/contatti">Chiedi informazioni</BottoneLink></div>
        </Gabbia>
      </section>

      {/* In arrivo */}
      <Sezione>
        <Impaginato margine={<Folio n={3} etichetta="In lavorazione" />}>
          <Titolo as="h2">Cosa stiamo costruendo</Titolo>
          <Filetto className="mt-5" />
          <p className="prosa specchio mt-6">
            L&rsquo;ordine di uscita sarà definito anche ascoltando chi ci contatta: costruiamo prima quello che serve di
            più.
          </p>
          <ul className="mt-8 grid gap-x-10 gap-y-1 sm:grid-cols-2">
            {IN_ARRIVO.map((v) => (
              <li key={v} className="border-filetto flex items-baseline gap-3 border-b py-3">
                <span className="cifre text-corallo text-xs" aria-hidden>
                  ○
                </span>
                <span className="prosa text-[1rem]">{v}</span>
              </li>
            ))}
          </ul>
        </Impaginato>
      </Sezione>

      <Sezione fondo="bassa">
        <Impaginato margine={<Folio n={4} etichetta="Domande" />}>
          <Titolo as="h2">Domande ricorrenti</Titolo>
          <div className="mt-8">
            <Faq voci={FAQ} />
          </div>
          <p className="glossa mt-10 max-w-2xl">{BRAND.aiDisclaimer}</p>
        </Impaginato>
      </Sezione>

      <Sezione>
        <Impaginato margine={<Folio n={5} etichetta="Servizi" />}>
          <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Titolo as="h2">Ti serve il libro, non lo strumento?</Titolo>
              <p className="prosa mt-3 max-w-xl">
                Gli abbonamenti servono a chi lavora da sé. Se vuoi che il libro lo facciamo noi, il
                percorso è un altro.
              </p>
            </div>
            <BottoneLink href="/preventivo" misura="grande" className="shrink-0">
              {AZIONI.preventivo}
            </BottoneLink>
          </div>
        </Impaginato>
      </Sezione>
    </>
  );
}
