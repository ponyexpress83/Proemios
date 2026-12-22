"use client";
import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, X } from "lucide-react";
import Link from "./link";
import { Logo } from "./brand";
import { BRAND } from "@/config/brand";
import { TITOLARE } from "@/config/legal";
import { services, paths } from "@/lib/editorial-content";
const nav: [string, string][] = [
  ["Servizi", "/servizi"],
  ["Percorsi", "/percorsi"],
  ["Analisi gratuita", "/analisi-manoscritto"],
  ["Il nostro metodo", "/come-funziona"],
  ["Guide e risorse", "/blog"],
];
/** Nel menu del telefono, sotto le voci principali: consulenze e servizi per aziende. */
const secondary: [string, string][] = [
  ["Consulenze", "/contatti?motivo=consulenza"],
  ["Per agenzie e aziende", "/per-agenzie"],
  ["Contatti", "/contatti"],
];
/**
 * `analysisReady` riguarda solo la lettura AI: le statistiche gratuite nel browser sono sempre disponibili, quindi il link resta.
 * `accountsReady`: l'area autori compare solo quando accesso ed email funzionano davvero.
 */
export function Header({ accountsReady = false }: { analysisReady?: boolean; accountsReady?: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() ?? "/";
  const current = (h: string) => (pathname === h || pathname.startsWith(h + "/") ? ("page" as const) : undefined);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const [scroll, setScroll] = useState(false);
  useEffect(() => {
    const fn = () => setScroll(window.scrollY > 12);
    fn();
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);
  return (
    <>
      <header className={"header " + (scroll ? "scrolled" : "")}>
        <div className="nav-wrap">
          <Logo />
          <nav aria-label="Navigazione principale" className="desktop-nav">
            {nav.map(([n, h]) => (
              <Link key={h} href={h} aria-current={current(h)}>
                {n}
              </Link>
            ))}
          </nav>
          <div className="nav-actions">
            {accountsReady && (
              <Link href="/accedi" className="login-link">
                Area autori
              </Link>
            )}
            <Link className="button small header-cta" href="/preventivo">
              Calcola il preventivo <ArrowRight size={15} aria-hidden />
            </Link>
            <button
              ref={menuButton}
              className="menu-toggle"
              aria-label={open ? "Chiudi menu" : "Apri menu"}
              aria-expanded={open}
              aria-controls="mobile-nav"
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        {open && (
          <nav id="mobile-nav" className="mobile-nav" aria-label="Menu mobile">
            {nav.map(([n, h]) => (
              <Link key={h} href={h} aria-current={current(h)} onClick={() => setOpen(false)}>
                {n}
                <ArrowRight size={18} />
              </Link>
            ))}
            <Link href="/preventivo" className="button" onClick={() => setOpen(false)}>
              Calcola il preventivo <ArrowRight size={18} aria-hidden />
            </Link>
            <Link href="/analisi-manoscritto" className="button secondary" onClick={() => setOpen(false)}>
              Analizza il tuo testo
            </Link>
            <div className="mobile-nav__secondary">
              {secondary.map(([n, h]) => (
                <Link key={h} href={h} onClick={() => setOpen(false)}>
                  {n}
                </Link>
              ))}
              {accountsReady && (
                <Link href="/accedi" onClick={() => setOpen(false)}>
                  Area autori
                </Link>
              )}
            </div>
          </nav>
        )}
      </header>
    </>
  );
}
export function Footer({ accountsReady = false }: { accountsReady?: boolean }) {
  const cols = [
    ["Servizi", ...services.map((s) => [s.title, "/servizi/" + s.slug])],
    ["Percorsi", ...paths.map((p) => [p.title, "/percorsi/" + p.slug])],
    [
      "Azienda",
      ["Chi siamo", "/chi-siamo"],
      ["Consulenze", "/contatti?motivo=consulenza"],
      ["Per agenzie", "/per-agenzie"],
      ["Contatti", "/contatti"],
    ],
    [
      "Risorse",
      ["Il nostro metodo", "/come-funziona"],
      ["Guide editoriali", "/blog"],
      ["Analisi gratuita del testo", "/analisi-manoscritto"],
    ],
    ["Legale", ["Privacy", "/privacy"], ["Termini", "/termini"], ["Cookie", "/cookie"], ["Crediti e licenze", "/crediti"]],
  ];
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-top">
          <div>
            <Logo />
            <p>{BRAND.payoff}.</p>
            <p className="footer-reassurance">
              Costi chiari. Scelte condivise. La tua voce, sempre.
            </p>
          </div>
          {accountsReady ? (
            <Link href="/accedi" className="text-link">
              Accedi all’area autori <ArrowRight size={18} />
            </Link>
          ) : (
            <Link href="/preventivo" className="text-link">
              Calcola il tuo preventivo <ArrowRight size={18} />
            </Link>
          )}
        </div>
        <div className="footer-columns">
          {cols.map((c) => (
            <div key={c[0] as string}>
              <h2>{c[0] as string}</h2>
              {c.slice(1).map((l, i) => (
                <Link key={i} href={l[1] as string}>
                  {l[0]}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Proemios</span>
          <span>Una storia alla volta.</span>
          <span>Un servizio di {TITOLARE.ragioneSociale}</span>
          {accountsReady ? (
            <span className="footer-riservato">
              <Link href="/accesso-team">Accesso team</Link> · <Link href="/accesso-partner">Accesso partner</Link>
            </span>
          ) : null}
          <Link href="/preventivo">
            Iniziamo dal tuo progetto <ArrowRight size={16} />
          </Link>
        </div>
        <p className="footer-legale">
          {TITOLARE.ragioneSociale} · {TITOLARE.sedeLegale} · P. IVA e C.F. {TITOLARE.partitaIva} · {TITOLARE.registroImprese} · Capitale sociale {TITOLARE.capitaleSociale} · PEC {TITOLARE.pec}
        </p>
      </div>
    </footer>
  );
}
