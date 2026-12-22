"use client";
import { useState, type ReactNode } from "react";
import Link from "@/components/editorial/link";
import { ArrowRight, BookOpen, Check, Layers, Minus } from "lucide-react";
import {
  Shell,
  Eyebrow,
  CTA,
  PathCards,
  Timeline,
  ServicesGrid,
  Platform,
  Team,
  Agency,
  BeforeAfter,
} from "./proemios";
import { services, paths, serviceFaq, sharedFAQ, serviceAreas } from "@/lib/editorial-content";
import { METODO_FAQ } from "@/lib/home-faq";
import { AreaAutoreDemo } from "@/components/home/arte-client";

export const routeTitles: Record<string, string> = {
  servizi: "Servizi editoriali",
  percorsi: "Il tuo percorso editoriale",
  "come-funziona": "Come funziona",
  "per-agenzie": "Proemios per agenzie",
  preventivo: "Richiedi un preventivo",
  "analisi-manoscritto": "Analisi del manoscritto",
  "chi-siamo": "Chi siamo",
  "casi-studio": "Casi studio",
  blog: "Guide editoriali",
  contatti: "Parla con noi",
  accedi: "Area riservata",
  privacy: "Informazioni sul trattamento dei dati",
  "note-legali": "Note legali",
};
services.forEach((s) => (routeTitles["servizi/" + s.slug] = s.title));
paths.forEach((p) => (routeTitles["percorsi/" + p.slug] = p.title));
function Intro({
  eyebrow,
  title,
  description,
  aside,
  crumb,
  crumbLabel,
  cta = true,
  ctaHref = "/preventivo",
}: {
  crumbLabel?: string;
  eyebrow: string;
  title: ReactNode;
  description: string;
  aside?: ReactNode;
  crumb: string;
  cta?: boolean;
  ctaHref?: string;
}) {
  return (
    <section className="inner-hero">
      <div className="container">
        <div className="breadcrumbs">
          <Link href="/">Home</Link>
          <span>/</span>
          {crumb.includes("/") && (
            <>
              <Link href={"/" + crumb.split("/")[0]!}>{routeTitles[crumb.split("/")[0]!]}</Link>
              <span>/</span>
            </>
          )}
          <span>{crumbLabel ?? routeTitles[crumb]}</span>
        </div>
        <div className={aside ? "inner-grid" : ""}>
          <div>
            <Eyebrow>{eyebrow}</Eyebrow>
            <h1>{title}</h1>
            <p className="intro">{description}</p>
            {cta && (
              <Link className="button" href={ctaHref}>
                {ctaHref.startsWith("/contatti") ? "Richiedi una proposta" : "Calcola il tuo preventivo"} <ArrowRight size={18} />
              </Link>
            )}
          </div>
          {aside && <aside className="inner-aside">{aside}</aside>}
        </div>
      </div>
    </section>
  );
}
function FAQ({ items }: { items: [string, string][] }) {
  return (
    <div className="faq">
      {items.map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
/** La promozione non ha un prezzo a listino: va a una richiesta commerciale dedicata. */
export function serviceRequestHref(slug: string) {
  return slug === "promozione" ? "/contatti?motivo=promozione" : "/preventivo?servizio=" + slug;
}
function ServicePage({ slug }: { slug: string }) {
  const s = services.find((x) => x.slug === slug)!;
  const href = serviceRequestHref(slug);
  return (
    <Shell>
      <Intro
        eyebrow={s.group.toUpperCase()}
        title={
          <>
            {s.title}.<br />
            <em>{s.lead}</em>
          </>
        }
        description={s.description}
        crumb={"servizi/" + slug}
        ctaHref={href}
        aside={
          <>
            <h2 className="inner-aside__title">
              Un lavoro definito.
              <br />
              Una voce rispettata.
            </h2>
            <p>
              Il perimetro si concorda prima. Le decisioni editoriali si condividono durante il
              percorso.
            </p>
            <small>Prima di iniziare ricevi una proposta chiara, voce per voce.</small>
            {slug === "editing" && <p className="margin-note">Ogni intervento è tracciato. Niente riscritture silenziose.</p>}
          </>
        }
      />
      <section className="section">
        <div className="detail-grid container">
          <div>
            <Eyebrow>PER CHI È</Eyebrow>
            <h2>A chi serve.</h2>
            <p>{s.audience}</p>
            <h3 className="servizio-sub">Il problema che risolve</h3>
            <p>{s.problem}</p>
          </div>
          <div className="detail-sidebar">
            <div className="detail-panel">
              <h3>Da cosa partiamo</h3>
              <p>{s.needs}</p>
            </div>
            <div className="detail-panel">
              <h3>Cosa ricevi</h3>
              <p>{s.result}</p>
            </div>
            <Link href={href} className="button">
              Richiedi una proposta <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="detail-grid container">
          <div>
            <Eyebrow>IL PERIMETRO DEL LAVORO</Eyebrow>
            <h2>Cosa comprende.</h2>
            <ul className="included">
              {s.includes.map((x) => (
                <li key={x}>
                  <Check />
                  <span>{x}</span>
                </li>
              ))}
            </ul>
            <h3 className="servizio-sub">Cosa non comprende</h3>
            <ul className="included servizio-escluso">
              {s.excludes.map((x) => (
                <li key={x}>
                  <Minus aria-hidden />
                  <span>{x}</span>
                </li>
              ))}
            </ul>
            <div className="note">{s.note}</div>
          </div>
          <div className="detail-sidebar">
            <div className="detail-panel">
              <h3>Cosa puoi aspettarti</h3>
              <p>{s.outcome}</p>
            </div>
            <div className="detail-panel">
              <h3>Servizi aggiuntivi</h3>
              <ul className="servizio-extra">
                {s.addons.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <small>Si scelgono nel preventivo. Le voci senza tariffa approvata restano su preventivo.</small>
            </div>
          </div>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="detail-grid container">
          <div>
            <Eyebrow>COME PROCEDE</Eyebrow>
            <h2>Le fasi del lavoro.</h2>
            <ol className="path-detail-steps servizio-fasi">
              {s.process.map(([t, d]) => (
                <li key={t}>
                  <span>
                    {t}
                    <small>{d}</small>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="detail-sidebar">
            <div className="detail-panel">
              <h3>Il metodo</h3>
              <p>{s.method}</p>
            </div>
            <div className="detail-panel">
              <h3>Intelligenza artificiale: decidi tu</h3>
              <p>{s.ai}</p>
            </div>
          </div>
        </div>
      </section>
      {slug === "editing" && <BeforeAfter />}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <h2>Prima di iniziare.</h2>
          <FAQ items={[...(serviceFaq[slug] ?? []), ...sharedFAQ]} />
          <div className="related-links">
            {services
              .filter((x) => x.slug !== slug && x.group === s.group)
              .concat(services.filter((x) => x.slug !== slug && x.group !== s.group).slice(0, 2))
              .map((x) => (
                <Link key={x.slug} href={"/servizi/" + x.slug}>
                  {x.title} →
                </Link>
              ))}
          </div>
        </div>
      </section>
      <CTA href={href} />
    </Shell>
  );
}
function PathPage({ slug }: { slug: string }) {
  const p = paths.find((x) => x.slug === slug)!;
  // La promozione di un libro già uscito non passa dal preventivatore: ha una richiesta dedicata.
  const cta = "ctaHref" in p && p.ctaHref ? p.ctaHref : "/preventivo?percorso=" + p.slug;
  return (
    <Shell>
      <Intro
        eyebrow="UN PERCORSO, IL TUO"
        title={
          <>
            {p.title}.<br />
            <em>{p.short}</em>
          </>
        }
        description={p.description}
        crumb={"percorsi/" + slug}
        ctaHref={cta}
        aside={
          <>
            <div className="big-icon">
              <BookOpen size={34} />
            </div>
            <h2 className="inner-aside__title">Partiamo da dove sei.</h2>
            <p>
              Puoi avere un’idea, una bozza o un testo completo. Definiamo insieme il punto di
              partenza e le fasi che servono.
            </p>
            <Link
              href={cta}
              className="text-link"
              style={{ marginTop: 20 }}
            >
              Scegli questo percorso <ArrowRight size={17} />
            </Link>
          </>
        }
      />
      <section className="section">
        <div className="detail-grid container">
          <div>
            <Eyebrow>LE TAPPE POSSIBILI</Eyebrow>
            <h2>
              Come prende forma
              <br />
              <em>il tuo libro.</em>
            </h2>
            {"materials" in p && p.materials && (
              <div className="path-starting-materials">
                <h3>I materiali da cui partire</h3>
                <ul>
                  {p.materials.map((material) => (
                    <li key={material}>{material}</li>
                  ))}
                </ul>
                <p>
                  Non serve averli tutti: definiamo insieme come raccoglierli e quali autorizzazioni
                  verificare.
                </p>
              </div>
            )}
            <ol className="path-detail-steps">
              {p.steps.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ol>
            <p>
              Queste tappe sono una traccia. Il piano effettivo viene adattato al progetto e
              condiviso prima dell’avvio.
            </p>
            {"note" in p && p.note && <p className="path-note">{p.note}</p>}
          </div>
          <div className="detail-sidebar">
            <div className="detail-panel">
              <h3>Tu resti al centro.</h3>
              <p>
                Condividi materiali, rileggi il lavoro e approvi ogni fase. Non perdi la tua voce:
                trovi gli strumenti per esprimerla meglio.
              </p>
            </div>
            <div className="detail-panel">
              <h3>Un unico interlocutore.</h3>
              <p>
                Un progetto coordinato collega scrittura, revisione e produzione, con consegne e
                responsabilità definite.
              </p>
            </div>
            <Link href={cta} className="button">
              Inizia da qui <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>
      <Platform />
      <CTA href={cta} />
    </Shell>
  );
}
/** Scheda di una guida pubblicata: viene dal server, il browser non legge i file. */
export type GuidaScheda = { slug: string; categoria: string; titolo: string; descrizione: string; minuti: number };
const PER_PAGINA = 9;
export function BlogPage({ guide }: { guide: GuidaScheda[] }) {
  const [filter, setFilter] = useState("Tutte");
  const [cerca, setCerca] = useState("");
  const [pagina, setPagina] = useState(0);
  const q = cerca.trim().toLocaleLowerCase("it");
  const visibili = guide.filter((a) => (filter === "Tutte" || a.categoria === filter) && (!q || (a.titolo + " " + a.descrizione).toLocaleLowerCase("it").includes(q)));
  const pagine = Math.max(1, Math.ceil(visibili.length / PER_PAGINA));
  const corrente = Math.min(pagina, pagine - 1);
  return (
    <Shell>
      <Intro
        eyebrow="IL TACCUINO PROEMIOS"
        title={
          <>
            Fare un libro.
            <br />
            <em>Capire il percorso.</em>
          </>
        }
        description="Guide concrete per orientarti tra scrittura, revisione e produzione. Le domande giuste, al momento giusto."
        aside={<p className="margin-note">Note di mestiere, non ricette per il bestseller.</p>}
        crumb="blog"
        cta={false}
      />
      <section className="section">
        <div className="container">
          <label className="article-search">
            <span>Cerca nelle guide</span>
            <input type="search" value={cerca} onChange={(e) => { setCerca(e.target.value); setPagina(0); }} placeholder="ISBN, editing, impaginazione…" />
          </label>
          <div className="article-filter" role="group" aria-label="Filtra le guide per categoria">
            {["Tutte", ...new Set(guide.map((a) => a.categoria))].map((x) => (
              <button
                aria-pressed={filter === x}
                className={filter === x ? "active" : ""}
                onClick={() => { setFilter(x); setPagina(0); }}
                key={x}
              >
                {x}
              </button>
            ))}
          </div>
          <p className="article-count" role="status">{visibili.length === 1 ? "1 guida" : `${visibili.length} guide`}</p>
          <div className="article-grid">
            {visibili.slice(corrente * PER_PAGINA, (corrente + 1) * PER_PAGINA).map((a) => (
              <Link className="article-card" href={"/blog/" + a.slug} key={a.slug}>
                <span>{a.categoria} · {a.minuti} min</span>
                <h3>{a.titolo}</h3>
                <p>{a.descrizione}</p>
                <span className="text-link">
                  Leggi la guida <ArrowRight size={18} />
                </span>
              </Link>
            ))}
          </div>
          {pagine > 1 && (
            <nav className="article-filter" aria-label="Pagine delle guide">
              {Array.from({ length: pagine }, (_, i) => (
                <button key={i} aria-current={i === corrente ? "page" : undefined} className={i === corrente ? "active" : ""} onClick={() => setPagina(i)}>
                  {i + 1}
                </button>
              ))}
            </nav>
          )}
        </div>
      </section>
      <CTA />
    </Shell>
  );
}
/** Pagina di una guida: il testo MDX arriva già composto dal server come `children`. */
export function ArticleShell({ guida, servizio, correlate, children }: { guida: GuidaScheda & { data: string | null; aggiornato: string | null }; servizio: { slug: string; title: string } | null; correlate: GuidaScheda[]; children: ReactNode }) {
  const data = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });
  return (
    <Shell>
      <Intro eyebrow={guida.categoria.toUpperCase()} title={guida.titolo} description={guida.descrizione} crumb={"blog/" + guida.slug} crumbLabel={guida.titolo} cta={false} />
      <section className="section">
        <article className="article-body container">
          <p className="note">
            {guida.data ? <>Pubblicata il <time dateTime={guida.data}>{data(guida.data)}</time></> : null}
            {guida.aggiornato ? <> · aggiornata il <time dateTime={guida.aggiornato}>{data(guida.aggiornato)}</time></> : null} · {guida.minuti} min di lettura
          </p>
          {children}
          <div className="note">
            Le attività e le consegne del singolo progetto vengono sempre definite nella proposta personalizzata.
          </div>
          {servizio && (
            <p>
              <Link href={"/servizi/" + servizio.slug} className="text-link">
                {servizio.title}: come lavoriamo <ArrowRight size={18} />
              </Link>
            </p>
          )}
          {correlate.length > 0 && (
            <nav aria-label="Guide correlate">
              <h2>Guide correlate</h2>
              <ul>
                {correlate.map((c) => (
                  <li key={c.slug}><Link href={"/blog/" + c.slug}>{c.titolo}</Link></li>
                ))}
              </ul>
            </nav>
          )}
          <Link href="/blog" className="text-link" style={{ marginTop: 35 }}>
            Torna alle guide <ArrowRight size={18} />
          </Link>
        </article>
      </section>
      <CTA />
    </Shell>
  );
}
export function InternalPage({ route }: { route: string }) {
  if (route.startsWith("servizi/")) return <ServicePage slug={route.split("/")[1]!} />;
  if (route.startsWith("percorsi/")) return <PathPage slug={route.split("/")[1]!} />;
  if (route === "servizi")
    return (
      <Shell>
        <Intro
          eyebrow="CURA, DALLA PRIMA ALL’ULTIMA PAGINA"
          title={
            <>
              Ogni pagina ha bisogno di un <em>mestiere preciso.</em>
            </>
          }
          description="Scrittura, revisione, design e pubblicazione: scegli un intervento o costruisci un percorso completo. Prima capiamo il testo, poi definiamo il lavoro."
          crumb={route}
          aside={
            <>
              <div className="big-icon">
                <Layers size={33} />
              </div>
              <h2 className="inner-aside__title">Una filiera, un progetto.</h2>
              <p>
                Ogni servizio ha una funzione precisa. Li colleghiamo quando serve, senza aggiungere
                passaggi inutili.
              </p>
            </>
          }
        />
        <section className="section">
          <div className="container">
            <ServicesGrid />
          </div>
        </section>
        <section className="section aree-sezione" aria-labelledby="aree-title">
          <div className="container">
            <Eyebrow>DALL’IDEA AI LETTORI</Eyebrow>
            <h2 id="aree-title">Tutto quello che serve a un libro, <em>e a chi lo scrive.</em></h2>
            <p className="aree-intro">Le aree «su misura» non hanno un prezzo automatico: lasci un briefing e un consulente ti prepara un preventivo.</p>
            <ul className="aree">
              {serviceAreas.map((a) => (
                <li key={a.title} className="area">
                  <p className="area__modo">{a.modo === "listino" ? "Nel preventivatore" : "Su misura"}</p>
                  <h3>{a.title}</h3>
                  <p>{a.text}</p>
                  <ul>{a.voci.map((v) => <li key={v}>{v}</li>)}</ul>
                  <p className="area__link">
                    {a.links.map(([t, h]) => (
                      <Link key={h} href={h} className="text-link">{t} <ArrowRight size={16} /></Link>
                    ))}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <h2>Troviamo l’intervento giusto.</h2>
            <FAQ items={sharedFAQ} />
          </div>
        </section>
        <CTA />
      </Shell>
    );
  if (route === "percorsi")
    return (
      <Shell>
        <Intro
          eyebrow="DA DOVE PARTI?"
          title={
            <>
              Il tuo libro ha già
              <br />
              <em>un inizio.</em>
            </>
          }
          description="Può essere una storia scritta, un ricordo, una competenza o un’intuizione. Non esiste un percorso uguale per tutti: esiste quello che serve al tuo progetto."
          crumb={route}
          cta={false}
        />
        <section className="section">
          <div className="container">
            <PathCards />
            <div className="case-note">
              <h3>Non ti riconosci in un solo percorso?</h3>
              <p>
                Un progetto può attraversare più esigenze. Raccontaci il punto di partenza:
                definiamo una sequenza coerente senza forzarti in un pacchetto.
              </p>
              <Link href="/contatti" className="text-link" style={{ marginTop: 20 }}>
                Parla con un editor <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </section>
        <CTA />
      </Shell>
    );
  if (route === "come-funziona")
    return (
      <Shell>
        <Intro
          eyebrow="IL METODO PROEMIOS"
          title={
            <>
              Il libro si costruisce.
              <br />
              <em>Il percorso si rende visibile.</em>
            </>
          }
          description="Definiamo il lavoro, condividiamo le tappe e rendiamo visibile ogni passaggio. Tu sai cosa sta succedendo, chi se ne occupa e cosa devi approvare."
          aside={<p className="margin-note">Le stime automatiche e i preventivi definitivi sono due strumenti diversi. Il primo ti orienta; il secondo stabilisce l’incarico.</p>}
          crumb={route}
        />
        <section className="section">
          <div className="container">
            <Timeline />
          </div>
        </section>
        <section className="hp hp-arte" aria-labelledby="cf-area-title">
          <div className="ar-sez ar-sez--breve ar-method">
            <div className="hp-wrap">
              <header className="ar-head ar-head--riga">
                <p className="ar-num">IL TUO SPAZIO PROEMIOS</p>
                <h2 id="cf-area-title" className="ar-title">Il tuo libro, sempre sotto gli occhi.</h2>
                <p>Revisioni, messaggi, approvazioni e consegne: l’area autore è in corso di attivazione. Esplora una presentazione con dati dimostrativi.</p>
              </header>
              <AreaAutoreDemo />
            </div>
          </div>
        </section>
        <section className="section">
          <div className="detail-grid container">
            <div>
              <Eyebrow>IL TUO RUOLO</Eyebrow>
              <h2>
                Ogni scelta
                <br />
                resta <em>condivisa.</em>
              </h2>
              <p>
                Carichi o condividi i materiali secondo le modalità concordate, commenti le
                revisioni e approvi le consegne. Le versioni precedenti aiutano a seguire il lavoro
                senza perdere il filo.
              </p>
              <ul className="included">
                <li>
                  <Check />
                  Feedback raccolto per fase
                </li>
                <li>
                  <Check />
                  Consegne definite nel piano di lavoro
                </li>
                <li>
                  <Check />
                  Approvazioni prima del passaggio successivo
                </li>
              </ul>
            </div>
            <div>
              <h2>Le domande frequenti.</h2>
              <FAQ items={METODO_FAQ} />
            </div>
          </div>
        </section>
        <CTA />
      </Shell>
    );
  if (route === "per-agenzie")
    return (
      <Shell>
        <Intro
          eyebrow="WHITE-LABEL · AGENZIE · PUBLISHER · PARTNER"
          title={
            <>
              Il tuo cliente.
              <br />
              Il tuo brand.
              <br />
              <em>Un percorso coordinato.</em>
            </>
          }
          description="Porta servizi editoriali ai tuoi clienti con un’infrastruttura dedicata. Mantieni la relazione e la tua identità; concordiamo insieme produzione, responsabilità e modalità di lavoro."
          crumb={route}
          aside={
            <>
              <h2 className="inner-aside__title">Una collaborazione da costruire.</h2>
              <p>
                Brand, accessi, scambio dei file e approvazioni vengono definiti nel progetto
                white-label.
              </p>
              <small>Configurazione e disponibilità da verificare per ogni partner.</small>
            </>
          }
        />
        <section className="section studio-arrivo" aria-labelledby="studio-title">
          <div className="container studio-arrivo__inner">
            <div>
              <p className="studio-arrivo__stato">In arrivo</p>
              <h2 id="studio-title">Proemios Studio</h2>
              <p>
                La piattaforma con cui lavoriamo ogni giorno, pensata per case editrici, agenzie,
                studi di editing e organizzazioni culturali: progetti, briefing, revisioni,
                versioni e approvazioni in un unico spazio, con il vostro marchio, i vostri ruoli e
                il vostro catalogo.
              </p>
              <p className="studio-arrivo__nota">
                Non è ancora disponibile per l’uso esterno. Oggi potete affidarci i servizi
                editoriali; alla piattaforma possiamo lavorare insieme a un progetto pilota.
              </p>
            </div>
            <a className="button" href="/contatti?motivo=progetto&tipo=studio">Richiedi informazioni <ArrowRight size={18} /></a>
          </div>
        </section>
        <Agency />
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="detail-grid container">
            <div>
              <Eyebrow>DIETRO IL TUO BRAND</Eyebrow>
              <h2>
                Un servizio editoriale
                <br />
                che si integra.
              </h2>
              <ul className="included">
                <li>
                  <Check />
                  Editing, scrittura e produzione coordinati
                </li>
                <li>
                  <Check />
                  Brief e consegne per ogni progetto
                </li>
                <li>
                  <Check />
                  Flusso di revisione e approvazione concordato
                </li>
                <li>
                  <Check />
                  Riservatezza e responsabilità definite per iscritto
                </li>
              </ul>
            </div>
            <div className="detail-panel">
              <h3>Partiamo dal tuo modello.</h3>
              <p>
                Raccontaci come lavori oggi, quali servizi vuoi proporre e chi gestisce il rapporto
                con il cliente. Valutiamo un flusso adatto alla tua struttura.
              </p>
              <Link href="/contatti?motivo=agenzia" className="button" style={{ marginTop: 25 }}>
                Parliamo di partnership <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </section>
        <CTA />
      </Shell>
    );
  if (route === "chi-siamo")
    return (
      <Shell>
        <Intro
          eyebrow="IL NOSTRO APPROCCIO"
          title={
            <>
              Le storie contano.
              <br />
              <em>La cura, anche.</em>
            </>
          }
          description="Proemios nasce dall’idea di unire il lavoro editoriale a un percorso più chiaro. Le persone si occupano del libro; gli strumenti aiutano a organizzare file, revisioni e decisioni."
          aside={<p className="margin-note">Non promettiamo un bestseller. Promettiamo di lavorarci bene.</p>}
          crumb={route}
        />
        <Team />
        <section className="section">
          <div className="detail-grid container">
            <div>
              <Eyebrow>QUELLO IN CUI CREDIAMO</Eyebrow>
              <h2>
                Una voce da rispettare.
                <br />
                Una forma da trovare.
              </h2>
              <p>
                Non tutti i libri hanno lo stesso obiettivo. Prima di proporre un intervento
                ascoltiamo il progetto: a chi parla, cosa vuole lasciare, dove si trova oggi.
              </p>
              <p>
                La tecnologia editoriale può semplificare alcuni passaggi. La lettura, il confronto
                e le scelte professionali restano centrali.
              </p>
            </div>
            <div className="detail-sidebar">
              <div className="detail-panel">
                <h3>Chiarezza</h3>
                <p>Perimetro, revisioni e consegne definiti prima di iniziare.</p>
              </div>
              <div className="detail-panel">
                <h3>Accompagnamento</h3>
                <p>Feedback comprensibile, confronto e scelte condivise.</p>
              </div>
              <div className="detail-panel">
                <h3>Responsabilità</h3>
                <p>Nessuna promessa di vendite, premi o risultati che non possiamo verificare.</p>
              </div>
            </div>
          </div>
        </section>
        <CTA />
      </Shell>
    );
  if (route === "casi-studio")
    return (
      <Shell>
        <Intro
          eyebrow="I PROGETTI, RACCONTATI BENE"
          title={
            <>
              Dietro un libro,
              <br />
              <em>c’è un percorso.</em>
            </>
          }
          description="Esplora un esempio editoriale: il testo di partenza, una possibile revisione e le decisioni da condividere. È una dimostrazione, non un caso cliente."
          crumb={route}
          cta={false}
        />
        <BeforeAfter />
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="case-note container">
            <h3>Come leggere questo esempio.</h3>
            <p>
              Osserva come cambiano ritmo e chiarezza, senza perdere il senso del testo. I casi
              cliente saranno pubblicati solo con materiali verificati e autorizzati.
            </p>
            <Link href="/come-funziona" className="text-link" style={{ marginTop: 25 }}>
              Intanto, scopri il metodo <ArrowRight size={18} />
            </Link>
          </div>
        </section>
        <CTA />
      </Shell>
    );
  return (
    <Shell>
      <Intro
        eyebrow="INFORMAZIONI DEL SITO"
        title={
          route === "privacy" ? (
            <>
              I tuoi dati.
              <br />
              <em>Informazioni chiare.</em>
            </>
          ) : (
            <>
              Note <em>legali.</em>
            </>
          )
        }
        description="Questa sezione deve essere completata con i dati e le condizioni ufficiali di Proemios prima dell’apertura al pubblico."
        crumb={route}
        cta={false}
      />
      <section className="section">
        <div className="legal-body container">
          <div className="note">
            <strong>Bozza da completare.</strong> I dati del titolare, i recapiti ufficiali e le
            condizioni operative non sono stati forniti. Questa pagina non costituisce
            un’informativa definitiva.
          </div>
          {route === "privacy" ? (
            <>
              <h2>Cosa viene salvato in questa versione</h2>
              <p>
                I moduli salvano nome, email, messaggio, tipo di richiesta e informazioni sul
                progetto. La conferma di lettura viene registrata insieme alla data. Un
                identificativo derivato dall’indirizzo di rete viene utilizzato per limitare invii
                ripetuti.
              </p>
              <h2>Finalità dei moduli</h2>
              <p>
                Le informazioni vengono raccolte per permettere la valutazione della richiesta. Non
                avviene un’iscrizione automatica a newsletter e non è previsto l’invio di notifiche
                email in questa versione.
              </p>
              <h2>Informazioni da integrare prima dell’uso pubblico</h2>
              <p>
                Titolare e contatti, base giuridica, destinatari e fornitori, tempi di
                conservazione, eventuali trasferimenti e modalità di esercizio dei diritti devono
                essere definiti e verificati.
              </p>
              <h2>Contenuti riservati</h2>
              <p>
                Non inserire dati sensibili, informazioni private di terze persone o interi
                manoscritti nei moduli. L’invio dei file va concordato separatamente.
              </p>
            </>
          ) : (
            <>
              <h2>Identità del servizio</h2>
              <p>
                Ragione sociale, partita IVA, sede e recapiti ufficiali: dati da inserire dalla
                configurazione reale del progetto.
              </p>
              <h2>Proposte e acquisti</h2>
              <p>
                Il sito permette di esplorare servizi e salvare richieste. Non mostra un listino
                ufficiale, non incassa pagamenti e non genera contratti. Attività, prezzi e
                condizioni vengono concordati nella proposta.
              </p>
              <h2>Materiali dimostrativi</h2>
              <p>
                Le anteprime della dashboard e gli esempi di revisione sono dimostrativi. La
                copertina “La forma delle storie” è un’immagine illustrativa, non un caso studio. Le
                schede autore e le testimonianze in attesa di verifica sono identificate come tali.
              </p>
            </>
          )}
        </div>
      </section>
    </Shell>
  );
}
