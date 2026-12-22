import { SHOWCASE_MODE } from "@/lib/showcase";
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
 *
 * Dicembre 2026 (master prompt PR 35, §2): pagina accorciata. Ordine:
 * apertura, sei bisogni, sette servizi, confronto correzione/editing,
 * preventivo, Kalamos, metodo e consulenze, guide, chiusura. Domande
 * frequenti e area autore esplorabile stanno in /come-funziona
 * (mappa in docs/AUDIT_MASTER_2026-12.md).
 * Stile in app/varianti/arte.css sotto `.hp-arte`.
 */
import Image from "next/image";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { IMAGE_CREDITS, creditHref } from "@/lib/image-credits";
import Link from "@/components/editorial/link";
import { MobileCta } from "@/components/editorial/landing-sections";
import { services, workflow } from "@/lib/editorial-content";
import { articoliPubblicati } from "@/lib/blog";
import { defaultConsultationCatalog } from "@/lib/consultations";
import { AssistantLauncher } from "./assistant-launcher";
import { RossoBlu } from "./rosso-blu";
import { AnteprimaPreventivo } from "./arte-client";
import { DEMO_TEXT, HERO, PENCILS_LEAD, NEEDS, PERCORSI_COMPLETI, FAMIGLIA, SERVICE_BLURB, TRUST, calamoRows } from "./home-copy";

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
            <Link href="/preventivo" className="hp-btn hp-btn--primary ar-cta">
              Calcola il tuo preventivo <ArrowRight size={22} aria-hidden />
            </Link>
            <Link href="/analisi-manoscritto" className="hp-btn ar-btn--chiaro ar-cta ar-cta--seconda">Analizza il tuo testo</Link>
          </div>
          <p className="ar-hero__nota">{HERO.note}</p>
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
            <Credito id="pagina-impaginata" />
          </figure>
        </div>
      </div>
      <div className="hp-wrap ar-hero__piede">
        <p><span>Lavoriamo su</span> {HERO.audience.join(" · ")}</p>
        <a href="#percorsi" className="ar-hero__giu">Da dove parti? <ArrowDown size={16} aria-hidden /></a>
      </div>
    </section>
  );
}

/** Rimando discreto ai crediti della foto: autore e licenza stanno in /crediti. */
function Credito({ id, chiaro }: { id: string; chiaro?: boolean }) {
  const c = IMAGE_CREDITS.find((x) => x.id === id);
  if (!c) return null;
  return (
    <a href={creditHref(id)} className={"ar-foto-credito" + (chiaro ? " ar-foto-credito--chiaro" : "")}>
      Crediti immagine
    </a>
  );
}

