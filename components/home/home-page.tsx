/**
 * Homepage Proemios — identità della fase 3 (dicembre 2026), evoluzione
 * della fase 2: stessa struttura e stessi testi, tavolozza corallo, avorio,
 * blu notte e prugna con tinte di lavoro (lilla, salvia, pesca).
 *
 * L'idea di marca: la matita rosso-blu dell'editor. Il rosso segna la
 * correzione e l'azione, il blu l'editing, il blu notte è la voce
 * autorevole, l'avorio la carta. Il monogramma (la P costruita come segno
 * di paragrafo) è la grande forma della testata.
 *
 * Componente server: JavaScript solo per il confronto rosso/blu, la barra
 * del telefono e l'assistente del preventivo. Stile in app/home.css sotto
 * `.hp`, token in app/design-system.css.
 *
 * Nessun prezzo pubblico: la sezione preventivo spiega da cosa dipende il
 * costo e porta al preventivatore, che calcola dal listino lato server.
 * Nessuna immagine stock, nessun libro inventato: si mostra il lavoro sulla
 * pagina e le misure reali di un paragrafo dimostrativo. Le varianti di fase 4
 * (/varianti/a|b|c, solo anteprima) aggiungono fotografie con fonte e licenza.
 */
import { ArrowUpRight } from "lucide-react";
import Link from "@/components/editorial/link";
import { MobileCta } from "@/components/editorial/landing-sections";
import { services, workflow } from "@/lib/editorial-content";
import { HOME_FAQ } from "@/lib/home-faq";
import { defaultConsultationCatalog, consultationPriceLabel } from "@/lib/consultations";
import { BRAND_MARK } from "@/lib/brand-mark";
import { JsonLd, faqJsonLd } from "@/lib/seo";
import { AssistantLauncher } from "./assistant-launcher";
import { RossoBlu } from "./rosso-blu";
import { HeroStudio } from "./hero-studio";
import { FOTO, type Variante } from "./varianti-foto";
import Image from "next/image";
import { HERO, PENCILS_LEAD, PATHS, FAMIGLIA, SERVICE_BLURB, QUOTE_FACTORS, TRUST, calamoRows } from "./home-copy";
import { ArteHomePage } from "./arte";

/**
 * Fotografia delle varianti di fase 4 (solo /varianti/*): la homepage
 * pubblica non passa `v` e resta identica. Ogni immagine porta la fonte e la
 * licenza in didascalia; ciò che è illustrativo o di prova lo dice.
 */
function Foto({ id, className, sizes }: { id: keyof typeof FOTO; className?: string; sizes: string }) {
  const f = FOTO[id];
  return (
    <figure className={"hp-v-foto " + (className ?? "")}>
      <Image src={f.src} alt={f.alt} width={f.w} height={f.h} sizes={sizes} />
      <figcaption>{f.credit}</figcaption>
    </figure>
  );
}

/** Il monogramma in grande: aste nel blu della testata, occhiello rosso. */
function Monogram({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox={BRAND_MARK.viewBox} aria-hidden="true" focusable="false">
      <path className="hp-mono__stems" d={BRAND_MARK.stems} />
      <path className="hp-mono__bowl" d={BRAND_MARK.bowl} />
    </svg>
  );
}

function Hero({ v }: { v?: Variante }) {
  return (
    <section className="hp-hero" aria-labelledby="hp-hero-title">
      <div className="hp-wrap hp-hero__grid">
        <div className="hp-hero__copy">
          <h1 id="hp-hero-title" className="hp-display">
            {HERO.title}
          </h1>
          <p className="hp-hero__lead">
            {HERO.lead}
          </p>
          <div className="hp-hero__actions" data-testid="hero-actions">
            <Link href="/preventivo" className="hp-btn hp-btn--primary">
              Calcola il tuo preventivo
            </Link>
            <Link href="/analisi-manoscritto" className="hp-btn hp-btn--ghost">
              Analizza il tuo testo
            </Link>
          </div>
          <ul className="hp-hero__facts">
            {HERO.facts.map((f) => <li key={f}>{f}</li>)}
          </ul>
        </div>
        <div className="hp-hero__art">
          {/* Il percorso dal manoscritto al libro, in sei fasi (ottobre 2026). */}
          <HeroStudio foto={Boolean(v)} />
        </div>
      </div>
    </section>
  );
}

