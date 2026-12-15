/**
 * Homepage Proemios (redesign dicembre 2026).
 *
 * Componente server: niente JavaScript per la composizione, solo i pochi
 * pezzi interattivi esistenti (barra mobile). Stile in app/home.css, sotto
 * `.hp`, con i token di app/design-system.css: le regole storiche delle
 * altre pagine non la toccano.
 *
 * Nessun prezzo pubblico: la sezione preventivo spiega da cosa dipende il
 * costo e porta al preventivatore, che calcola dal listino lato server.
 */
import Image from "next/image";
import { ArrowRight, ArrowUpRight, BookOpen, PenLine, Wrench, ShieldCheck, Lock, CheckCircle2, Users } from "lucide-react";
import Link from "@/components/editorial/link";
import { MobileCta } from "@/components/editorial/landing-sections";
import { services, workflow } from "@/lib/editorial-content";
import { HOME_FAQ } from "@/lib/home-faq";
import { defaultConsultationCatalog, consultationPriceLabel } from "@/lib/consultations";
import { JsonLd, faqJsonLd } from "@/lib/seo";
import { AssistantLauncher } from "./assistant-launcher";

function Kicker({ children, tone }: { children: React.ReactNode; tone?: "light" }) {
  return <p className={"hp-kicker" + (tone ? " hp-kicker--light" : "")}>{children}</p>;
}

function Hero() {
  return (
    <section className="hp-hero" aria-labelledby="hp-hero-title">
      <div className="hp-wrap hp-hero__grid">
        <div className="hp-hero__copy">
          <Kicker tone="light">Studio editoriale · dall’idea al libro</Kicker>
          <h1 id="hp-hero-title" className="hp-display">
            Dai forma alla tua <em>storia.</em>
          </h1>
          <p className="hp-hero__lead">
            Scrittura, editing e pubblicazione. Professionisti al tuo fianco per trasformare
            un’idea o un manoscritto nel libro che desideri.
          </p>
          <div className="hp-hero__actions" data-testid="hero-actions">
            <Link href="/preventivo" className="hp-btn hp-btn--primary">
              Calcola il tuo preventivo <ArrowRight size={18} aria-hidden />
            </Link>
            <Link href="/analisi-manoscritto" className="hp-btn hp-btn--ghost">
              Analizza il tuo testo
            </Link>
          </div>
          <ul className="hp-hero__facts">
            <li>I diritti restano tuoi</li>
            <li>Stima senza lasciare dati</li>
            <li>Ogni fase la approvi tu</li>
          </ul>
        </div>
        <HeroComposition />
      </div>
    </section>
  );
}

/** Dall’idea al libro, in tre fogli allineati: manoscritto annotato, pagina composta, copertina. */
function HeroComposition() {
  return (
    <figure className="hp-stage" aria-label="Dal manoscritto al libro: una pagina annotata, la stessa pagina composta e la copertina finita">
      <div className="hp-stage__step hp-stage__step--draft" aria-hidden="true">
        <span className="hp-stage__tag">01 · Manoscritto</span>
        <div className="hp-stage__sheet">
          <p>
            Quando tornò al paese, <del>lui</del> si accorse che tutto era cambiato<ins>.</ins>{" "}
            <del>ma anche tutto era rimasto uguale.</del> <ins>Eppure riconosceva ogni angolo.</ins>
          </p>
          <p>
            Le case erano sempre <del>li</del><ins>lì</ins>. La piazza <del>era sempre quella piazza che</del>{" "}
            <ins>conservava le voci che</ins> ricordava.
          </p>
          <span className="hp-stage__note">ritmo: due frasi, non una</span>
        </div>
      </div>
      <div className="hp-stage__step" aria-hidden="true">
        <span className="hp-stage__tag">02 · Pagina</span>
        <div className="hp-stage__sheet hp-stage__sheet--set">
          <span className="hp-stage__chapter">Capitolo primo</span>
          <span className="hp-stage__title">Il ritorno</span>
          <p>
            <span className="hp-stage__drop">Q</span>uando tornò al paese si accorse che tutto era
            cambiato. Eppure riconosceva ogni angolo.
          </p>
          <p>Le case erano ancora lì. La piazza conservava le voci che ricordava.</p>
          <span className="hp-stage__folio">— 9 —</span>
        </div>
      </div>
      <div className="hp-stage__step" aria-hidden="true">
        <span className="hp-stage__tag">03 · Libro</span>
        <div className="hp-stage__book">
          <span className="hp-stage__book-rule" />
          <span className="hp-stage__book-title">Il ritorno</span>
          <span className="hp-stage__book-author">Romanzo</span>
          <span className="hp-stage__book-mark">PROEMIOS</span>
        </div>
      </div>
      <figcaption>Testo e copertina dimostrativi, creati per questa pagina.</figcaption>
    </figure>
  );
}