function Pencils() {
  return (
    <section className="ar-sez ar-sez--breve ar-pencils" aria-labelledby="hp-pencils-title">
      <div className="hp-wrap ar-pencils__grid">
        <header className="ar-head">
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

function Paths() {
  return (
    <section className="ar-sez ar-sez--breve ar-paths" id="percorsi" aria-labelledby="hp-paths-title">
      <div className="hp-wrap">
        <header className="ar-head ar-head--riga">
          <h2 id="hp-paths-title" className="ar-title">Da dove parti?</h2>
          <p>Scegli la situazione più vicina alla tua: ti portiamo al percorso giusto. Ci sono anche storie di famiglia, libri d’impresa e progetti professionali: <Link href="/percorsi" className="hp-link">tutti i percorsi</Link>.</p>
        </header>
        <ul className="ar-bisogni">
          {NEEDS.map(({ title, text, href, cta, tono }) => (
            <li key={href} data-tono={tono}>
              <Link href={href} className="ar-bisogno">
                <strong>{title}</strong>
                <span>{text}</span>
                <span className="ar-bisogno__cta">{cta} <ArrowRight size={17} aria-hidden /></span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Kalamos() {
  const rows = calamoRows();
  return (
    <section className="ar-sez ar-sez--breve ar-calamo" id="analisi-gratuita" aria-labelledby="hp-calamo-title">
      <div className="hp-wrap ar-calamo__grid">
        <div className="ar-calamo__copy">
          <h2 id="hp-calamo-title" className="ar-title">Il tuo manoscritto è pronto per il prossimo passo?</h2>
          <p><strong className="ar-calamo__nome">Kalamos</strong> è la nostra analisi gratuita: incolla un capitolo o carica un file e in pochi secondi vedi le misure che un editor guarda per prime. Senza registrazione.</p>
          <ol className="ar-passi">
            <li><strong>Incolli il testo.</strong> Resta nel tuo browser: non viene inviato né salvato.</li>
            <li><strong>Leggi le misure.</strong> Subito, con una spiegazione per ogni numero.</li>
            <li><strong>Decidi tu il seguito.</strong> Richiedi un parere editoriale o calcola una stima.</li>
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
    <section className="ar-sez ar-sez--breve ar-services" aria-labelledby="hp-services-title">
      <div className="hp-wrap">
        <header className="ar-head ar-head--riga">
          <h2 id="hp-services-title" className="ar-title">Un libro intero, <em>non un pezzo alla volta</em>.</h2>
          <p>I percorsi completi tengono insieme tutte le fasi con un solo referente, così ogni scelta è coerente con le altre. Le fasi le approvi tu, una per una.</p>
        </header>
        <ul className="ar-percorsi">
          {PERCORSI_COMPLETI.map((p) => (
            <li key={p.title}>
              <Link href={p.href}>
                <span className="ar-percorsi__per">{p.per}</span>
                <strong>{p.title}</strong>
                <ol>{p.fasi.map((f) => <li key={f}>{f}</li>)}</ol>
                <span className="ar-percorsi__cta">{p.cta} <ArrowRight size={17} aria-hidden /></span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="ar-singoli">
          <h3>Oppure un solo servizio</h3>
          <ul>
            {services.map((s) => (
              <li key={s.slug} data-famiglia={FAMIGLIA[s.slug] ?? "testo"}>
                <Link href={`/servizi/${s.slug}`}>
                  <strong>{s.slug === "ghostwriting" ? "Scrittura e ghostwriting" : s.title}</strong>
                  <span>{SERVICE_BLURB[s.slug] ?? s.lead}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="ar-singoli__fine">
            <Link href="/servizi" className="hp-link">Tutti i servizi</Link>
            <span aria-hidden="true"> · </span>
            <Link href="/preventivo?singolo=1" className="hp-link">Preventivo per un solo servizio</Link>
          </p>
        </div>
      </div>
    </section>
  );
}

function QuoteSection() {
  return (
    <section className="ar-sez ar-sez--breve ar-quote" aria-labelledby="hp-quote-title">
      <div className="hp-wrap ar-quote__grid">
        <header className="ar-head">
          <h2 id="hp-quote-title" className="ar-title">Ogni libro è diverso. Anche il suo preventivo.</h2>
          <p>Il prezzo dipende da come è fatto il tuo progetto. Configuralo in pochi minuti: ottieni una stima subito, senza lasciare dati, e se vuoi un preventivo verificato dal team.</p>
          <div className="ar-quote__actions">
            {!SHOWCASE_MODE && <AssistantLauncher />}
          </div>
        </header>
        <AnteprimaPreventivo />
      </div>
    </section>
  );
}

function Method() {
  const consulenze = defaultConsultationCatalog.items.filter((c) => c.active);
  return (
    <section className="ar-sez ar-sez--breve ar-method" aria-labelledby="hp-method-title">
      <div className="hp-wrap">
        <header className="ar-head ar-head--riga">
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
        <dl className="ar-fiducia">
          {TRUST.map(({ title, text }) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
        <div className="ar-method__links">
          <Link href="/come-funziona" className="hp-link hp-link--light">Come funziona, con l’area autore e le domande frequenti</Link>
          <Link href="/chi-siamo" className="hp-link hp-link--light">Chi siamo</Link>
        </div>
        <div className="ar-consulenze" id="consulenze">
          <div>
            <h3 id="hp-consult-title">Un professionista al tuo fianco, prima di decidere.</h3>
            <p>Il colloquio conoscitivo è gratuito; per un parere sul testo c’è la consulenza con un editor.</p>
          </div>
          <ul>
            {consulenze.map((c) => (
              <li key={c.key}>
                <Link href={`/contatti?motivo=consulenza&tipo=${c.key}`} className="hp-link hp-link--light">
                  {c.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Magazine() {
  return (
    <section className="ar-sez ar-sez--breve ar-magazine" aria-labelledby="hp-magazine-title">
      <div className="hp-wrap">
        <header className="ar-head ar-head--riga">
          <h2 id="hp-magazine-title" className="ar-title">Guide per chi scrive.</h2>
          <p>Come lavora un editor, come preparare il testo, cosa succede prima della stampa.</p>
        </header>
        <ul className="ar-guide">
          {articoliPubblicati().slice(0, 3).map((a) => (
            <li key={a.slug}>
              <Link href={`/blog/${a.slug}`}>
                <span className="ar-guide__tag">{a.categoria}</span>
                <strong>{a.titolo}</strong>
                <span>{a.descrizione}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/blog" className="hp-link">Tutte le guide</Link>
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
        <Credito id="biblioteca" chiaro />
      </div>
    </section>
  );
}

export function ArteHomePage() {
  return (
    <div className="hp hp-arte">
      <Hero />
      <Paths />
      <Services />
      <CaseStudy />
      <Pencils />
      <QuoteSection />
      <Kalamos />
      <Method />
      <Magazine />
      <FinalCta />
      <MobileCta />
    </div>
  );
}

function CaseStudy() {
 return <section className="ar-sez ar-sez--breve ar-case-study" aria-labelledby="hp-case-title">
   <div className="hp-wrap"><header className="ar-head">
     <h2 id="hp-case-title">Una storia d’impresa, diventata un libro.</h2>
     <p>Marco De Mestria · <em>Quando le ruote si fermano</em></p>
   </header>
   <p className="ar-case-study__summary">Dalla revisione del testo alla traduzione in inglese, dalla copertina alla pubblicazione e al kit social: un percorso editoriale completo per raccontare la storia di un’azienda.</p>
   <div className="ar-case-study__actions"><Link href="/casi-studio" className="hp-btn hp-btn--primary">Scopri il progetto <ArrowRight size={18} aria-hidden /></Link></div>
   </div>
 </section>;
}
