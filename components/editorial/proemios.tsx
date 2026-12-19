"use client";
import { useState, useEffect, useRef, type ReactNode } from "react";
import Image from "next/image";
import { Eyebrow } from "./elements";
export { Eyebrow, Dashboard } from "./elements";
import Link from "@/components/editorial/link";
import {
  ArrowRight,
  Check,
  MessageSquare,
  Folder,
  CheckCircle2,
  CreditCard,
  Package,
  Layers,
} from "lucide-react";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/editorial/accordion";
export { BeforeAfter } from "./before-after";
import { services, paths, workflow } from "@/lib/editorial-content";
export function Shell({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    )
      return;
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("scroll-reveal");
            observer.unobserve(e.target);
          }
        }),
      { threshold: 0.1 },
    );
    document
      .querySelectorAll(".section-heading,.team-grid,.timeline-step")
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return <>{children}</>;
}
/** Chiusura delle pagine interne: `href` porta con sé il servizio o il percorso della pagina. */
export function CTA({ href = "/preventivo" }: { href?: string }) {
  return (
    <section className="quote-section">
      <div className="quote-inner container">
        <div>
          <Eyebrow>IL PROSSIMO CAPITOLO</Eyebrow>
          <h2>
            Quanto costa
            <br />
            il tuo <em>progetto?</em>
          </h2>
          <p>
            Raccontaci dove sei arrivato e scopri
            <br className="desktop-break" /> quale percorso può servirti.
          </p>
        </div>
        <div className="quote-actions">
          <Link href={href} className="button">
            {href.startsWith("/contatti") ? "Richiedi una proposta" : "Calcola il preventivo"} <ArrowRight size={20} />
          </Link>
          <Link href="/contatti" className="text-link">
            Parla con noi <ArrowRight size={18} />
          </Link>
          <small>Un percorso su misura, con costi chiari.</small>
        </div>
      </div>
    </section>
  );
}
export function PathCards() {
  return (
    <div className="path-index">
      {paths.map((p, i) => {
        return (
          <Link className="path-row" href={"/percorsi/" + p.slug} key={p.slug} data-index={i}>
            <span className="path-row__text">
              <h3>{p.title}</h3>
              <p>{p.short}</p>
            </span>
            <span className="path-row__cta">
              Esplora il percorso <ArrowRight size={18} />
            </span>
          </Link>
        );
      })}
    </div>
  );
}
export function Timeline() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fn = () => {
      if (!ref.current) return;
      const r = ref.current.getBoundingClientRect();
      const p = Math.min(
        1,
        Math.max(0, (window.innerHeight * 0.8 - r.top) / (r.height + window.innerHeight * 0.25)),
      );
      ref.current.style.setProperty("--progress", String(p));
    };
    fn();
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);
  return (
    <div className="timeline" ref={ref}>
      <div className="timeline-track">
        <span />
      </div>
      {workflow.map(([title, desc], i) => (
        <div className="timeline-step" key={title}>
          <div className="step-circle">0{i + 1}</div>
          <h3>{title}</h3>
          <p>{desc}</p>
        </div>
      ))}
    </div>
  );
}
export function Platform() {
  const features = [
    ["Stato progetto", Layers],
    ["Messaggi", MessageSquare],
    ["File", Folder],
    ["Approvazioni", CheckCircle2],
    ["Pagamenti", CreditCard],
    ["Consegne", Package],
  ] as const;
  return (
    <section className="platform-section">
      <div className="platform-grid container">
        <div>
          <Eyebrow>IL TUO SPAZIO PROEMIOS</Eyebrow>
          <h2>
            Il tuo libro.
            <br />
            <em>Tutto sotto controllo.</em>
          </h2>
          <p>
            Revisioni, messaggi, approvazioni, pagamenti e consegne. Il progetto non si perde tra
            email e allegati: sai sempre dove sei e cosa succede dopo.
          </p>
          <div className="platform-features">
            {features.map(([name, Icon]) => (
              <span key={name}>
                <Icon size={18} />
                {name}
              </span>
            ))}
          </div>
          <Link href="/accedi" className="text-link">
            Accedi all’area autore <ArrowRight size={18} />
          </Link>
        </div>
        <figure className="platform-visual platform-shot">
          <Image
            src="/images/area-autore.jpg"
            alt="La panoramica dell'area autore di Proemios: prossimo passo, progetti, proposte e referente"
            width={1440}
            height={840}
            sizes="(max-width: 900px) 100vw, 55vw"
            loading="lazy"
          />
          <figcaption>L’area autore com’è oggi, fotografata con un account di prova.</figcaption>
        </figure>
      </div>
    </section>
  );
}
export function ServicesGrid() {
  const groups = ["Revisione", "Scrittura", "Design e produzione", "Pubblicazione", "Promozione"];
  const body = (g: string, i: number) => (
    <>
      <p>
        {
          [
            "Più chiarezza. La stessa voce.",
            "Le parole che danno forma all’idea.",
            "Dalla pagina alla copertina.",
            "Tutti i passaggi verso i lettori.",
            "Un’uscita pensata, non improvvisata.",
          ][i]
        }
      </p>
      <div className="service-links">
        {services
          .filter((s) => s.group === g)
          .map((s) => (
            <Link href={"/servizi/" + s.slug} key={s.slug}>
              {s.title}
              <ArrowRight size={16} />
            </Link>
          ))}
        {i === 0 && <span>Revisione linguistica</span>}
        {i === 1 && <span>Co-writing</span>}
        {i === 2 && <span>EPUB</span>}
        {i === 3 && <span>Amazon KDP · ISBN · Metadati</span>}
      </div>
    </>
  );
  return (
    <Accordion
      type="multiple"
      defaultValue={[
        "Revisione",
        "Scrittura",
        "Design e produzione",
        "Pubblicazione",
        "Promozione",
      ]}
      className="service-grid unified-services"
    >
      {groups.map((g, i) => (
        <AccordionItem value={g} className={"service-area service-" + i} key={g}>
          <AccordionTrigger className="unified-service-trigger">
            <span>{g}</span>
          </AccordionTrigger>
          <AccordionContent>{body(g, i)}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

export function Team() {
  return (
    <section className="team-section section">
      <div className="container">
        <div className="section-heading">
          <div>
            <Eyebrow>IL VALORE DEL CONFRONTO</Eyebrow>
            <h2>
              Non lavori con una piattaforma.
              <br />
              Lavori con <em>persone.</em>
            </h2>
          </div>
          <Link href="/chi-siamo" className="text-link">
            Conosci il nostro approccio <ArrowRight size={18} />
          </Link>
        </div>
        <div className="team-grid team-grid--plain">
          <div className="team-roles">
            {[
              ["Editor", "Legge in profondità. Lavora con la tua voce."],
              ["Project manager", "Tiene insieme tempi, persone e consegne."],
              ["Grafico editoriale", "Dà al libro una forma coerente."],
              ["Publishing specialist", "Ti accompagna nei passaggi di pubblicazione."],
            ].map(([r, d], i) => (
              <div key={r} data-role={i}>
                <div>
                  <h3>{r}</h3>
                  <p>{d}</p>
                </div>
              </div>
            ))}
            <div><div><h3>Valerio Gestri</h3><p>Responsabile di Proemios. Coordina il percorso e il confronto con le persone che lavorano al tuo libro.</p></div></div><small>Competenze che entrano nel percorso quando servono al tuo libro.</small>
          </div>
        </div>
      </div>
    </section>
  );
}
export function Testimonials() {
  return null;
}
export function Orbit() {
  const [active, setActive] = useState(0);
  const stages = [
    "Manoscritto",
    "Editing",
    "Revisione",
    "Copertina",
    "Impaginazione",
    "Pubblicazione",
  ];
  return (
    <section className="orbit-section">
      <div className="orbit-grid container">
        <div>
          <Eyebrow>IL PROGETTO PRENDE FORMA</Eyebrow>
          <h2>
            Una pagina alla volta.
            <br />
            <em>Un passo più vicino.</em>
          </h2>
          <p>
            Dal primo file al libro pronto, ogni fase ha il suo spazio. Scegli una tappa per
            esplorare il percorso.
          </p>
          <div className="stage-description" aria-live="polite">
            <span>0{active + 1} / 06</span>
            <h3>{stages[active]}</h3>
            <p>
              {
                [
                  "Il punto di partenza: la tua idea, i tuoi materiali, la tua voce.",
                  "Struttura, ritmo e chiarezza, con il confronto dell’editor.",
                  "Rileggi le modifiche e approvi la versione successiva.",
                  "Una direzione visiva che racconta il tuo libro.",
                  "Pagine equilibrate, leggibili e pronte per il formato scelto.",
                  "I file approvati e le impostazioni per il canale concordato.",
                ][active]
              }
            </p>
          </div>
        </div>
        <div className="orbit-visual">
          <div className="orbit-ring ring-one" />
          <div className="orbit-ring ring-two" />
          <Image
            src="/images/editorial-hero.webp"
            width={500}
            height={500}
            sizes="(max-width: 768px) 90vw, 40vw"
            alt="Il libro al centro del percorso editoriale"
            loading="lazy"
          />
          {stages.map((s, i) => (
            <button
              className={"orbit-label orbit-" + i + (active === i ? " active" : "")}
              onClick={() => setActive(i)}
              key={s}
              aria-pressed={active === i}
            >
              <span>{i < active ? <Check size={13} /> : i + 1}</span>
              {s}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
export function Agency() {
  return (
    <section className="section agency-section">
      <div className="agency-card container">
        <div>
          <Eyebrow>PROEMIOS PER AGENZIE</Eyebrow>
          <h2>
            Il tuo cliente.
            <br />
            Il tuo brand.
            <br />
            <em>La nostra infrastruttura.</em>
          </h2>
          <p>
            White-label per agenzie, publisher e partner. Un percorso editoriale coordinato, dietro
            la tua identità.
          </p>
          <Link href="/per-agenzie" className="button secondary">
            Scopri Proemios per agenzie <ArrowRight size={18} />
          </Link>
        </div>
        <ul className="agency-points">
          <li><strong>La relazione resta tua</strong>: il cliente parla con te.</li>
          <li><strong>Brand, accessi, file e approvazioni</strong> si definiscono nel progetto white-label.</li>
          <li><strong>Configurazione e disponibilità</strong> si verificano per ogni partner.</li>
        </ul>
      </div>
    </section>
  );
}
