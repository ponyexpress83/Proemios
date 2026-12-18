/**
 * Fotografie delle tre varianti di fase 4 (solo /varianti/*, anteprima).
 * Fonti verificate sulla pagina del file: autore e licenza sono riportati
 * in didascalia e in docs/design-fase-4/FONTI_IMMAGINI.md. Le immagini
 * illustrative dell'archivio del progetto e l'interfaccia con un progetto
 * di prova sono dichiarate come tali.
 */
export type Variante = "a" | "b" | "c" | "d";

export const FOTO = {
  manoscritto: {
    src: "/images/fase4/manoscritto-balzac.webp",
    w: 1280,
    h: 1518,
    alt: "Una pagina di Eugénie Grandet coperta di cancellature, aggiunte a margine e foglietti incollati da Balzac",
    credit: "Eugénie Grandet corretto a mano da Honoré de Balzac, 1833 · pubblico dominio, Wikimedia Commons",
  },
  manoscrittoDettaglio: {
    src: "/images/fase5/manoscritto-dettaglio.webp",
    w: 900,
    h: 675,
    alt: "Dettaglio di una bozza di Eugénie Grandet: righe cancellate e correzioni a mano di Balzac nei margini",
    credit: "Eugénie Grandet corretto a mano da Honoré de Balzac, 1833 · pubblico dominio, Wikimedia Commons (dettaglio)",
  },
  penna: {
    src: "/images/fase4/penna.webp",
    w: 1600,
    h: 1100,
    alt: "Pennino d’oro di una stilografica che scrive a mano su carta",
    credit: "Foto di Petar Milošević · CC BY-SA 4.0, Wikimedia Commons (ritagliata)",
  },
  caratteri: {
    src: "/images/fase4/caratteri-mobili.webp",
    w: 1600,
    h: 1063,
    alt: "Caratteri mobili in metallo nella cassa tipografica, con un compositoio",
    credit: "Foto di Willi Heidelbach · CC BY 2.5, Wikimedia Commons",
  },
  piattaforma: {
    src: "/images/fase4/area-autore.webp",
    w: 1600,
    h: 1000,
    alt: "L’area autore di Proemios con la colonna corallo e la scheda del progetto",
    credit: "Interfaccia reale dell’area autore, con un progetto di prova",
  },
  scrivania: {
    src: "/images/editor-desk.webp",
    w: 1200,
    h: 800,
    alt: "Bozze annotate a matita su un tavolo, accanto a un libro rilegato e a una tazza",
    credit: "Immagine illustrativa dell’archivio del progetto (ottobre 2026), non una foto del team",
  },
} as const;