function Paths() {
  const entries = [
    { icon: BookOpen, n: "01", title: "Ho già scritto un libro", text: "Editing o correzione, poi copertina, impaginazione e pubblicazione: scegli tu fin dove arrivare.", href: "/preventivo?stato=finito-da-revisionare", cta: "Parti dal manoscritto" },
    { icon: PenLine, n: "02", title: "Voglio scrivere un libro", text: "Da appunti, ricordi o un’idea: lo costruiamo insieme, per fasi, con la tua voce.", href: "/preventivo?stato=solo-materiali&tipo=memoir", cta: "Parti dall’idea" },
    { icon: Wrench, n: "03", title: "Mi serve un servizio editoriale", text: "Una sola lavorazione — correzione, editing, copertina, impaginazione o ebook — senza pacchetti aggiunti.", href: "/preventivo?singolo=1", cta: "Scegli il servizio" },
  ] as const;
  return (
    <section className="hp-section hp-paths" aria-labelledby="hp-paths-title">
      <div className="hp-wrap">
        <header className="hp-head">
          <Kicker>Da dove parti</Kicker>
          <h2 id="hp-paths-title" className="hp-title">Tre ingressi, <em>un percorso</em> su misura.</h2>
        </header>
        <div className="hp-paths__grid">
          {entries.map(({ icon: Icon, n, title, text, href, cta }) => (
            <Link key={href} href={href} className="hp-path">
              <span className="hp-path__n">{n}</span>
              <Icon size={28} aria-hidden className="hp-path__icon" />
              <h3>{title}</h3>
              <p>{text}</p>
              <span className="hp-path__cta">{cta} <ArrowRight size={16} aria-hidden /></span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function Demonstration() {
  return (
    <section className="hp-section hp-demo" aria-labelledby="hp-demo-title">
      <div className="hp-wrap">
        <header className="hp-head hp-head--split">
          <div>
            <Kicker>Il lavoro sulla pagina</Kicker>
            <h2 id="hp-demo-title" className="hp-title">Correzione o editing? <em>La differenza</em> si vede.</h2>
          </div>
          <p>Lo stesso paragrafo, due interventi diversi. La correzione bozze sistema la forma; l’editing lavora su ritmo, chiarezza e struttura. In entrambi i casi la decisione finale resta tua.</p>
        </header>
        <div className="hp-demo__original">
          <span className="hp-demo__label">Originale</span>
          <p>Quando tornò al paese, lui si accorse che tutto era cambiato, ma anche tutto era rimasto uguale. Le case erano sempre li. E la piazza era sempre quella piazza che lui conosceva così bene.</p>
        </div>
        <div className="hp-demo__grid">
          <article className="hp-demo__card">
            <span className="hp-demo__label">Correzione bozze</span>
            <p>
              Quando tornò al paese<del>,</del> <del>lui</del> si accorse che tutto era cambiato, ma anche tutto era rimasto uguale. Le case erano sempre <del>li</del><ins>lì</ins>. <del>E</del> <ins>La</ins> piazza era sempre quella piazza che <del>lui</del> conosceva così bene.
            </p>
            <ul>
              <li>Refusi e accenti</li>
              <li>Punteggiatura e uniformità</li>
              <li>Nessun intervento sullo stile</li>
            </ul>
            <Link href="/servizi/correzione-bozze" className="hp-link">La correzione bozze <ArrowRight size={16} aria-hidden /></Link>
          </article>
          <article className="hp-demo__card hp-demo__card--accent">
            <span className="hp-demo__label">Editing</span>
            <p>
              Quando tornò al paese, <ins>gli sembrò che tutto fosse diverso. Eppure riconosceva ogni angolo.</ins> Le case erano ancora lì. <ins>La piazza conservava le voci e le ombre che ricordava.</ins>
            </p>
            <ul>
              <li>Ritmo e chiarezza delle frasi</li>
              <li>Ripetizioni e coerenza</li>
              <li>Proposte discusse con l’autore</li>
            </ul>
            <Link href="/servizi/editing" className="hp-link">L’editing <ArrowRight size={16} aria-hidden /></Link>
          </article>
        </div>
        <p className="hp-note">Testo dimostrativo, creato per questo confronto.</p>
      </div>
    </section>
  );
}

function Services() {
  const blurb: Record<string, string> = {
    "correzione-bozze": "L’ultima cura prima della stampa: refusi, punteggiatura, uniformità.",
    editing: "Ritmo, struttura e chiarezza, con la tua voce al centro.",
    ghostwriting: "Scriviamo con te il libro che hai in mente, dalle interviste al manoscritto.",
    impaginazione: "Pagine equilibrate e leggibili, per la carta e per il digitale.",
    copertina: "Una copertina originale che racconta il libro a colpo d’occhio.",
    pubblicazione: "ISBN, metadati e caricamento sui canali concordati.",
    promozione: "Un’uscita pensata: materiali, presentazione e primi lettori.",
  };
  return (
    <section className="hp-section hp-services" aria-labelledby="hp-services-title">
      <div className="hp-wrap hp-services__grid">
        <header className="hp-head hp-services__head">
          <Kicker>Servizi</Kicker>
          <h2 id="hp-services-title" className="hp-title">Tutto ciò che serve a un libro <em>fatto bene.</em></h2>
          <p>Scegli un singolo servizio o l’intero percorso. Ogni lavorazione ha un responsabile e passa dalla tua approvazione.</p>
          <Link href="/servizi" className="hp-link">Tutti i servizi <ArrowRight size={16} aria-hidden /></Link>
        </header>
        <ol className="hp-index">
          {services.map((s, i) => (
            <li key={s.slug}>
              <Link href={`/servizi/${s.slug}`}>
                <span className="hp-index__n">{String(i + 1).padStart(2, "0")}</span>
                <span className="hp-index__body">
                  <strong>{s.slug === "ghostwriting" ? "Scrittura e ghostwriting" : s.title}</strong>
                  <span>{blurb[s.slug] ?? s.lead}</span>
                </span>
                <ArrowUpRight size={20} aria-hidden className="hp-index__arrow" />
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Calamo() {
  const metrics = [
    ["Lunghezza", "Parole, battute e cartelle editoriali"],
    ["Ritmo", "Lunghezza media delle frasi e frasi molto lunghe"],
    ["Leggibilità", "Indice Gulpease, spiegato per il tuo genere"],
    ["Lessico", "Varietà delle parole e ripetizioni più frequenti"],
    ["Stile", "Avverbi in -mente e quota di dialogo"],
  ];
  return (
    <section className="hp-section hp-calamo" id="analisi-gratuita" aria-labelledby="hp-calamo-title">
      <div className="hp-wrap hp-calamo__grid">
        <div className="hp-calamo__copy">
          <Kicker tone="light">Calamo · analisi gratuita del testo</Kicker>
          <h2 id="hp-calamo-title" className="hp-title hp-title--light">Il tuo manoscritto è pronto per il <em>prossimo passo?</em></h2>
          <p>Incolla un capitolo o carica un file: in pochi secondi vedi le misure che un editor guarda per prime. Gratis, senza registrazione.</p>
          <ol className="hp-steps">
            <li><span><strong>Incolli il testo.</strong> Resta nel tuo browser: non viene inviato né salvato.</span></li>
            <li><span><strong>Leggi le statistiche.</strong> Subito, con una spiegazione per ogni numero.</span></li>
            <li><span><strong>Decidi tu il seguito.</strong> Report via email, parere di un editor o preventivo.</span></li>
          </ol>
          <div className="hp-calamo__actions">
            <Link href="/analisi-manoscritto" className="hp-btn hp-btn--primary">Analizza il tuo testo <ArrowRight size={18} aria-hidden /></Link>
          </div>
          <p className="hp-calamo__fine">Sono misure, non una valutazione editoriale né una verifica sull’uso di intelligenza artificiale.</p>
        </div>
        <div className="hp-calamo__panel" aria-label="Cosa misura l’analisi gratuita">
          <div className="hp-calamo__panel-head">
            <span>Cosa misura</span>
            <span className="hp-calamo__pill"><Lock size={13} aria-hidden /> Nel tuo browser</span>
          </div>
          <dl>
            {metrics.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

function QuoteSection() {
  const factors = [
    ["Lunghezza del testo", "Parole o cartelle: il preventivatore le conta per te."],
    ["Profondità dell’intervento", "Correzione, editing leggero o strutturale."],
    ["Modalità di lavorazione", "Solo lavoro umano o con strumenti di supporto."],
    ["Tempistiche", "Tempi standard o prioritari."],
    ["Servizi richiesti", "Copertina, impaginazione, ebook, pubblicazione."],
  ];
  return (
    <section className="hp-section hp-quote" aria-labelledby="hp-quote-title">
      <div className="hp-wrap hp-quote__grid">
        <header className="hp-head">
          <Kicker>Preventivo personalizzato</Kicker>
          <h2 id="hp-quote-title" className="hp-title">Ogni libro è diverso. <em>Anche il suo preventivo.</em></h2>
          <p>Il prezzo dipende da come è fatto il tuo progetto. Configuralo in pochi minuti: ottieni una stima subito, senza lasciare dati, e se vuoi un preventivo personalizzato verificato dal team.</p>
          <div className="hp-quote__actions">
            <Link href="/preventivo" className="hp-btn hp-btn--dark">Scopri quanto costa il tuo progetto <ArrowRight size={18} aria-hidden /></Link>
            <AssistantLauncher />
          </div>
        </header>
        <ol className="hp-factors">
          {factors.map(([k, v], i) => (
            <li key={k}>
              <span className="hp-factors__n">{i + 1}</span>
              <div>
                <strong>{k}</strong>
                <span>{v}</span>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Method() {
  const trust = [
    { icon: Lock, title: "Riservatezza", text: "Il testo lo leggono solo le persone che lavorano al tuo libro." },
    { icon: ShieldCheck, title: "Diritti tuoi", text: "Condividere il manoscritto non trasferisce i diritti; nel ghostwriting li fissa il contratto." },
    { icon: CheckCircle2, title: "Approvazioni", text: "Ogni consegna passa da te: approvi o chiedi una revisione." },
    { icon: Users, title: "Competenze", text: "Editor, grafici e specialisti di pubblicazione, coordinati da un unico referente." },
  ];
  return (
    <section className="hp-section hp-method" aria-labelledby="hp-method-title">
      <div className="hp-wrap">
        <header className="hp-head hp-head--split">
          <div>
            <Kicker>Metodo e fiducia</Kicker>
            <h2 id="hp-method-title" className="hp-title">Persone vere, <em>fasi chiare.</em></h2>
          </div>
          <p>Un processo scritto prima di iniziare, una persona di riferimento e uno spazio dove vedi a che punto è il tuo libro.</p>
        </header>
        <div className="hp-method__grid">
          <div className="hp-method__photo">
            <Image src="/images/editor-desk.webp" alt="Tavolo di lavoro editoriale con manoscritto annotato, matita e libro" fill sizes="(max-width: 900px) 100vw, 45vw" />
          </div>
          <ol className="hp-timeline">
            {workflow.map(([t, d], i) => (
              <li key={t}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <strong>{t}</strong>
                  <p>{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <ul className="hp-trust">
          {trust.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <Icon size={22} aria-hidden />
              <strong>{title}</strong>
              <span>{text}</span>
            </li>
          ))}
        </ul>
        <div className="hp-method__links">
          <Link href="/come-funziona" className="hp-link">Come funziona, fase per fase <ArrowRight size={16} aria-hidden /></Link>
          <Link href="/chi-siamo" className="hp-link">Chi siamo <ArrowRight size={16} aria-hidden /></Link>
        </div>
      </div>
    </section>
  );
}

function Consultations() {
  const catalog = defaultConsultationCatalog;
  return (
    <section className="hp-section hp-consult" id="consulenze" aria-labelledby="hp-consult-title">
      <div className="hp-wrap">
        <header className="hp-head hp-head--split">
          <div>
            <Kicker>Consulenze</Kicker>
            <h2 id="hp-consult-title" className="hp-title">Un professionista <em>al tuo fianco.</em></h2>
          </div>
          <p>Prima di decidere puoi parlarne con noi. Il colloquio conoscitivo è gratuito; per un parere professionale sul testo c’è la consulenza con un editor.</p>
        </header>
        <div className="hp-consult__grid">
          {catalog.items.filter((c) => c.active).map((c) => (
            <article key={c.key} className={"hp-consult__card" + (c.free ? " is-free" : "")}>
              <span className="hp-consult__price">{consultationPriceLabel(c, catalog)}</span>
              <h3>{c.title}</h3>
              <p className="hp-consult__who">{c.who}</p>
              <p>{c.description}</p>
              <Link href={`/contatti?motivo=consulenza&tipo=${c.key}`} className="hp-link">
                {c.free ? "Richiedi il colloquio" : "Richiedi la consulenza"} <ArrowRight size={16} aria-hidden />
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
          <Kicker>Domande frequenti</Kicker>
          <h2 id="hp-faq-title" className="hp-title">Prima di <em>iniziare.</em></h2>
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
        <h2 id="hp-final-title" className="hp-display hp-display--md">Il prossimo capitolo <em>è il tuo.</em></h2>
        <div className="hp-final__actions">
          <Link href="/preventivo" className="hp-btn hp-btn--primary">Calcola il tuo preventivo <ArrowRight size={18} aria-hidden /></Link>
          <Link href="/analisi-manoscritto" className="hp-btn hp-btn--ghost">Analizza il tuo testo</Link>
          <Link href="/contatti?motivo=consulenza&tipo=conoscitivo" className="hp-link hp-link--light">Richiedi un colloquio gratuito <ArrowRight size={16} aria-hidden /></Link>
        </div>
      </div>
    </section>
  );
}

export function HomePage() {
  return (
    <div className="hp">
      <JsonLd data={faqJsonLd(HOME_FAQ)} />
      <Hero />
      <Paths />
      <Demonstration />
      <Services />
      <Calamo />
      <QuoteSection />
      <Method />
      <Consultations />
      <Faq />
      <FinalCta />
      <MobileCta />
    </div>
  );
}
