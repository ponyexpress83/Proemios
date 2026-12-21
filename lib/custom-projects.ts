/**
 * Progetti ad alta personalizzazione: nessun prezzo automatico (non c'è una base
 * di calcolo affidabile). Il cliente lascia un briefing con il volume di lavoro
 * e la richiesta va al commerciale (Edgar), che prepara un preventivo su misura.
 * Una sola fonte per il modulo, lo schema del server e le notifiche.
 */
export const CUSTOM_PROJECT_KINDS = ["archivio", "genealogia", "autobiografia", "impresa", "comunicazione", "ufficio-stampa", "studio"] as const;
export type CustomProjectKind = (typeof CUSTOM_PROJECT_KINDS)[number];

export const CUSTOM_PROJECTS: Record<CustomProjectKind, { label: string; hint: string; volume: [string, string, string] }> = {
  archivio: {
    label: "Archivio di famiglia o documenti da organizzare",
    hint: "Che materiali hai (lettere, foto, diari, documenti), quanti sono, che periodo coprono e cosa vorresti ottenere.",
    volume: ["Una scatola o un album", "Più scatole o un archivio piccolo", "Un archivio ampio o di più generazioni"],
  },
  genealogia: {
    label: "Ricerca genealogica e storia di famiglia",
    hint: "Da quali nomi, luoghi e date parti, che documenti hai già e fin dove vorresti risalire.",
    volume: ["Una linea familiare", "Più rami", "Più rami e più paesi"],
  },
  autobiografia: {
    label: "Autobiografia, biografia o memorie",
    hint: "Di chi è la storia, che periodo copre, se ci sono già appunti o registrazioni e che libro immagini.",
    volume: ["Un libro breve", "Un libro di media lunghezza", "Un libro ampio, con interviste"],
  },
  impresa: {
    label: "Libro d’impresa o storia aziendale",
    hint: "Di che azienda si tratta, a chi è destinato il libro, che materiali esistono e una scadenza, se c’è.",
    volume: ["Un volume celebrativo breve", "Un libro con interviste", "Un progetto con archivio e più autori"],
  },
  comunicazione: {
    label: "Comunicazione professionale (LinkedIn, articoli, personal branding)",
    hint: "La tua attività, il pubblico che vuoi raggiungere, i canali che usi e con che frequenza vorresti pubblicare.",
    volume: ["Pochi contenuti al mese", "Un piano mensile continuativo", "Un piano con più canali"],
  },
  "ufficio-stampa": {
    label: "Ufficio stampa e promozione",
    hint: "Il libro o l’attività da promuovere, la data d’uscita, il pubblico e cosa è già stato fatto.",
    volume: ["Un comunicato e un primo invio", "Una campagna di lancio", "Un’attività continuativa"],
  },
  studio: {
    label: "Proemios Studio per case editrici e agenzie",
    hint: "Che organizzazione rappresenti, quanti titoli o progetti gestite all’anno e cosa vorreste dalla piattaforma.",
    volume: ["Pochi titoli all’anno", "Una collana o un catalogo", "Più marchi o una rete di collaboratori"],
  },
};

export const customProjectKind = (v?: string): CustomProjectKind | undefined =>
  (CUSTOM_PROJECT_KINDS as readonly string[]).includes(v ?? "") ? (v as CustomProjectKind) : undefined;
