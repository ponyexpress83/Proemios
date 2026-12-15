import { DEPOSIT_RATE, RUSH_SURCHARGE } from "@/config/pricing";

/** Domande frequenti della homepage: le stesse alimentano i dati strutturati FAQPage. */
export const HOME_FAQ: { q: string; a: string }[] = [
  { q: "Da cosa dipende il prezzo?", a: "Dalla lunghezza del testo, dalla profondità dell’intervento, dalla modalità di lavorazione, dai tempi e dai servizi che scegli. Il preventivatore calcola una stima su questi elementi; il preventivo personalizzato lo conferma il team dopo aver visto il progetto." },
  { q: "Cosa è incluso nel preventivo?", a: "Ogni proposta elenca le lavorazioni comprese e quelle escluse, voce per voce, prima della conferma. Un servizio singolo non aggiunge pacchetti o prestazioni non richieste." },
  { q: "Quante revisioni sono comprese?", a: "I giri di revisione sono indicati nella proposta. Ogni consegna passa dalla tua approvazione: la approvi o chiedi una revisione, e ogni nuova versione richiede una nuova decisione." },
  { q: "Quanto tempo ci vuole?", a: `Dipende da lunghezza e servizi. Con tempi prioritari il lavoro entra in corsia veloce con una maggiorazione del ${Math.round(RUSH_SURCHARGE * 100)}%. La data di consegna la conferma il team nel progetto: finché non è confermata, resta una stima.` },
  { q: "Come funzionano acconto e saldo?", a: `Alla conferma paghi un acconto del ${Math.round(DEPOSIT_RATE * 100)}% del totale; il saldo è dovuto alla consegna. Il totale con IVA lo vedi prima di confermare. I pagamenti passano dalla pagina sicura di Stripe e a ogni incasso ricevi la fattura.` },
  { q: "L’analisi gratuita legge il mio testo?", a: "Le statistiche gratuite si calcolano nel tuo browser: il testo non viene inviato e non viene salvato. Se chiedi il report via email, riceviamo solo i numeri. Non sono una valutazione editoriale né una verifica sull’uso di intelligenza artificiale." },
  { q: "Devo dare il consenso al marketing per avere una risposta?", a: "No. Per rispondere a una richiesta servono nome ed email. Le comunicazioni promozionali sono una scelta separata, facoltativa, che puoi cambiare quando vuoi dal link in ogni email." },
  { q: "La stima che vedo è già il prezzo?", a: "No. La stima è calcolata sui dati che inserisci. Diventa una proposta acquistabile dopo la verifica del team, oppure subito per i servizi singoli a prezzo fisso. Non si paga mai una stima." },
];
