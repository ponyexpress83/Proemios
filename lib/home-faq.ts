import { DEPOSIT_RATE, RUSH_SURCHARGE } from "@/config/pricing";
import { CHARS_PER_CARTELLA } from "@/lib/length";

/** Domande frequenti della homepage: le stesse alimentano i dati strutturati FAQPage. */
export const HOME_FAQ: { q: string; a: string }[] = [
  { q: "Da cosa dipende il prezzo?", a: "Dalla lunghezza del testo, dalla profondità dell’intervento, dalla modalità di lavorazione, dai tempi e dai servizi che scegli. Il preventivatore calcola una stima su questi elementi; il preventivo personalizzato lo conferma il team dopo aver visto il progetto." },
  { q: "Quanto costa l’editing?", a: "Dipende soprattutto dalla lunghezza del testo e dalla profondità dell’intervento. Non pubblichiamo un listino in questa pagina: il preventivatore calcola subito una stima sul tuo testo, che il team conferma dopo averlo visto." },
  { q: "Che differenza c’è tra editing e correzione bozze?", a: "La correzione bozze sistema gli errori oggettivi (refusi, accenti, grammatica, punteggiatura, uniformità tipografica) senza toccare lo stile. L’editing lavora anche su ritmo, chiarezza, struttura e coerenza, e può proporre di riscrivere un passaggio. In entrambi i casi la decisione finale è tua." },
  { q: "Come funziona il ghostwriting?", a: "Partiamo da idee, materiali e interviste. Concordiamo indice e un campione di voce, poi scriviamo per fasi che approvi una alla volta. Attribuzione, riservatezza e diritti d’utilizzo sono definiti per iscritto nel contratto." },
  { q: "Come si calcolano le cartelle editoriali?", a: `Una cartella editoriale è di ${CHARS_PER_CARTELLA.toLocaleString("it-IT", { useGrouping: "always" })} battute, spazi inclusi. Nel preventivatore puoi indicare la lunghezza in parole, battute, cartelle o pagine: il calcolo le converte nella stessa misura.` },
  { q: "Come si pubblica un libro?", a: "Dopo editing, impaginazione e copertina approvati prepariamo i file e i metadati per il canale scelto, per esempio Amazon KDP, e ti assistiamo con l’ISBN. Costi e condizioni delle piattaforme si verificano a parte; la pubblicazione non garantisce vendite." },
  { q: "Come usate l’intelligenza artificiale?", a: "Solo come supporto all’editor, che decide e verifica ogni intervento: gli strumenti propongono, una persona sceglie. Se preferisci, scegli «solo lavorazione umana» nel preventivo e nessuno strumento di AI generativa verrà usato sul tuo testo." },
  { q: "Come proteggete il mio manoscritto?", a: "Il testo resta tuo: caricarlo non trasferisce diritti. I file stanno in un archivio privato, li vede solo chi lavora al tuo progetto e non vengono mai inviati a strumenti pubblicitari. Le statistiche gratuite si calcolano nel tuo browser senza inviare il testo." },
  { q: "Cosa è incluso nel preventivo?", a: "Ogni proposta elenca le lavorazioni comprese e quelle escluse, voce per voce, prima della conferma. Un servizio singolo non aggiunge pacchetti o prestazioni non richieste." },
  { q: "Quante revisioni sono comprese?", a: "I giri di revisione sono indicati nella proposta. Ogni consegna passa dalla tua approvazione: la approvi o chiedi una revisione, e ogni nuova versione richiede una nuova decisione." },
  { q: "Quanto tempo ci vuole?", a: `Dipende da lunghezza e servizi. Con tempi prioritari il lavoro entra in corsia veloce con una maggiorazione del ${Math.round(RUSH_SURCHARGE * 100)}%. La data di consegna la conferma il team nel progetto: finché non è confermata, resta una stima.` },
  { q: "Come funzionano acconto e saldo?", a: `Alla conferma paghi un acconto del ${Math.round(DEPOSIT_RATE * 100)}% del totale; il saldo è dovuto alla consegna. Il totale con IVA lo vedi prima di confermare, e le modalità di pagamento sono indicate nella proposta. A ogni incasso ricevi la fattura.` },
  { q: "L’analisi gratuita legge il mio testo?", a: "Le statistiche gratuite si calcolano nel tuo browser: il testo non viene inviato e non viene salvato. Se chiedi il report via email, riceviamo solo i numeri. Non sono una valutazione editoriale né una verifica sull’uso di intelligenza artificiale." },
  { q: "Devo dare il consenso al marketing per avere una risposta?", a: "No. Per rispondere a una richiesta servono nome ed email. Le comunicazioni promozionali sono una scelta separata, facoltativa, che puoi cambiare quando vuoi dal link in ogni email." },
  { q: "La stima che vedo è già il prezzo?", a: "No. La stima è calcolata sui dati che inserisci. Diventa una proposta acquistabile dopo la verifica del team, oppure subito per i servizi singoli a prezzo fisso. Non si paga mai una stima." },
];

/** Domande del metodo più quelle che erano in homepage: stanno in /come-funziona, anche nel JSON-LD. */
export const METODO_FAQ: [string, string][] = [
  ["Quando inizia il lavoro?", "Dopo la definizione e l’accettazione della proposta, con i materiali e le condizioni concordate."],
  ["Quanto dura un progetto?", "Dipende da lunghezza, interventi richiesti e tempi di feedback. Il calendario viene condiviso nel piano di lavoro."],
  ["Posso cambiare il perimetro?", "Sì, valutiamo insieme l’effetto della modifica su tempi e costi prima di procedere."],
  ...HOME_FAQ.map(({ q, a }): [string, string] => [q, a]),
];
