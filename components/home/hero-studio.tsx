"use client";
/**
 * Il pannello «Un libro prende forma» dell'apertura, recuperato dalla
 * versione di ottobre 2026 (commit 16fe696) e riportato nella homepage
 * attuale: sei fasi dal manoscritto alla pubblicazione, il libro corallo
 * che cambia stato a ogni fase, il clic sul libro che apre l'assistente
 * del preventivo. Avanza da solo solo se la pagina è visibile e
 * «riduci movimento» non è attivo; ogni fase si sceglie anche a mano.
 *
 * Stile: app/home.css sotto `.hp .hp-studio`; il libro è il componente
 * storico `Book` (volume in app/experience.css e app/refinements.css).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { BookOpen, Check, FileText, LayoutTemplate, MousePointer2, Palette, PenLine, Pause, Play } from "lucide-react";
import { Book } from "@/components/editorial/book";

const QuoteAssistant = dynamic(() => import("@/components/editorial/quote-assistant"), { ssr: false });

const stages = [
  { label: "Manoscritto", title: "Tutto comincia con la tua voce.", detail: "Un’idea, una bozza, una storia da raccontare. Partiamo da qui.", icon: FileText, output: "Il punto di partenza" },
  { label: "Editing", title: "La storia trova il suo ritmo.", detail: "L’editor lavora su struttura e stile, insieme a te.", icon: PenLine, output: "Struttura e voce" },
  { label: "Revisione", title: "Ogni parola, al suo posto.", detail: "Rileggi, commenti e approvi le modifiche al tuo testo.", icon: Check, output: "Il testo approvato" },
  { label: "Copertina", title: "La prima impressione conta.", detail: "Una direzione visiva che parla del libro e ai suoi lettori.", icon: Palette, output: "L’identità del libro" },
  { label: "Impaginazione", title: "Le parole diventano pagine.", detail: "Tipografia, spazi e formati: la lettura prende forma.", icon: LayoutTemplate, output: "Carta e digitale" },
  { label: "Pubblicazione", title: "Pronto per il prossimo capitolo.", detail: "I file approvati sono pronti per il canale che hai scelto.", icon: BookOpen, output: "Il tuo libro, pronto" },
] as const;

/** `foto`: nelle varianti di fase 4 il libro è la fotografia del volume rilegato (public/images/editorial-hero.webp), non il libro in CSS. */
export function HeroStudio({ foto = false }: { foto?: boolean } = {}) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantMounted, setAssistantMounted] = useState(false);
  const bookRef = useRef<HTMLButtonElement | null>(null);
  const [reduced, setReduced] = useState(true);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    const onVisibility = () => setPageVisible(!document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    const observer = "IntersectionObserver" in window
      ? new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)), { threshold: 0.25 })
      : null;
    if (!observer) setVisible(true);
    if (ref.current) observer?.observe(ref.current);
    return () => {
      media.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", onVisibility);
      observer?.disconnect();
    };
  }, []);

  const next = useCallback(() => setActive((a) => (a + 1) % stages.length), []);
  useEffect(() => {
    if (reduced || paused || hovered || assistantOpen || !visible || !pageVisible) return;
    const timer = window.setTimeout(next, 6000);
    return () => window.clearTimeout(timer);
  }, [active, reduced, paused, hovered, assistantOpen, visible, pageVisible, next]);

  const stage = stages[active]!;
  const Icon = stage.icon;
  return (
    <div
      ref={ref}
      className="hp-studio"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHovered(false); }}
    >
      <div className="hp-studio__head">
        <span>Un libro prende forma</span>
        <button
          type="button"
          className="hp-studio__play"
          aria-label={reduced ? "Avanza di una fase" : paused ? "Riprendi il percorso" : "Metti in pausa il percorso"}
          onClick={() => (reduced ? next() : setPaused((p) => !p))}
        >
          {paused || reduced ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
          <span>{reduced ? "Avanti" : paused ? "Riprendi" : "Pausa"}</span>
        </button>
      </div>
      <div className="hp-studio__body">
        <div className="hp-studio__slide" key={active} aria-live={paused || reduced ? "polite" : "off"}>
          <span className="hp-studio__icon"><Icon size={22} strokeWidth={1.5} aria-hidden /></span>
          <span className="hp-studio__step">0{active + 1} / 06 · {stage.label}</span>
          <p className="hp-studio__title">{stage.title}</p>
          <p className="hp-studio__detail">{stage.detail}</p>
          <span className="hp-studio__output"><Check size={14} aria-hidden /> {stage.output}</span>
        </div>
        <button
          ref={bookRef}
          type="button"
          className="hp-studio__book hero-scene-studio"
          aria-label="Apri l’assistente per il preventivo del tuo libro"
          onClick={() => { setAssistantMounted(true); setAssistantOpen(true); }}
        >
          {foto ? (
            <Image className="hp-studio__foto" src="/images/editorial-hero.webp" alt="" width={1000} height={1000} sizes="(max-width: 640px) 60vw, 380px" priority />
          ) : (
            <Book phase={active} />
          )}
          <span className="hp-studio__cue">
            <MousePointer2 size={18} aria-hidden />
            <span><strong>Clicca il libro</strong> Il tuo preventivo comincia qui</span>
          </span>
        </button>
      </div>
      <div className="hp-studio__steps" role="group" aria-label="Scegli una fase del percorso editoriale">
        {stages.map((item, i) => (
          <button
            type="button"
            key={item.label}
            aria-label={item.label + ": " + item.detail}
            aria-pressed={active === i}
            onClick={() => { setActive(i); setPaused(true); }}
          >
            <span>0{i + 1}</span>
            <small>{item.label}</small>
          </button>
        ))}
      </div>
      {assistantMounted && <QuoteAssistant open={assistantOpen} onOpenChange={setAssistantOpen} returnFocusRef={bookRef} />}
    </div>
  );
}
