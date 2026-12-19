/**
 * Fase 5 «The Art of Publishing» — proposta di homepage (solo /varianti/d,
 * anteprima `noindex`, 404 in produzione). Stessi testi, stesso ordine e
 * stessi percorsi della homepage pubblica (testi in ./home-copy): cambia la
 * rappresentazione.
 *
 * - Apertura: un solo oggetto fotografico, il libro impaginato aperto, perché
 *   lo sguardo resti sui pulsanti.
 * - Segni dell'editor (sottolineatura, parentesi, richiamo) come firma,
 *   usati in pochi punti e tracciati quando entrano in vista.
 * - Correzione o editing su un foglio vero, con le correzioni sopra la riga.
 * - Anteprima del preventivatore senza prezzi e area autore esplorabile con
 *   dati dimostrativi dichiarati.
 *
 * Nessun portfolio, nessuna recensione, nessuna persona: servono materiali
 * reali e autorizzati (vedi docs/design-fase-5/README.md).
 * Stile in app/varianti/arte.css sotto `.hp-arte`.
 */
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import Link from "@/components/editorial/link";
import { MobileCta } from "@/components/editorial/landing-sections";
import { services, workflow } from "@/lib/editorial-content";
import { HOME_FAQ } from "@/lib/home-faq";
import { defaultConsultationCatalog, consultationPriceLabel } from "@/lib/consultations";
import { AssistantLauncher } from "./assistant-launcher";
import { RossoBlu } from "./rosso-blu";
import { AnteprimaPreventivo, AreaAutoreDemo } from "./arte-client";
import { FOTO } from "./varianti-foto";
import { DEMO_TEXT, HERO, PENCILS_LEAD, PATHS, FAMIGLIA, SERVICE_BLURB, QUOTE_FACTORS, TRUST, calamoRows } from "./home-copy";

/** Sottolineatura a mano libera, in corallo: si traccia quando la parola entra in vista. */
function Sottolineato({ children }: { children: React.ReactNode }) {
  return (
    <span className="ar-sotto">
      {children}
      <svg viewBox="0 0 220 18" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path pathLength={1} d="M3 12c38-6 92-9 140-7 26 1 50 3 74 6" />
        <path pathLength={1} d="M24 15c40-3 96-4 150-1" />
      </svg>
    </span>
  );
}

/** Parentesi quadra a margine, il segno con cui l'editor isola un passaggio. */
function Parentesi({ className }: { className?: string }) {
  return (
    <svg className={"ar-parentesi " + (className ?? "")} viewBox="0 0 24 120" aria-hidden="true" focusable="false">
      <path pathLength={1} d="M20 4c-8 0-11 2-11 8v96c0 6 3 8 11 8" />
    </svg>
  );
}

