/**
 * Testi della homepage condivisi fra la versione pubblica e la proposta di
 * fase 5 (/varianti/d): una sola fonte, così l'anteprima non può divergere
 * dai testi approvati. Nessun prezzo.
 */
import { localStats } from "@/lib/local-stats";

export const DEMO_TEXT =
  "Quando torno al paese si accorse che tutto era cambiato, ma anche che tutto era rimasto uguale. Le case era sempre li, e la piazza era sempre quella piazza che conosceva cosi bene, perchè ci aveva giocato da bambino.";

export const HERO = {
  title: "Dai forma alla tua storia.",
  lead: "La cura di una casa editrice per il tuo libro: correzione, editing, scrittura e pubblicazione con editor professionisti. Ogni intervento è una proposta: la decisione resta tua.",
  facts: ["I diritti restano tuoi", "Stima senza lasciare dati", "Ogni fase la approvi tu"],
} as const;

export const PENCILS_LEAD =
  "Il rosso sistema la forma: refusi, accenti, concordanze. Il blu lavora su ritmo, chiarezza e struttura. Prova lo stesso paragrafo con l’una e con l’altra matita.";

export const PATHS = [
  { title: "Ho già scritto un libro", text: "Editing o correzione, poi copertina, impaginazione e pubblicazione: scegli tu fin dove arrivare.", href: "/preventivo?stato=finito-da-revisionare" },
  { title: "Voglio scrivere un libro", text: "Da appunti, ricordi o un’idea: lo costruiamo insieme, per fasi, con la tua voce.", href: "/preventivo?stato=solo-materiali" },
  { title: "Mi serve un solo servizio", text: "Una lavorazione — correzione, editing, copertina, impaginazione o ebook — senza pacchetti aggiunti.", href: "/preventivo?singolo=1" },
] as const;

/** Homepage pubblica: i sei bisogni da cui parte chi arriva (master prompt PR 35, §2). */
export const NEEDS = [
  { title: "Ho già scritto un libro", text: "Dalla revisione alla pubblicazione: scegli tu fin dove arrivare.", href: "/percorsi/libro-gia-scritto" },
  { title: "Ho un manoscritto da migliorare", text: "Struttura, ritmo e chiarezza, con la tua voce al centro.", href: "/servizi/editing" },
  { title: "Ho un’idea da sviluppare", text: "Da appunti, ricordi o un progetto: lo costruiamo insieme, per fasi.", href: "/percorsi/idea-da-sviluppare" },
  { title: "Ho scritto con il supporto dell’AI", text: "Un editing vero su voce, ripetizioni e coerenza. Nessuna promessa sui rilevatori.", href: "/percorsi/scritto-con-ai" },
  { title: "Voglio pubblicare", text: "Formati, metadati, ISBN e piattaforme, con i controlli prima dell’uscita.", href: "/servizi/pubblicazione" },
  { title: "Ho pubblicato, ma non vendo", text: "Rivediamo come si presenta il libro e prepariamo una promozione misurabile.", href: "/percorsi/libro-pubblicato" },
] as const;

/** Famiglie dei mestieri, codificate a colore in tutto il sistema. */
export const FAMIGLIA: Record<string, "testo" | "forma" | "uscita"> = {
  "correzione-bozze": "testo",
  editing: "testo",
  ghostwriting: "testo",
  impaginazione: "forma",
  copertina: "forma",
  pubblicazione: "uscita",
  promozione: "uscita",
};

export const SERVICE_BLURB: Record<string, string> = {
  "correzione-bozze": "L’ultima cura prima della stampa: refusi, punteggiatura, uniformità.",
  editing: "Ritmo, struttura e chiarezza, con la tua voce al centro.",
  ghostwriting: "Scriviamo con te il libro che hai in mente, dalle interviste al manoscritto.",
  impaginazione: "Pagine equilibrate e leggibili, per la carta e per il digitale.",
  copertina: "Una copertina originale che racconta il libro a colpo d’occhio.",
  pubblicazione: "ISBN, metadati e caricamento sui canali concordati.",
  promozione: "Un’uscita pensata: materiali, presentazione e primi lettori.",
};

export const QUOTE_FACTORS: [string, string][] = [
  ["Lunghezza del testo", "Parole o cartelle: il preventivatore le conta per te."],
  ["Profondità dell’intervento", "Correzione, editing leggero o strutturale."],
  ["Modalità di lavorazione", "Solo lavoro umano o con strumenti di supporto."],
  ["Tempi", "Standard o prioritari."],
  ["Servizi richiesti", "Copertina, impaginazione, ebook, pubblicazione."],
];

export const TRUST = [
  { title: "Riservatezza", text: "Il testo lo leggono solo le persone che lavorano al tuo libro." },
  { title: "Diritti tuoi", text: "Condividere il manoscritto non trasferisce i diritti; nel ghostwriting li fissa il contratto." },
  { title: "Approvazioni", text: "Ogni consegna passa da te: approvi o chiedi una revisione." },
  { title: "Un referente", text: "Editor, grafici e specialisti di pubblicazione, coordinati da una persona." },
] as const;

/** Le misure del paragrafo dimostrativo, calcolate con lo stesso motore di Kalamos. */
export function calamoRows(): [string, string][] {
  const result = localStats(DEMO_TEXT);
  const s = result.ok ? result.stats : null;
  if (!s) return [];
  const fmt = (n: number, d = 0) => n.toLocaleString("it-IT", { maximumFractionDigits: d, minimumFractionDigits: d });
  return [
    ["Parole", fmt(s.length.words)],
    ["Battute, spazi inclusi", fmt(s.length.chars)],
    ["Frasi", fmt(s.metriche.frasi)],
    ["Parole per frase, in media", fmt(s.metriche.parolePerFrase, 1)],
    ["Frase più lunga", `${fmt(s.fraseMassima)} parole`],
    ["Leggibilità (indice Gulpease)", `${fmt(s.metriche.gulpease)} su 100`],
    ...(s.ripetute[0] ? ([["Parola più ripetuta", `«${s.ripetute[0].parola}», ${s.ripetute[0].volte} volte`]] as [string, string][]) : []),
  ];
}
