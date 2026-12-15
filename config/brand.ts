/**
 * Costanti di brand — unica fonte di verità.
 * Cambiare il brand deve richiedere di toccare (quasi) solo questo file.
 */

export const BRAND = {
  name: "Proemios",
  // Proemios è il marchio; la società che eroga i servizi è Smart Content.
  // L'anagrafica completa (sede, P. IVA, REA, PEC) sta in config/legal.ts.
  legalName: "Smart Content S.r.l.s.",
  payoff: "Dall'idea al lettore",
  payoffEn: "From idea to reader",
  // Dominio del sito (da confermare: le email sono su proemios.io). Il .com appartiene a terzi: non generare mai URL su proemios.com.
  domain: "proemios.it",
  url: "https://proemios.it",
  tagline:
    "Dall'idea al libro pubblicato. Servizi editoriali assistiti dalla tecnologia, verificati da professionisti.",
  description:
    "Dall’idea al libro: scrittura, editing, impaginazione, copertina e pubblicazione. Un percorso editoriale con costi chiari, approvazioni condivise e preventivo personalizzato.",
  email: {
    // Casella confermata dal titolare (dicembre 2026): le email sono su proemios.io.
    // Finché non esistono caselle dedicate, preventivi, agenzie e privacy usano info@.
    general: "info@proemios.io",
    quotes: "info@proemios.io",
    agencies: "info@proemios.io",
    privacy: "info@proemios.io",
  },
  social: {
    instagram: "", // TODO
    linkedin: "",
    facebook: "",
  },
  // Formulazione vincolante sull'AI (vedi §3.9 del brief). Usare ovunque l'AI interviene.
  aiDisclaimer:
    "Processo editoriale assistito dalla tecnologia e sottoposto a controllo professionale: ogni consegna viene verificata e approvata da un professionista.",
  aiAnalysisNotice:
    "Questo report è generato automaticamente e va inteso come prima diagnosi. La valutazione professionale completa avviene su richiesta.",
} as const;

export type Brand = typeof BRAND;
