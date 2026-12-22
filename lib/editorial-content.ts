export const services = [
  {
    slug: "correzione-bozze",
    title: "Correzione bozze",
    group: "Revisione",
    lead: "L’ultima cura, prima di andare in stampa.",
    description:
      "Refusi, punteggiatura e uniformità: una lettura attenta per consegnare un testo pulito, rispettando la tua voce.",
    includes: [
      "Correzione di refusi ed errori grammaticali",
      "Uniformità di punteggiatura e convenzioni editoriali",
      "Verifica finale delle correzioni concordate",
    ],
    needs: "Il testo completo in formato modificabile e, se disponibile, il foglio di stile.",
    result: "Una versione con modifiche tracciate e un testo pulito, nei formati concordati.",
    audience: "Per chi ha un testo già rivisto nella sostanza e vuole consegnarlo senza refusi: autori che pubblicano in proprio, professionisti, chi ha già fatto un editing.",
    problem: "Dopo molte riletture l’occhio dell’autore non vede più gli errori. Refusi, punteggiatura incoerente e grafie oscillanti tolgono credibilità anche a un buon libro.",
    excludes: ["Interventi su stile, ritmo o struttura (sono editing)", "Riscrittura di frasi o capitoli", "Verifica dei fatti e delle fonti"],
    process: [
      ["Lettura del campione", "Controlliamo stato del testo e convenzioni da seguire."],
      ["Foglio di stile", "Fissiamo grafie, maiuscole, numeri e punteggiatura."],
      ["Correzione tracciata", "Ogni modifica resta visibile e reversibile."],
      ["Verifica finale", "Rileggiamo le correzioni accettate prima della consegna."],
    ],
    outcome: "Un testo corretto e uniforme. Nessuna correzione garantisce l’assenza assoluta di errori: per questo è possibile una seconda correzione sul testo impaginato.",
    addons: ["Seconda correzione di bozze", "Impaginazione cartacea", "Conversione EPUB"],
    method: "Lavoriamo su un foglio di stile condiviso, così le scelte sono coerenti dall’inizio alla fine e tu sai sempre perché una parola è cambiata.",
    ai: "Puoi scegliere una lavorazione assistita dall’AI, sempre verificata da un correttore, oppure solo lavorazione umana. Nessuna modifica entra nel testo senza la decisione di una persona.",
    note: "La correzione bozze non interviene sulla struttura narrativa. Se il testo richiede un lavoro più profondo, lo valutiamo insieme.",
  },
  {
    slug: "editing",
    title: "Editing",
    group: "Revisione",
    lead: "La tua voce, nella sua forma migliore.",
    description:
      "Lavoriamo su ritmo, struttura e chiarezza. Ti aiutiamo a capire cosa funziona, dove il testo perde forza e come far emergere la storia che vuoi raccontare.",
    includes: [
      "Lettura e diagnosi editoriale del testo",
      "Interventi su stile, struttura e coerenza",
      "Confronto sulle revisioni con l’editor",
    ],
    needs: "Il manoscritto, una breve sinossi e una descrizione dei lettori a cui ti rivolgi.",
    result:
      "Un testo revisionato con commenti editoriali e indicazioni per le scelte ancora aperte.",
    audience: "Per chi ha un manoscritto completo e sente che qualcosa non funziona ancora: ritmo, chiarezza, struttura, voce dei personaggi o del saggio.",
    problem: "Un testo può essere corretto e restare debole: scene che si trascinano, passaggi oscuri, un tono che cambia senza volerlo. Da soli è difficile capire dove intervenire.",
    excludes: ["La correzione bozze finale (si aggiunge a parte)", "La scrittura di parti nuove al posto tuo", "Promesse su esiti editoriali o di vendita"],
    process: [
      ["Diagnosi", "Leggiamo il testo e ti diciamo cosa funziona e cosa no."],
      ["Piano d’intervento", "Concordiamo profondità, priorità e cicli di revisione."],
      ["Editing tracciato", "Modifiche e commenti a margine, mai riscritture silenziose."],
      ["Confronto e chiusura", "Discutiamo le scelte aperte e chiudiamo la versione."],
    ],
    outcome: "Un testo più chiaro e coerente, con la tua voce riconoscibile. Le decisioni finali restano tue: puoi accettare o rifiutare ogni intervento.",
    addons: ["Secondo editing", "Valutazione editoriale", "Scheda editoriale", "Correzione bozze"],
    method: "Due livelli, standard e approfondito, definiti nel preventivo. L’editor spiega ogni intervento importante, così impari anche cosa funziona nel tuo modo di scrivere.",
    ai: "Puoi chiedere solo lavorazione umana, senza AI generativa, oppure una lavorazione in cui l’AI propone e l’editor decide. Il testo cambia solo per scelta di una persona.",
    note: "Profondità dell’intervento e cicli di revisione vengono definiti nel preventivo, prima di iniziare.",
  },
  {
    slug: "ghostwriting",
    title: "Ghostwriting",
    group: "Scrittura",
    lead: "La tua storia merita di trovare le parole.",
    description:
      "Partiamo dalle tue idee, dai tuoi materiali e dalla tua voce. Un percorso di interviste, ricerca e scrittura per costruire un libro che ti rappresenti.",
    includes: [
      "Brief, interviste e raccolta dei materiali",
      "Proposta di indice e campione di voce",
      "Scrittura e revisioni per fasi concordate",
    ],
    needs:
      "L’idea del libro, l’obiettivo, i materiali disponibili e il tempo che puoi dedicare al confronto.",
    result: "Un manoscritto originale sviluppato insieme a te, secondo il perimetro concordato.",
    audience: "Per chi ha una storia, un’esperienza professionale o un progetto di libro ma non il tempo o il mestiere per scriverlo.",
    problem: "Idee, ricordi e competenze restano sparsi tra appunti, registrazioni e conversazioni. Trasformarli in un libro coerente richiede metodo, tempo e una voce costruita con cura.",
    excludes: ["Testi su argomenti o persone senza le necessarie autorizzazioni", "Contenuti diffamatori o che violano diritti di terzi", "La pubblicazione e la promozione (si aggiungono a parte)"],
    process: [
      ["Brief e interviste", "Raccogliamo obiettivi, materiali e ricordi."],
      ["Indice e campione di voce", "Approvi la struttura e il tono prima della stesura."],
      ["Stesura per fasi", "Capitoli consegnati a blocchi, con le tue revisioni."],
      ["Revisione d’insieme", "Uniformiamo il libro e chiudiamo il manoscritto."],
    ],
    outcome: "Un manoscritto originale che rappresenta te e i tuoi contenuti, entro il perimetro concordato. Tempi e cicli di revisione dipendono dai materiali e dalla tua disponibilità.",
    addons: ["Editing", "Correzione bozze", "Copertina", "Impaginazione cartacea"],
    method: "Prima della stesura approvi un campione di voce: è il riferimento per tutto il libro. Attribuzione, riservatezza e diritti sono scritti nel contratto.",
    ai: "Puoi chiedere che il libro sia scritto senza AI generativa. Se scegli la lavorazione assistita, gli strumenti servono a ordinare i materiali e il testo resta scritto e rivisto da una persona.",
    note: "Attribuzione, riservatezza e diritti d’utilizzo sono definiti per iscritto nel contratto.",
  },
  {
    slug: "impaginazione",
    title: "Impaginazione",
    group: "Design e produzione",
    lead: "Un libro bello anche da leggere.",
    description:
      "Trasformiamo il testo in pagine equilibrate, leggibili e coerenti con il progetto. Carta e digitale hanno esigenze diverse: le affrontiamo con cura.",
    includes: [
      "Progetto tipografico e gabbia di pagina",
      "Impaginazione per il formato scelto",
      "Preparazione PDF ed eventuale EPUB",
    ],
    needs: "Il testo definitivo, il formato desiderato e tutte le immagini con i relativi diritti.",
    result:
      "File pronti per la destinazione concordata, con una bozza da approvare prima della consegna.",
    audience: "Per chi ha un testo definitivo e vuole un libro curato da leggere, su carta o in digitale, senza improvvisarsi grafico.",
    problem: "Margini sbagliati, righe vedove, capitoli che partono a caso e un ebook che si rompe sul lettore: sono errori che il lettore nota subito, anche senza saperli nominare.",
    excludes: ["Correzioni del testo (bozze o editing)", "La copertina (si aggiunge a parte)", "Modifiche sostanziali al testo dopo l’impaginazione"],
    process: [
      ["Formato e progetto", "Scegliamo formato, caratteri e gabbia di pagina."],
      ["Prima impaginazione", "Ricevi una bozza completa da sfogliare."],
      ["Correzioni concordate", "Interveniamo sulle tue segnalazioni."],
      ["File finali", "PDF per la stampa ed EPUB validato, se previsto."],
    ],
    outcome: "File conformi alle specifiche della destinazione scelta. Il risultato di stampa dipende anche dalla tipografia o dalla piattaforma.",
    addons: ["Conversione EPUB", "Seconda correzione di bozze", "Copertina per la stampa"],
    method: "Ogni scelta tipografica segue il genere e il lettore: un saggio e un romanzo non si impaginano allo stesso modo.",
    ai: "L’impaginazione è un lavoro tipografico. Se scegli solo lavorazione umana, nessuno strumento di AI generativa viene usato nel progetto.",
    note: "Il testo deve essere stabilizzato: le modifiche sostanziali successive possono richiedere un nuovo intervento.",
  },
  {
    slug: "copertina",
    title: "Copertina",
    group: "Design e produzione",
    lead: "Il primo incontro con la tua storia.",
    description:
      "Una copertina deve esprimere il libro e parlare ai suoi lettori. Costruiamo una direzione visiva coerente con genere, tono e destinazione.",
    includes: [
      "Brief visivo e direzione creativa",
      "Proposta grafica e revisioni concordate",
      "Esecutivi per stampa e formato digitale",
    ],
    needs: "Sinossi, genere, pubblico, formato e specifiche di stampa, se già disponibili.",
    result:
      "Copertina, dorso e quarta secondo le specifiche concordate, più il file per l’ebook se previsto.",
    audience: "Per chi pubblica in proprio o con un piccolo editore e vuole una copertina all’altezza del genere e del pubblico.",
    problem: "La copertina è la prima cosa che il lettore vede, spesso in miniatura. Una copertina generica o fuori genere fa scorrere oltre anche chi cercava proprio quel libro.",
    excludes: ["Immagini senza licenza d’uso verificata", "Un numero illimitato di proposte", "Impaginazione degli interni (si aggiunge a parte)"],
    process: [
      ["Brief visivo", "Genere, tono, riferimenti e pubblico."],
      ["Proposta", "Una direzione grafica con titolo e immagini."],
      ["Revisioni concordate", "Affiniamo secondo il numero di giri previsto."],
      ["Esecutivi", "File per ebook e, se prevista, stampa con dorso e quarta."],
    ],
    outcome: "Una copertina coerente con il genere e leggibile anche in piccolo. Nessuna copertina garantisce vendite: aiuta il libro a farsi notare dal lettore giusto.",
    addons: ["Copertina per la stampa", "Logo o stemma", "Impaginazione cartacea"],
    method: "Partiamo dai libri con cui il tuo dovrà stare sullo scaffale e cerchiamo il modo di distinguerlo senza tradire il genere.",
    ai: "Immagini generate con AI si usano solo se lo concordi e se i diritti d’uso sono chiari. Con «solo lavorazione umana» il progetto esclude l’AI generativa.",
    note: "Immagini, licenze e numero di proposte sono esplicitati nel preventivo.",
  },
  {
    slug: "pubblicazione",
    title: "Pubblicazione",
    group: "Pubblicazione",
    lead: "Dal file pronto al libro disponibile.",
    description:
      "Ti accompagniamo nei passaggi pratici della pubblicazione: formati, metadati, piattaforme e controlli prima dell’uscita.",
    includes: [
      "Preparazione dei materiali per Amazon KDP",
      "Supporto per ISBN e metadati",
      "Verifica delle specifiche e della scheda libro",
    ],
    needs:
      "File editoriali approvati, dati dell’autore e indicazioni sulla modalità di pubblicazione.",
    result:
      "Materiali e impostazioni pronti per il canale scelto, con il tuo controllo sulle decisioni.",
    audience: "Per chi ha file pronti e vuole pubblicare su Amazon KDP o altri canali senza perdersi tra impostazioni, metadati e specifiche.",
    problem: "Categorie sbagliate, metadati incompleti, file rifiutati o un ISBN gestito male possono rallentare l’uscita o rendere il libro difficile da trovare.",
    excludes: ["Costi delle piattaforme o della stampa", "Campagne pubblicitarie (sono promozione)", "Garanzie di vendita o di posizionamento"],
    process: [
      ["Verifica dei file", "Controlliamo interni e copertina rispetto alle specifiche."],
      ["Metadati e scheda", "Titolo, descrizione, categorie e parole chiave."],
      ["ISBN e diritti", "Ti aiutiamo a scegliere e gestire l’ISBN."],
      ["Caricamento e controllo", "Prepariamo la pubblicazione: l’ultima conferma è tua."],
    ],
    outcome: "Un libro pubblicato correttamente sul canale scelto, con un account che resta tuo. Vendite e visibilità dipendono da molti fattori esterni.",
    addons: ["Pubblicazione KDP", "ISBN esterno", "Scheda Amazon", "Servizi promozionali"],
    method: "Lavoriamo sul tuo account, con te: decidi prezzo e diritti, noi ti spieghiamo conseguenze e alternative di ogni scelta.",
    ai: "Alcune piattaforme chiedono di dichiarare l’uso di AI nei contenuti. Ti aiutiamo a capire cosa dichiarare: la decisione e la dichiarazione restano tue.",
    note: "Costi esterni e condizioni delle piattaforme vengono verificati separatamente. La pubblicazione non garantisce vendite.",
  },
  {
    slug: "promozione",
    title: "Promozione",
    group: "Promozione",
    lead: "Trova i lettori a cui parlare.",
    description:
      "Definiamo un posizionamento e un piano di lancio realistico. Mettiamo in ordine messaggi, canali e materiali per presentare il libro con coerenza.",
    includes: [
      "Posizionamento e pubblico di riferimento",
      "Strategia di lancio e calendario dei contenuti",
      "Materiali di presentazione del libro",
    ],
    needs: "Il libro o la sinossi, gli obiettivi e una panoramica dei canali già attivi.",
    result: "Un piano operativo con priorità, materiali e attività concordate.",
    audience: "Per chi ha un libro pubblicato, o in uscita, e vuole farlo conoscere ai lettori giusti con un piano realistico.",
    problem: "Un libro senza un piano di lancio resta invisibile. Spesso si spende in pubblicità prima di avere chiari pubblico, messaggio e materiali.",
    excludes: ["Il budget pubblicitario (Amazon Ads, social), separato dal compenso di gestione", "Recensioni acquistate o scambiate", "Risultati di vendita garantiti"],
    process: [
      ["Analisi", "Libro, pubblico, concorrenti e canali già attivi."],
      ["Piano di lancio", "Priorità, calendario e budget distinti dalla gestione."],
      ["Materiali", "Testi, immagini e schede per i canali scelti."],
      ["Attività e verifica", "Seguiamo le attività concordate e misuriamo i risultati."],
    ],
    outcome: "Un piano chiaro e materiali coerenti. Ads e social possono aumentare la visibilità, ma nessuno può garantire vendite: misuriamo e correggiamo insieme.",
    addons: ["Servizi promozionali", "Sito dell'autore", "Scheda Amazon"],
    method: "Prima i fondamentali (scheda, copertina, messaggio), poi la pubblicità. Il budget per le inserzioni lo decidi tu e resta separato dal nostro compenso.",
    ai: "Possiamo usare strumenti di AI per proporre varianti di testi promozionali, sempre rivisti da una persona. Puoi chiedere che non vengano usati.",
    note: "Budget pubblicitari, acquisto di spazi e servizi esterni non sono inclusi automaticamente.",
  },
];
export const paths = [
  {
    slug: "libro-gia-scritto",
    title: "Ho già scritto il libro",
    short: "Hai un manoscritto: lavoriamo su revisione, copertina e pubblicazione.",
    description:
      "Una prima lettura ci aiuta a capire se serve editing, correzione bozze o un lavoro sulla struttura. Poi prepariamo il testo, il progetto grafico e i file per la pubblicazione.",
    steps: [
      "Valutazione del manoscritto",
      "Editing o correzione, secondo necessità",
      "Copertina e impaginazione",
      "Preparazione alla pubblicazione",
    ],
    color: "peach",
    icon: "book",
  },
  {
    slug: "idea-da-sviluppare",
    title: "Ho un’idea da sviluppare",
    short: "Mettiamo a fuoco l’idea e la trasformiamo in un progetto di libro.",
    description:
      "Mettiamo a fuoco l’idea, i lettori e la forma del libro. Costruiamo un indice e un campione di scrittura, poi scegliamo come lavorare insieme: affiancamento o ghostwriting.",
    steps: [
      "Brief e direzione del progetto",
      "Indice e campione di voce",
      "Scrittura per capitoli",
      "Editing e produzione",
    ],
    color: "lavender",
    icon: "pages",
  },
  {
    slug: "memoir",
    title: "Voglio scrivere la mia autobiografia",
    short: "La tua vita, o quella di una persona cara, raccontata con la sua voce.",
    description:
      "Ricordi, documenti e interviste diventano il materiale di un racconto. Ti aiutiamo a trovare un filo, conservando il tuo punto di vista e concordando come trattare persone e vicende reali.",
    steps: [
      "Raccolta dei ricordi e dei materiali",
      "Interviste e struttura narrativa",
      "Scrittura e confronto",
      "Revisione e realizzazione del libro",
    ],
    color: "sage",
    icon: "bookmark",
  },
  {
    slug: "libro-professionale",
    title: "Sono un professionista o un formatore",
    short:
      "Trasformiamo il tuo metodo, le tue competenze e i materiali dei tuoi corsi in un libro.",
    description:
      "Se sei un professionista, un consulente o un formatore, partiamo dai tuoi corsi, appunti e materiali didattici per costruire un libro. Organizziamo il tuo metodo in capitoli, esempi ed esercizi: un manuale che trasmette le tue competenze e sostiene il tuo lavoro.",
    steps: [
      "Obiettivo e pubblico",
      "Architettura dei contenuti",
      "Scrittura e revisione specialistica",
      "Design e preparazione al lancio",
    ],
    color: "coral-soft",
    icon: "document",
  },
  {
    slug: "storia-impresa",
    title: "Voglio raccontare la mia impresa",
    short: "La storia della tua azienda o del tuo percorso di lavoro, raccontata con cura.",
    description:
      "Un’attività nata da un’intuizione, un percorso imprenditoriale o una storia aziendale da tramandare. Partiamo da interviste, documenti e ricordi per raccontare le decisioni, le persone e le svolte che hanno costruito la tua impresa, con una voce autentica.",
    steps: [
      "Obiettivo, lettori e storia da raccontare",
      "Interviste e raccolta dei materiali",
      "Struttura e scrittura condivisa",
      "Revisione, design e pubblicazione",
    ],
    materials: [
      "Interviste a fondatore e persone chiave",
      "Documenti, fotografie e cronologia dell’impresa",
      "Appunti, episodi e testimonianze del tuo lavoro",
    ],
    color: "sky",
    icon: "business",
  },
  {
    slug: "scritto-con-ai",
    title: "Ho scritto con il supporto dell’AI",
    short: "Un lavoro editoriale vero su un testo nato anche con strumenti di intelligenza artificiale.",
    description:
      "Molti autori usano strumenti di intelligenza artificiale per scrivere, riordinare o tradurre. Leggiamo il testo come un editor: ripetizioni, passaggi generici, voce non uniforme, coerenza di fatti, nomi e personaggi. Interveniamo perché il libro suoni come te. Non promettiamo risultati sui rilevatori automatici e non offriamo «umanizzazioni» per aggirare controlli: offriamo editing.",
    steps: [
      "Lettura e valutazione del testo",
      "Editing di voce, ritmo e coerenza",
      "Verifica di fatti, nomi e citazioni",
      "Correzione di bozze e preparazione alla pubblicazione",
    ],
    materials: [
      "Il testo nella versione più recente",
      "Cosa hai scritto tu e cosa è nato con l’AI, se lo sai",
      "Le regole della piattaforma o dell’editore a cui pensi (per esempio Amazon KDP chiede di dichiarare i contenuti generati con l’AI)",
    ],
    color: "lavender",
    icon: "pages",
  },
  {
    slug: "libro-pubblicato",
    title: "Ho pubblicato, ma il libro non vende",
    short: "Rivediamo come si presenta il libro e prepariamo una promozione misurabile.",
    description:
      "Copertina, titolo, descrizione, categorie e prezzo decidono se un lettore si ferma sul tuo libro. Partiamo da come si presenta oggi, poi valutiamo materiali promozionali, social e, se le concordiamo, campagne pubblicitarie come Amazon Ads. Il budget pubblicitario è separato dal nostro compenso e nessuno può garantire le vendite: ti diciamo cosa misurare e come.",
    steps: [
      "Analisi della scheda del libro e della copertina",
      "Interventi su descrizione, categorie e parole chiave",
      "Materiali promozionali e social",
      "Campagne con budget concordato e report sui risultati",
    ],
    ctaHref: "/contatti?motivo=promozione",
    color: "peach",
    icon: "bookmark",
  },
  {
    slug: "archivio-di-famiglia",
    title: "Ho documenti, foto e lettere di famiglia",
    short: "Dalla scatola dei ricordi a un libro di famiglia, ordinato e documentato.",
    description:
      "Lettere, diari, fotografie, documenti e testimonianze sono spesso dispersi o difficili da leggere. Li inventariamo, li trascriviamo e li ordiniamo in una cronologia; dove serve facciamo ricerca storica e genealogica sulle fonti disponibili. Poi trasformiamo il materiale in un progetto editoriale: una storia di famiglia, una biografia o un romanzo ispirato a fatti reali.",
    steps: [
      "Colloquio e inventario dei materiali",
      "Digitalizzazione e trascrizione concordate",
      "Ricostruzione cronologica, ricerca storica e genealogica",
      "Interviste e testimonianze",
      "Progetto del libro, scrittura e revisione",
    ],
    materials: [
      "Lettere, diari, fotografie e documenti, anche in copia",
      "Nomi, luoghi e date che conosci già",
      "Persone che possono raccontare",
    ],
    note: "La ricerca genealogica e storica dipende dalle fonti esistenti e dall’accesso agli archivi: ti diciamo cosa è possibile verificare e cosa no, senza garantire risultati né certificazioni. Il modo di consegnare e restituire i materiali originali si concorda prima di iniziare.",
    ctaHref: "/contatti?motivo=progetto&tipo=archivio",
    color: "sage",
    icon: "bookmark",
  },
  {
    slug: "comunicazione-professionale",
    title: "Voglio valorizzare la mia attività",
    short: "Contenuti scritti con cura per professionisti, artisti e aziende.",
    description:
      "Articoli, profilo e post su LinkedIn, comunicati stampa e materiali che raccontano il tuo lavoro con la qualità di un testo editoriale. Partiamo da cosa fai e da chi vuoi raggiungere, costruiamo un piano di contenuti e lo scriviamo con te. Può diventare anche un libro professionale o una storia d’impresa.",
    steps: [
      "Obiettivi, pubblico e posizionamento",
      "Piano editoriale dei contenuti",
      "Scrittura e revisione, con la tua approvazione",
      "Pubblicazione e misura dei risultati concordati",
    ],
    note: "Proemios scrive e coordina i contenuti; eventuali costi pubblicitari o di servizi di terzi sono separati e concordati prima. Nessuno può garantire uscite sui media, visibilità o risultati commerciali.",
    ctaHref: "/contatti?motivo=progetto&tipo=comunicazione",
    color: "sky",
    icon: "business",
  },
];
export const workflow = [
  ["Raccontaci il progetto", "Partiamo dal testo, dall’idea e dalle tue aspettative."],
  ["Costruiamo il percorso", "Definiamo attività, consegne e preventivo."],
  ["Lavoriamo insieme", "Il team sviluppa il progetto, una fase alla volta."],
  ["Approvi ogni fase", "Leggi, commenti e confermi le scelte editoriali."],
  ["Ricevi il tuo libro pronto", "Trovi tutti i file finali, nei formati concordati."],
];
/** Title per i motori di ricerca delle pagine servizio: cosa offre la pagina, in chiaro. */
export const serviceSeoTitles: Record<string, string> = {
  editing: "Editing professionale del manoscritto: romanzi e saggi",
  ghostwriting: "Ghostwriting: scriviamo il tuo libro con la tua voce",
  "correzione-bozze": "Correzione bozze: refusi, grammatica e punteggiatura",
  impaginazione: "Impaginazione di libri per stampa ed ebook",
  copertina: "Copertina del libro: progetto grafico per stampa e ebook",
  pubblicazione: "Pubblicare un libro su Amazon KDP: ISBN e metadati",
  promozione: "Promozione del libro: materiali e strategia di lancio",
};