function Pencils({ v }: { v?: Variante }) {
  return (
    <section className="hp-section hp-pencils" aria-labelledby="hp-pencils-title">
      <div className="hp-wrap hp-pencils__grid">
        <header className="hp-head">
          <h2 id="hp-pencils-title" className="hp-title">Correggere non è editare.</h2>
          <p>
            {PENCILS_LEAD}
          </p>
          <div className="hp-pencils__links">
            <Link href="/servizi/correzione-bozze" className="hp-link hp-link--rosso">La correzione bozze</Link>
            <Link href="/servizi/editing" className="hp-link hp-link--blu">L’editing</Link>
          </div>
          {v && <Foto id="manoscritto" className="hp-v-foto--pencils" sizes="(max-width: 900px) 100vw, 34vw" />}
        </header>
        <div>
          <RossoBlu />
          <p className="hp-note">Testo dimostrativo, scritto per questo confronto.</p>
        </div>
      </div>
    </section>
  );
}

function Paths() {
  return (
    <section className="hp-section hp-paths" aria-labelledby="hp-paths-title">
      <div className="hp-wrap hp-paths__grid">
        <h2 id="hp-paths-title" className="hp-title">Da dove parti?</h2>
        <ul className="hp-rows">
          {PATHS.map(({ title, text, href }) => (
            <li key={href}>
              <Link href={href} className="hp-row">
                <strong>{title}</strong>
                <span>{text}</span>
                <ArrowUpRight size={22} aria-hidden className="hp-row__arrow" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Kalamos({ v }: { v?: Variante }) {
  const rows = calamoRows();
  return (
    <section className="hp-section hp-calamo" id="analisi-gratuita" aria-labelledby="hp-calamo-title">
      <div className="hp-wrap hp-calamo__grid">
        <div className="hp-calamo__copy">
          <h2 id="hp-calamo-title" className="hp-title hp-title--light">Il tuo manoscritto è pronto per il prossimo passo?</h2>
          <p><strong className="hp-calamo__name">Kalamos</strong> è la nostra analisi gratuita: incolla un capitolo o carica un file e in pochi secondi vedi le misure che un editor guarda per prime. Senza registrazione.</p>
          <ol className="hp-steps">
            <li><span><strong>Incolli il testo.</strong> Resta nel tuo browser: non viene inviato né salvato.</span></li>
            <li><span><strong>Leggi le misure.</strong> Subito, con una spiegazione per ogni numero.</span></li>
            <li><span><strong>Decidi tu il seguito.</strong> Report via email, parere di un editor o preventivo.</span></li>
          </ol>
          <Link href="/analisi-manoscritto" className="hp-btn hp-btn--primary">Analizza il tuo testo</Link>
          <p className="hp-calamo__fine">Sono misure, non una valutazione editoriale né una verifica sull’uso di intelligenza artificiale.</p>
        </div>
        {v && <Foto id="penna" className="hp-v-foto--calamo" sizes="(max-width: 900px) 100vw, 40vw" />}
        {rows.length > 0 && (
          <figure className="hp-specimen">
            <figcaption>Le misure del paragrafo qui sopra, calcolate da Kalamos</figcaption>
            <dl>
              {rows.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </figure>
        )}
      </div>
    </section>
  );
}

function Services({ v }: { v?: Variante }) {
  return (
    <section className="hp-section hp-services" aria-labelledby="hp-services-title">
      <div className="hp-wrap">
        <header className="hp-head hp-head--wide">
          <h2 id="hp-services-title" className="hp-title">Sette mestieri del libro, un solo referente.</h2>
          <p>Scegli un servizio o l’intero percorso. Ogni lavorazione ha un responsabile e passa dalla tua approvazione.</p>
        </header>
        {v && <Foto id="caratteri" className="hp-v-foto--services" sizes="(max-width: 900px) 100vw, 40vw" />}
        <ul className="hp-catalog">
          {services.map((s) => (
            <li key={s.slug} data-famiglia={FAMIGLIA[s.slug] ?? "testo"}>
              <Link href={`/servizi/${s.slug}`}>
                <strong>{s.slug === "ghostwriting" ? "Scrittura e ghostwriting" : s.title}</strong>
                <span>{SERVICE_BLURB[s.slug] ?? s.lead}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/servizi" className="hp-link">Tutti i servizi</Link>
      </div>
    </section>
  );
}

function QuoteSection() {
  return (
    <section className="hp-section hp-quote" aria-labelledby="hp-quote-title">
      <Monogram className="hp-quote__mono" />
      <div className="hp-wrap hp-quote__grid">
        <header className="hp-head">
          <h2 id="hp-quote-title" className="hp-title hp-title--light">Ogni libro è diverso. Anche il suo preventivo.</h2>
          <p>Il prezzo dipende da come è fatto il tuo progetto. Configuralo in pochi minuti: ottieni una stima subito, senza lasciare dati, e se vuoi un preventivo verificato dal team.</p>
          <div className="hp-quote__actions">
            <Link href="/preventivo" className="hp-btn hp-btn--notte">Scopri quanto costa il tuo progetto</Link>
            <AssistantLauncher />
          </div>
        </header>
        <dl className="hp-factors">
          {QUOTE_FACTORS.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Method({ v }: { v?: Variante }) {
  return (
    <section className="hp-section hp-method" aria-labelledby="hp-method-title">
      <div className="hp-wrap">
        <header className="hp-head hp-head--wide">
          <h2 id="hp-method-title" className="hp-title">Come lavoriamo.</h2>
          <p>Un processo scritto prima di iniziare, una persona di riferimento e uno spazio online dove vedi a che punto è il tuo libro.</p>
        </header>
        <ol className="hp-timeline">
          {workflow.map(([t, d], i) => (
            <li key={t}>
              <span className="hp-timeline__n" aria-hidden>{i + 1}</span>
              <strong>{t}</strong>
              <p>{d}</p>
            </li>
          ))}
        </ol>
        {v && <Foto id="piattaforma" className="hp-v-foto--method" sizes="(max-width: 900px) 100vw, 60vw" />}
        <dl className="hp-trust">
          {TRUST.map(({ title, text }) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
        <div className="hp-method__links">
          <Link href="/come-funziona" className="hp-link">Come funziona, fase per fase</Link>
          <Link href="/chi-siamo" className="hp-link">Chi siamo</Link>
        </div>
      </div>
    </section>
  );
}

function Consultations({ v }: { v?: Variante }) {
  const catalog = defaultConsultationCatalog;
  return (
    <section className="hp-section hp-consult" id="consulenze" aria-labelledby="hp-consult-title">
      <div className="hp-wrap">
        <header className="hp-head hp-head--wide">
          <h2 id="hp-consult-title" className="hp-title">Un professionista al tuo fianco, prima di decidere.</h2>
          <p>Il colloquio conoscitivo è gratuito; per un parere professionale sul testo c’è la consulenza con un editor.</p>
        </header>
        {v && <Foto id="scrivania" className="hp-v-foto--consult" sizes="(max-width: 900px) 100vw, 40vw" />}
        <div className="hp-consult__grid">
          {catalog.items.filter((c) => c.active).map((c) => (
            <article key={c.key} className={"hp-consult__item" + (c.free ? " is-free" : "")}>
              <p className="hp-consult__price">{consultationPriceLabel(c, catalog)}</p>
              <h3>{c.title}</h3>
              <p className="hp-consult__who">{c.who}</p>
              <p>{c.description}</p>
              <Link href={`/contatti?motivo=consulenza&tipo=${c.key}`} className="hp-link">
                {c.free ? "Richiedi il colloquio" : "Richiedi la consulenza"}
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section className="hp-section hp-faq" aria-labelledby="hp-faq-title">
      <div className="hp-wrap hp-faq__grid">
        <header className="hp-head">
          <h2 id="hp-faq-title" className="hp-title">Prima di iniziare.</h2>
          <p>Non trovi la risposta? <Link href="/contatti" className="hp-link">Scrivici</Link></p>
        </header>
        <div className="hp-faq__list">
          {HOME_FAQ.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="hp-final" aria-labelledby="hp-final-title">
      <div className="hp-wrap hp-final__inner">
        <h2 id="hp-final-title" className="hp-display hp-display--md">Il prossimo capitolo è il tuo.</h2>
        <div className="hp-final__actions">
          <Link href="/preventivo" className="hp-btn hp-btn--primary">Calcola il tuo preventivo</Link>
          <Link href="/analisi-manoscritto" className="hp-btn hp-btn--ghost">Analizza il tuo testo</Link>
          <Link href="/contatti?motivo=consulenza&tipo=conoscitivo" className="hp-link hp-link--light">Richiedi un colloquio gratuito</Link>
        </div>
      </div>
    </section>
  );
}

export function HomePage({ variante }: { variante?: Variante } = {}) {
  const v = variante;
  // Fase 5 (/varianti/d, solo anteprima): stessi testi e stesso ordine, composizione propria.
  if (v === "d") return <ArteHomePage />;
  return (
    <div className="hp" data-variante={v}>
      {!v && <JsonLd data={faqJsonLd(HOME_FAQ)} />}
      <Hero v={v} />
      <Pencils v={v} />
      <Paths />
      <Kalamos v={v} />
      <Services v={v} />
      <QuoteSection />
      <Method v={v} />
      <Consultations v={v} />
      <Faq />
      <FinalCta />
      <MobileCta />
    </div>
  );
}
