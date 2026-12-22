/**
 * Inventario delle fotografie di terzi usate nelle pagine pubbliche, con i dati
 * che le licenze richiedono. Una sola fonte per la pagina /crediti, raggiungibile dal footer
 * di tutte le pagine pubbliche (id = ancora nella pagina).
 * Licenze verificate sulla pagina del file su Wikimedia Commons il 21/12/2026.
 * Aggiungere qui ogni nuova foto di terzi prima di pubblicarla.
 */
export type ImageCredit = {
  id: string;
  file: string;
  soggetto: string;
  autore: string;
  titolo: string;
  fonte: string;
  licenza: string;
  licenzaUrl: string;
  modifiche: string;
  derivata?: string;
  dove: string;
};

export const IMAGE_CREDITS: ImageCredit[] = [
  {
    id: "pagina-impaginata",
    file: "/images/fase5/pagina-impaginata.webp",
    soggetto: "Un dizionario latino aperto, pagine su due colonne (Totius Latinitatis Lexicon di Egidio Forcellini)",
    autore: "Dr. Marcus Gossler",
    titolo: "Latin dictionary",
    fonte: "https://commons.wikimedia.org/wiki/File:Latin_dictionary.jpg",
    licenza: "CC BY-SA 3.0",
    licenzaUrl: "https://creativecommons.org/licenses/by-sa/3.0/deed.it",
    modifiche: "Scontornata dallo sfondo, ridimensionata e convertita in WebP.",
    derivata: "La versione modificata è un’opera derivata ed è distribuita con la stessa licenza CC BY-SA 3.0.",
    dove: "Homepage, apertura",
  },
  {
    id: "biblioteca",
    file: "/images/fase5/biblioteca.webp",
    soggetto: "Gli archi della Oberlausitzische Bibliothek der Wissenschaften a Görlitz",
    autore: "Ralf Roletschek",
    titolo: "13-11-02-olb-by-RalfR-03",
    fonte: "https://commons.wikimedia.org/wiki/File:13-11-02-olb-by-RalfR-03.jpg",
    licenza: "CC BY 3.0",
    licenzaUrl: "https://creativecommons.org/licenses/by/3.0/deed.it",
    modifiche: "Ricolorata in duotono blu notte e sabbia, ritagliata e convertita in WebP.",
    dove: "Homepage, chiusura",
  },
];

export const creditHref = (id: string) => `/crediti#${id}`;