/** Domande specifiche del servizio: compaiono in pagina e nei dati strutturati FAQPage. */
export const serviceFaq: Record<string, [string, string][]> = {
  editing: [
    ["Che differenza c’è tra editing e correzione bozze?", "La correzione bozze sistema gli errori oggettivi senza toccare lo stile. L’editing lavora anche su ritmo, chiarezza, struttura e coerenza, con proposte che puoi accettare o rifiutare una per una."],
    ["L’editing cambia la mia voce?", "No. Ogni intervento è una proposta motivata: la decisione resta tua, e lo scopo è rendere più chiaro quello che vuoi dire, non sostituirlo."],
  ],
  "correzione-bozze": [
    ["Cosa corregge la correzione bozze?", "Refusi, accenti, errori grammaticali, punteggiatura sbagliata e uniformità tipografica (virgolette, trattini, maiuscole). Non interviene sullo stile né sulla struttura."],
    ["Quando conviene la correzione bozze invece dell’editing?", "Quando il testo è già stato rivisto e serve un’ultima lettura prima della stampa. Se ci sono problemi di ritmo o struttura, ti suggeriamo l’editing prima di iniziare."],
  ],
  ghostwriting: [
    ["Come funziona il ghostwriting?", "Partiamo da idee, materiali e interviste. Concordiamo indice e un campione di voce, poi scriviamo per fasi che approvi una alla volta."],
    ["Chi firma il libro?", "Attribuzione, riservatezza e diritti d’utilizzo sono definiti per iscritto nel contratto prima di iniziare."],
  ],
};

