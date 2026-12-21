/**
 * Progetti ad alta personalizzazione: nessun prezzo automatico (non c'è una base
 * di calcolo affidabile). Il cliente lascia un briefing con il volume di lavoro;
 * il commerciale (Edgar) fa una valutazione commerciale e operativa e poi prepara
 * il preventivo definitivo. Una sola fonte per il modulo, lo schema del server e le notifiche.
 * Le chiavi sono stabili (usate nei link `/contatti?motivo=progetto&tipo=…`): si aggiungono, non si rinominano.
 * `limite`: ciò che non promettiamo, mostrato nel modulo quando il tipo è scelto.
 */
export const CUSTOM_PROJECT_KINDS = [
  "ricerca-documentale",
  "archivio",
  "genealogia",
  "autobiografia",
  "romanzo-storia-vera",
  "impresa",
  "linkedin",
  "comunicazione",
  "social",
  "promozione-artistica",
  "comunicati-stampa",
  "ufficio-stampa",
  "pubblicazione-promozione",
  "studio",
] as const;
export type CustomProjectKind = (typeof CUSTOM_PROJECT_KINDS)[number];

type CustomProject = { label: string; hint: string; volume: [string, string, string]; limite?: string };

export const CUSTOM_PROJECTS: Record<CustomProjectKind, CustomProject> = {
  "ricerca-documentale": {
    label: "Ricerca e raccolta documentale",
    hint: "Su quale argomento, persona o periodo, che fonti conosci già e che cosa vorresti ottenere alla fine.",
    volume: ["Una ricerca mirata", "Una ricerca con più fonti", "Una ricerca ampia, in più archivi"],
    limite: "Il risultato dipende dalle fonti disponibili e accessibili: lo valutiamo insieme prima di iniziare.",
  },
  archivio: {
    label: "Archivio familiare o aziendale da organizzare",
    hint: "Che materiali hai (lettere, foto, diari, documenti), quanti sono, che periodo coprono e cosa vorresti ottenere.",
    volume: ["Una scatola o un album", "Più scatole o un archivio piccolo", "Un archivio ampio o di più generazioni"],
    limite: "Gli originali restano a te: concordiamo insieme come lavorare sulle copie.",
  },
  genealogia: {
    label: "Ricerca genealogica e storia di famiglia",
    hint: "Da quali nomi, luoghi e date parti, che documenti hai già e fin dove vorresti risalire.",
    volume: ["Una linea familiare", "Più rami", "Più rami e più paesi"],
    limite: "Fin dove si risale dipende dagli archivi e dai documenti conservati: non possiamo garantirlo in anticipo.",
  },
  autobiografia: {
    label: "Autobiografia, biografia o memorie",
    hint: "Di chi è la storia, che periodo copre, se ci sono già appunti o registrazioni e che libro immagini.",
    volume: ["Un libro breve", "Un libro di media lunghezza", "Un libro ampio, con interviste"],
  },
  "romanzo-storia-vera": {
    label: "Romanzo ispirato a una storia personale",
    hint: "Da quale storia vera parti, quanto vuoi restarle fedele, chi sono i protagonisti e che romanzo immagini.",
    volume: ["Un racconto lungo", "Un romanzo di media lunghezza", "Un romanzo ampio, con ricerche"],
  },
  impresa: {
    label: "Libro d’impresa o storia aziendale",
    hint: "Di che azienda si tratta, a chi è destinato il libro, che materiali esistono e una scadenza, se c’è.",
    volume: ["Un volume celebrativo breve", "Un libro con interviste", "Un progetto con archivio e più autori"],
  },
  linkedin: {
    label: "Gestione del profilo LinkedIn",
    hint: "La tua attività, chi vuoi raggiungere, com’è oggi il profilo e quanto spesso vorresti pubblicare.",
    volume: ["Profilo e pochi contenuti", "Un piano mensile", "Profilo, piano mensile e interazioni"],
    limite: "Curiamo profilo e contenuti; non garantiamo numeri di contatti, visualizzazioni o clienti.",
  },
  comunicazione: {
    label: "Comunicazione professionale (articoli, newsletter, personal branding)",
    hint: "La tua attività, il pubblico che vuoi raggiungere, i canali che usi e con che frequenza vorresti pubblicare.",
    volume: ["Pochi contenuti al mese", "Un piano mensile continuativo", "Un piano con più canali"],
  },
  social: {
    label: "Gestione dei social media",
    hint: "Quali canali, per quale libro o attività, chi li segue oggi e quanto spesso vorresti pubblicare.",
    volume: ["Un canale", "Due o tre canali", "Più canali con un calendario editoriale"],
    limite: "Le campagne a pagamento hanno un budget separato dal nostro compenso; non garantiamo follower né vendite.",
  },
  "promozione-artistica": {
    label: "Promozione artistica, culturale e letteraria",
    hint: "L’autore, l’artista o il progetto da far conoscere, il pubblico, le date importanti e cosa è già stato fatto.",
    volume: ["Un evento o un’uscita", "Una stagione di attività", "Un progetto continuativo"],
    limite: "Prepariamo e seguiamo la promozione; non garantiamo inviti, recensioni o risultati di vendita.",
  },
  "comunicati-stampa": {
    label: "Comunicati stampa",
    hint: "La notizia da comunicare, la data, il pubblico e le testate a cui vorresti arrivare.",
    volume: ["Un comunicato", "Alcuni comunicati", "Comunicati per una campagna"],
    limite: "Scriviamo e inviamo i comunicati; la pubblicazione dipende dalle redazioni.",
  },
  "ufficio-stampa": {
    label: "Ufficio stampa",
    hint: "Il libro o l’attività da promuovere, la data d’uscita, il pubblico e cosa è già stato fatto.",
    volume: ["Un comunicato e un primo invio", "Una campagna di lancio", "Un’attività continuativa"],
    limite: "Contattiamo giornalisti e redazioni; non garantiamo uscite sui media.",
  },
  "pubblicazione-promozione": {
    label: "Pubblicazione e promozione editoriale",
    hint: "A che punto è il libro, dove vorresti pubblicarlo, la data che hai in mente e cosa ti aspetti dalla promozione.",
    volume: ["Pubblicazione con un lancio essenziale", "Pubblicazione e campagna di lancio", "Pubblicazione e promozione continuativa"],
    limite: "Le campagne pubblicitarie hanno un budget separato dal nostro compenso; non garantiamo vendite.",
  },
  studio: {
    label: "Proemios Studio per case editrici e agenzie (in arrivo)",
    hint: "Che organizzazione rappresenti, quanti titoli o progetti gestite all’anno e cosa vorreste dalla piattaforma.",
    volume: ["Pochi titoli all’anno", "Una collana o un catalogo", "Più marchi o una rete di collaboratori"],
    limite: "Proemios Studio non è ancora disponibile: raccogliamo l’interesse e ti scriviamo quando apre.",
  },
};

export const customProjectKind = (v?: string): CustomProjectKind | undefined =>
  (CUSTOM_PROJECT_KINDS as readonly string[]).includes(v ?? "") ? (v as CustomProjectKind) : undefined;