function Hero() {
  const parole = HERO.title.replace(/\.$/, "").split(" ");
  const ultima = parole.pop();
  return (
    <section className="ar-hero" aria-labelledby="hp-hero-title">
      <div className="hp-wrap ar-hero__grid">
        <div className="ar-hero__copy">
          <h1 id="hp-hero-title" className="ar-display">
            {parole.join(" ")} <Sottolineato>{ultima}</Sottolineato>.
          </h1>
          <p className="ar-hero__lead">{HERO.lead}</p>
          <div className="ar-hero__actions" data-testid="hero-actions">
            <Link href="/preventivo" className="hp-btn hp-btn--primary">Calcola il tuo preventivo</Link>
            <Link href="/analisi-manoscritto" className="hp-btn ar-btn--chiaro">Analizza il tuo testo</Link>
          </div>
          <ul className="ar-hero__facts">
            {HERO.facts.map((f) => <li key={f}>{f}</li>)}
          </ul>
        </div>
        <div className="ar-hero__art">
          <figure className="ar-hero__libro">
            <Image
              src="/images/fase5/pagina-impaginata.webp"
              alt="Un libro aperto con le pagine composte su due colonne"
              width={925}
              height={650}
              sizes="(max-width: 1024px) 90vw, 46vw"
              priority
            />
            <figcaption>Foto di Dr. Marcus Gossler · CC BY-SA 3.0, Wikimedia Commons (scontornata)</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}

function Pencils() {
  return (
    <section className="ar-sez ar-pencils" aria-labelledby="hp-pencils-title">
      <div className="hp-wrap ar-pencils__grid">
        <header className="ar-head">
          <p className="ar-num">01</p>
          <h2 id="hp-pencils-title" className="ar-title">Correggere non è <em>editare</em>.</h2>
          <p>{PENCILS_LEAD}</p>
          <div className="ar-pencils__links">
            <Link href="/servizi/correzione-bozze" className="hp-link hp-link--rosso">La correzione bozze</Link>
            <Link href="/servizi/editing" className="hp-link hp-link--blu">L’editing</Link>
          </div>
        </header>
        <div className="ar-foglio">
          <Parentesi className="ar-foglio__parentesi" />
          <RossoBlu />
          <p className="ar-nota">Testo dimostrativo, scritto per questo confronto. La correzione di bozze tocca solo gli errori oggettivi; le scelte di stile sono editing.</p>
        </div>
      </div>
    </section>
  );
}

const PATH_FOTO = ["manoscrittoDettaglio", "penna", "caratteri"] as const;
const PATH_CTA = ["Calcola per il tuo libro", "Parti dalla tua idea", "Scegli il servizio"];
const PATH_TONO = ["bordeaux", "salvia", "sabbia"] as const;

function Paths() {
  return (
    <section className="ar-sez ar-paths" aria-labelledby="hp-paths-title">
      <div className="hp-wrap">
        <header className="ar-head ar-head--riga">
          <p className="ar-num">02</p>
          <h2 id="hp-paths-title" className="ar-title">Da dove parti?</h2>
        </header>
        <ul className="ar-paths__lista">
          {PATHS.map(({ title, text, href }, i) => {
            const f = FOTO[PATH_FOTO[i]!];
            return (
              <li key={href} data-tono={PATH_TONO[i]}>
                <Link href={href} className="ar-path">
                  <span className="ar-path__foto">
                    <Image src={f.src} alt={f.alt} width={f.w} height={f.h} sizes="(max-width: 760px) 100vw, 33vw" />
                  </span>
                  <span className="ar-path__corpo">
                    <span className="ar-path__n" aria-hidden="true">{["I", "II", "III"][i]}</span>
                    <strong>{title}</strong>
                    <span>{text}</span>
                    <span className="ar-path__cta">{PATH_CTA[i]} <ArrowUpRight size={18} aria-hidden /></span>
                  </span>
                </Link>
                <small className="ar-credito">{f.credit}</small>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function Kalamos() {
  const rows = calamoRows();
  return (
    <section className="ar-sez ar-calamo" id="analisi-gratuita" aria-labelledby="hp-calamo-title">
      <div className="hp-wrap ar-calamo__grid">
        <div className="ar-calamo__copy">
          <p className="ar-num">03</p>
          <h2 id="hp-calamo-title" className="ar-title">Il tuo manoscritto è pronto per il prossimo passo?</h2>
          <p><strong className="ar-calamo__nome">Kalamos</strong> è la nostra analisi gratuita: incolla un capitolo o carica un file e in pochi secondi vedi le misure che un editor guarda per prime. Senza registrazione.</p>
          <ol className="ar-passi">
            <li><strong>Incolli il testo.</strong> Resta nel tuo browser: non viene inviato né salvato.</li>
            <li><strong>Leggi le misure.</strong> Subito, con una spiegazione per ogni numero.</li>
            <li><strong>Decidi tu il seguito.</strong> Report via email, parere di un editor o preventivo.</li>
          </ol>
          <Link href="/analisi-manoscritto" className="hp-btn hp-btn--primary">Analizza il tuo testo</Link>
          <p className="ar-calamo__fine">Sono misure, non una valutazione editoriale né una verifica sull’uso di intelligenza artificiale.</p>
        </div>
        {rows.length > 0 && (
          <figure className="ar-strumento">
            <div className="ar-strumento__barra" aria-hidden="true">
              <span>Kalamos</span>
              <span>analisi nel browser</span>
            </div>
            <div className="ar-strumento__corpo">
              <blockquote className="ar-strumento__testo">{DEMO_TEXT}</blockquote>
              <dl>
                {rows.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <figcaption>Le misure del paragrafo dimostrativo, calcolate da Kalamos con lo stesso motore dello strumento.</figcaption>
          </figure>
        )}
      </div>
    </section>
  );
}

function Services() {
  return (
    <section className="ar-sez ar-services" aria-labelledby="hp-services-title">
      <div className="hp-wrap">
        <header className="ar-head ar-head--riga">
          <p className="ar-num">04</p>
          <h2 id="hp-services-title" className="ar-title">Sette mestieri del libro, un solo referente.</h2>
          <p>Scegli un servizio o l’intero percorso. Ogni lavorazione ha un responsabile e passa dalla tua approvazione.</p>
        </header>
        <div className="ar-rivista">
          <figure className="ar-rivista__copertina">
            <Image src="/images/editorial-hero.webp" alt="Un volume rilegato corallo accanto a una pila di fogli scritti a mano" width={1000} height={1000} sizes="(max-width: 760px) 100vw, 40vw" />
            <figcaption>
              <span>Dal testo al libro</span>
              <small>Immagine illustrativa dell’archivio del progetto, non un libro pubblicato</small>
            </figcaption>
          </figure>
          <ul className="ar-rivista__voci">
            {services.map((s, i) => (
              <li key={s.slug} data-famiglia={FAMIGLIA[s.slug] ?? "testo"}>
                <Link href={`/servizi/${s.slug}`}>
                  <span className="ar-rivista__n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                  <strong>{s.slug === "ghostwriting" ? "Scrittura e ghostwriting" : s.title}</strong>
                  <span>{SERVICE_BLURB[s.slug] ?? s.lead}</span>
                  <span className="ar-segnalibro" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <Link href="/servizi" className="hp-link">Tutti i servizi</Link>
      </div>
    </section>
  );
}

function QuoteSection() {
  return (
    <section className="ar-sez ar-quote" aria-labelledby="hp-quote-title">
      <div className="hp-wrap ar-quote__grid">
        <header className="ar-head">
          <p className="ar-num">05</p>
          <h2 id="hp-quote-title" className="ar-title">Ogni libro è diverso. Anche il suo preventivo.</h2>
          <p>Il prezzo dipende da come è fatto il tuo progetto. Configuralo in pochi minuti: ottieni una stima subito, senza lasciare dati, e se vuoi un preventivo verificato dal team.</p>
          <dl className="ar-fattori">
            {QUOTE_FACTORS.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="ar-quote__actions">
            <AssistantLauncher />
          </div>
        </header>
        <AnteprimaPreventivo />
      </div>
    </section>
  );
}

function Method() {
  return (
    <section className="ar-sez ar-method" aria-labelledby="hp-method-title">
      <div className="hp-wrap">
        <header className="ar-head ar-head--riga">
          <p className="ar-num">06</p>
          <h2 id="hp-method-title" className="ar-title">Come lavoriamo.</h2>
          <p>Un processo scritto prima di iniziare, una persona di riferimento e uno spazio online dove vedi a che punto è il tuo libro.</p>
        </header>
        <ol className="ar-fasi">
          {workflow.map(([t, d], i) => (
            <li key={t}>
              <span className="ar-fasi__n" aria-hidden="true">{i + 1}</span>
              <strong>{t}</strong>
              <p>{d}</p>
            </li>
          ))}
        </ol>
        <AreaAutoreDemo />
        <dl className="ar-fiducia">
          {TRUST.map(({ title, text }) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
        <div className="ar-method__links">
          <Link href="/come-funziona" className="hp-link hp-link--light">Come funziona, fase per fase</Link>
          <Link href="/chi-siamo" className="hp-link hp-link--light">Chi siamo</Link>
        </div>
      </div>
    </section>
  );
}

function Consultations() {
  const catalog = defaultConsultationCatalog;
  const f = FOTO.scrivania;
  return (
    <section className="ar-sez ar-consult" id="consulenze" aria-labelledby="hp-consult-title">
      <div className="hp-wrap ar-consult__grid">
        <div className="ar-consult__lato">
          <header className="ar-head">
            <p className="ar-num">07</p>
            <h2 id="hp-consult-title" className="ar-title">Un professionista al tuo fianco, prima di decidere.</h2>
            <p>Il colloquio conoscitivo è gratuito; per un parere professionale sul testo c’è la consulenza con un editor.</p>
          </header>
          <figure className="ar-consult__foto">
            <Image src={f.src} alt={f.alt} width={f.w} height={f.h} sizes="(max-width: 900px) 100vw, 36vw" />
            <figcaption>{f.credit}</figcaption>
          </figure>
        </div>
        <ol className="ar-consult__lista">
          {catalog.items.filter((c) => c.active).map((c) => (
            <li key={c.key} className={c.free ? "is-free" : undefined}>
              <p className="ar-consult__prezzo">{consultationPriceLabel(c, catalog)}</p>
              <h3>{c.title}</h3>
              <p className="ar-consult__chi">{c.who}</p>
              <p>{c.description}</p>
              <Link href={`/contatti?motivo=consulenza&tipo=${c.key}`} className="hp-link">
                {c.free ? "Richiedi il colloquio" : "Richiedi la consulenza"}
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section className="ar-sez ar-faq" aria-labelledby="hp-faq-title">
      <div className="hp-wrap ar-faq__grid">
        <header className="ar-head">
          <p className="ar-num">08</p>
          <h2 id="hp-faq-title" className="ar-title">Prima di iniziare.</h2>
          <p>Non trovi la risposta? <Link href="/contatti" className="hp-link">Scrivici</Link></p>
        </header>
        <div className="ar-faq__lista">
          {HOME_FAQ.map((q) => (
            <details key={q.q}>
              <summary>{q.q}</summary>
              <p>{q.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="ar-final" aria-labelledby="hp-final-title">
      <Image className="ar-final__sfondo" src="/images/fase5/biblioteca.webp" alt="" width={1280} height={850} sizes="100vw" />
      <div className="hp-wrap ar-final__inner">
        <h2 id="hp-final-title" className="ar-display ar-display--md">
          Il prossimo capitolo è <Sottolineato>il tuo</Sottolineato>.
        </h2>
        <div className="ar-final__actions">
          <Link href="/preventivo" className="hp-btn hp-btn--primary">Calcola il tuo preventivo</Link>
          <Link href="/analisi-manoscritto" className="hp-btn ar-btn--chiaro">Analizza il tuo testo</Link>
          <Link href="/contatti?motivo=consulenza&tipo=conoscitivo" className="hp-link hp-link--light">Richiedi un colloquio gratuito</Link>
        </div>
        <small className="ar-credito ar-credito--chiaro">Biblioteca di Görlitz, foto di Ralf Roletschek · CC BY 3.0, Wikimedia Commons (ricolorata)</small>
      </div>
    </section>
  );
}

export function ArteHomePage() {
  return (
    <div className="hp hp-arte">
      <Hero />
      <Pencils />
      <Paths />
      <Kalamos />
      <Services />
      <QuoteSection />
      <Method />
      <Consultations />
      <Faq />
      <FinalCta />
      <MobileCta />
    </div>
  );
}