/** Domande comuni a tutte le pagine servizio (in pagina e in FAQPage). */
export const sharedFAQ: [string, string][] = [
  [
    "Quanto costa il servizio?",
    "Il preventivo dipende da lunghezza, stato del testo, tipo di intervento e consegne. Il configuratore usa i nostri listini reali e propone percorsi secondo i servizi selezionati. Possiamo verificarli insieme.",
  ],
  [
    "Posso richiedere solo una fase?",
    "Sì. Il percorso può iniziare da un singolo intervento, come editing o copertina. Valutiamo insieme le dipendenze tra le fasi per evitare di rifare il lavoro.",
  ],
  [
    "Come vengono gestite le revisioni?",
    "Il numero di passaggi, le modalità di feedback e le approvazioni vengono stabiliti nel preventivo. Ogni fase ha una consegna riconoscibile.",
  ],
];

/**
 * Le aree di lavoro dello studio, dalla raccolta dei materiali alla promozione.
 * «listino» = c'è un servizio con prezzo nel preventivatore; «su misura» = briefing e
 * preventivo preparato dal commerciale, nessun prezzo automatico.
 */
export const serviceAreas = [
  {
    title: "Scrittura e progettazione editoriale",
    text: "Per chi ha una storia o una competenza da trasformare in libro.",
    voci: ["Ghostwriting", "Romanzi e sviluppo della trama", "Autobiografie, biografie e memorie", "Storie di famiglia e romanzi da fatti reali", "Saggi e libri professionali", "Libri aziendali e storie d’impresa"],
    links: [["Scrittura e ghostwriting", "/servizi/ghostwriting"], ["Dall’idea al libro", "/percorsi/idea-da-sviluppare"]],
    modo: "listino",
  },
  {
    title: "Ricerca e raccolta documentale",
    text: "Per i progetti che partono da materiali non ancora ordinati.",
    voci: ["Inventario e organizzazione di documenti", "Digitalizzazione e trascrizione", "Lettere, diari e fotografie", "Ricostruzione cronologica", "Ricerca bibliografica e storica", "Ricerca genealogica, secondo le fonti disponibili", "Interviste e testimonianze", "Archivi personali e aziendali"],
    links: [["Dall’archivio di famiglia al libro", "/percorsi/archivio-di-famiglia"], ["Chiedi un preventivo su misura", "/contatti?motivo=progetto&tipo=ricerca-documentale"]],
    modo: "su misura",
  },
  {
    title: "Revisione e miglioramento dei testi",
    text: "Per chi ha un testo e vuole che sia all’altezza della storia.",
    voci: ["Valutazione del manoscritto e scheda editoriale", "Editing leggero, approfondito e strutturale", "Revisione stilistica", "Correzione bozze", "Revisione di testi scritti con il supporto dell’AI"],
    links: [["Editing", "/servizi/editing"], ["Correzione bozze", "/servizi/correzione-bozze"]],
    modo: "listino",
  },
  {
    title: "Produzione e pubblicazione",
    text: "Per arrivare al libro finito, stampato e in digitale.",
    voci: ["Copertine e progetto grafico", "Impaginazione per la stampa", "Ebook (EPUB)", "Assistenza alla pubblicazione su Amazon KDP", "Scheda del libro e metadati", "Materiali grafici promozionali"],
    links: [["Impaginazione", "/servizi/impaginazione"], ["Copertina", "/servizi/copertina"], ["Pubblicazione", "/servizi/pubblicazione"]],
    modo: "listino",
  },
  {
    title: "Promozione editoriale, artistica e culturale",
    text: "Per far conoscere un libro, un autore o un progetto culturale.",
    voci: ["Strategia di lancio", "Rilancio di libri già pubblicati", "Comunicati e ufficio stampa", "Promozione di autori e artisti", "Social e contenuti promozionali", "Amazon Ads e campagne, con budget separato"],
    links: [["Promozione", "/servizi/promozione"], ["Ufficio stampa su misura", "/contatti?motivo=progetto&tipo=ufficio-stampa"]],
    modo: "su misura",
  },
  {
    title: "Professionisti e aziende",
    text: "Per chi usa la scrittura per far crescere il proprio lavoro.",
    voci: ["LinkedIn e personal branding", "Articoli e approfondimenti", "Storytelling aziendale", "Libri celebrativi e progetti corporate", "Comunicazione culturale"],
    links: [["Valorizza la tua attività", "/percorsi/comunicazione-professionale"], ["Libro d’impresa", "/percorsi/storia-impresa"], ["LinkedIn su misura", "/contatti?motivo=progetto&tipo=linkedin"]],
    modo: "su misura",
  },
  {
    title: "Case editrici e agenzie",
    text: "Servizi editoriali per chi pubblica, e una piattaforma in arrivo.",
    voci: ["Editing, correzione e impaginazione per conto terzi", "Proemios Studio, la piattaforma di lavoro editoriale: in arrivo"],
    links: [["Per case editrici e agenzie", "/per-agenzie"]],
    modo: "su misura",
  },
] as const;
