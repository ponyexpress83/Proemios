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
  lead: "Studio editoriale per autori, professionisti e aziende. Rendiamo più forte il manoscritto che hai, scriviamo con te quello che hai in mente e portiamo il libro fino ai lettori, con editor professionisti.",
  note: "Stima immediata, senza registrazione",
  facts: ["I diritti restano tuoi", "Ogni fase la approvi tu", "Un referente dall’inizio alla fine"],
  /** Chi arriva, in una riga: chiude la prima schermata e porta ai percorsi. */
  audience: ["Romanzi e racconti", "Memorie e storie di famiglia", "Saggi e libri professionali", "Libri d’impresa"],
} as const;

export const PENCILS_LEAD =
  "Il rosso sistema la forma: refusi, accenti, concordanze. Il blu lavora su ritmo, chiarezza e struttura. Prova lo stesso paragrafo con l’una e con l’altra matita.";

export const PATHS = [
  { title: "Ho già scritto un libro", text: "Editing o correzione, poi copertina, impaginazione e pubblicazione: scegli tu fin dove arrivare.", href: "/preventivo?stato=finito-da-revisionare" },
  { title: "Voglio scrivere un libro", text: "Da appunti, ricordi o un’idea: lo costruiamo insieme, per fasi, con la tua voce.", href: "/preventivo?stato=solo-materiali" },
  { title: "Mi serve un solo servizio", text: "Una lavorazione — correzione, editing, copertina, impaginazione o ebook — senza pacchetti aggiunti.", href: "/preventivo?singolo=1" },
] as const;

/** Homepage pubblica: i sei punti di partenza. Ogni scheda dice il problema e dove porta. */
export const NEEDS = [
  { title: "Ho già scritto un libro", text: "Non sai se è pronto né da dove cominciare: valutiamo il testo e ti diciamo cosa serve, fino alla pubblicazione.", href: "/percorsi/libro-gia-scritto", cta: "Il percorso completo", tono: "carta" },
  { title: "Ho un manoscritto da migliorare", text: "La storia c’è, ma il ritmo, la struttura o la voce non convincono. Ci lavora un editor, con te.", href: "/servizi/editing", cta: "L’editing", tono: "carta" },
  { title: "Ho un’idea e voglio scrivere un libro", text: "Appunti, ricordi o un progetto, ma la pagina resta bianca: lo costruiamo insieme, capitolo per capitolo.", href: "/percorsi/idea-da-sviluppare", cta: "Dall’idea al libro", tono: "notte" },
  { title: "Ho scritto con il supporto dell’AI", text: "Il testo suona generico o ripetitivo: un editing vero su voce e coerenza. Nessuna promessa sui rilevatori.", href: "/percorsi/scritto-con-ai", cta: "La revisione del testo", tono: "carta" },
  { title: "Voglio pubblicare il mio libro", text: "Formati, ISBN, metadati e piattaforme: prepariamo i file e controlliamo tutto prima dell’uscita.", href: "/servizi/pubblicazione", cta: "La pubblicazione", tono: "nebbia" },
  { title: "Ho pubblicato, ma non vendo", text: "Copertina, scheda e promozione decidono se un lettore si ferma: rivediamo come si presenta il libro.", href: "/percorsi/libro-pubblicato", cta: "Il rilancio", tono: "nebbia" },
] as const;

/**
 * Percorsi completi in evidenza: combinazioni del listino esistente, aperte nel
 * preventivatore già configurate. Nessun prezzo nuovo e nessuno sconto.
 */
export const PERCORSI_COMPLETI = [
  { title: "Dal manoscritto al libro pubblicato", per: "Per chi ha finito di scrivere", fasi: ["Valutazione", "Editing", "Correzione", "Copertina e impaginazione", "Pubblicazione"], href: "/preventivo?servizio=revisione-e-pubblicazione&stato=finito-da-revisionare", cta: "Calcola il percorso" },
  { title: "Dall’idea al libro", per: "Per chi ha una storia, non ancora un testo", fasi: ["Progetto e indice", "Scrittura con te", "Revisione", "Libro pronto"], href: "/preventivo?servizio=ghostwriting", cta: "Calcola il percorso" },
  { title: "Dall’archivio di famiglia al libro", per: "Per chi ha lettere, foto e documenti", fasi: ["Inventario dei materiali", "Ricerca e cronologia", "Scrittura", "Libro di famiglia"], href: "/percorsi/archivio-di-famiglia", cta: "Progetto su misura" },
  { title: "Rilancio di un libro pubblicato", per: "Per chi è già in libreria", fasi: ["Analisi della scheda", "Copertina e descrizione", "Promozione misurabile"], href: "/percorsi/libro-pubblicato", cta: "Il rilancio" },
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
