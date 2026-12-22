# Modello di incarico individuale, allegato specifiche e ordine di modifica — BOZZA

> Bozza `bozza-2026-12-v1`. Il contenuto della scheda è generato dai dati del preventivo approvato (`buildOrderSheet` in `lib/platform/contracts.ts`): qui si descrive cosa deve contenere, non un testo da compilare a mano.

## Scheda d'incarico (generata)
Riferimento e versione della proposta; venditore e cliente (persona o azienda, finalità dell'acquisto); servizio e categoria; unità di misura e quantità; righe di prezzo, imponibile, IVA, totale; acconto, saldo ed eventuali rate; tempi e condizioni di avvio; consegne e formati; revisioni incluse; esclusioni; **modalità di lavorazione** (con strumenti AI e revisione professionale, senza AI generativa, nessuna preferenza); versione delle condizioni generali e di quelle per categoria; testo sul recesso e sull'eventuale avvio anticipato.

## Allegato specifiche (facoltativo)
PDF caricato dal team prima dell'accettazione per incarichi complessi. Viene congelato con impronta SHA-256 e fa parte del contratto. Dopo l'accettazione non si sostituisce.

## Ordine di modifica
Si usa quando cambia l'oggetto del contratto: servizio, quantità, prezzo, tempi, modalità di lavorazione. Contiene il riferimento al contratto originario, cosa cambia, il nuovo importo, i nuovi tempi e la data. Diventa efficace solo con l'accettazione di entrambe le parti. Il briefing operativo non modifica mai il contratto.

## Contratto personalizzato (eccezione)
Solo quando il modello standard non basta, per esempio con clausole particolari o una firma esterna. Lo prepara l'amministratore partendo da un modello approvato, indica il motivo e lo fa approvare dal titolare. È versionato come gli altri documenti [DA COMPLETARE: procedura di firma, da decidere con il legale].
