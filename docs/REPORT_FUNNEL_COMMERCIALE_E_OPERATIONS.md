# Funnel commerciale e operations — 25 dicembre 2026

## Contesto e perimetro

Ramo di origine `codex/funnel-operativo-2026-12-23`, commit
`95d0feaf5ea7db84993010047b056c0bb3c54aaf`. Il lavoro è preparato su un ramo
derivato, senza modifica alla vetrina pubblica o alle PR concorrenti.
Nessuna chiamata a clienti reali, nessun accesso in scrittura a HubSpot,
nessun pagamento, nessuna migrazione del database né attivazione di campagne.

## Implementato

* Percorso commerciale deterministico sul totale **IVA inclusa**, in centesimi:
  fino a 1.000 € percorso autonomo se standard, oltre 1.000 € colloquio
  commerciale, oltre 3.000 € o progetto complesso valutazione strategica.
  Servizi senza prezzo definitivo richiedono un colloquio. La soglia storica
  del catalogo può soltanto rendere il percorso più prudente. L'offerta
  automatica resta subordinata alle regole di acquistabilità e alla
  fattibilità: non si abilita un servizio solo perché costa poco. Importi,
  IVA, quote di acconto e saldo non sono stati modificati.
* Percorso salvato nei dettagli della proposta, mostrato nello spazio team e
  nel risultato; priorità alta per progetti strategici, notifica commerciale
  e informazione nel campo HubSpot esistente (nessuna proprietà nuova).
* Notifiche venditore: rispetto delle preferenze già presenti nel CRM
  (in-app, email, entrambi o off). Default esistente: entrambi. La copia
  istituzionale al team resta distinta.
* Correzione del titolo email quando c'è un solo servizio; acconto indicato
  come "alla conferma", non "da pagare ora". Niente affermazione non
  verificabile che il cliente non abbia subito un addebito.
* Follow-up opt-in `QUOTE_FOLLOWUP_V2_ENABLED`: email di assistenza sulla
  richiesta aperta dopo due giorni equivalenti di orario lavorativo; compito
  umano dopo altri quattro. Giorni, orari e festività provengono dalle regole
  CRM. Il flag richiede una data ISO di partenza in produzione
  (`QUOTE_FOLLOWUP_V2_FROM`), evitando invii retroattivi. La nuova sequenza
  sostituisce i vecchi promemoria per preventivi non accettati soltanto
  quando è abilitata. Checkout, contratti, materiali e consegne conservano le
  sequenze precedenti. Stop a pratiche chiuse, in negoziazione, accettate,
  scadute, pause, contatto già gestito, nuova proposta, revoca o canale
  negato. Controllo ripetuto prima dell'invio dal provider. Le code e i
  compiti sono idempotenti. Nessun WhatsApp/SMS automatico. Il calendario
  festività deve essere configurato prima di attivare.
* Adapter PayPal Orders v2 **solo sandbox**, non collegato al checkout
  pubblico né al ledger: OAuth server-side, creazione ordine con importo in
  centesimi, riferimento e beneficiario, GET e capture con idempotenza,
  validazione URL approvazione, verifica firma webhook via API, controllo
  prova COMPLETED esatta (ordine, capture, valuta, importo e merchant).
  La produzione è sempre esclusa. Tutti i flag aggiunti sono disattivati
  nell'esempio di configurazione. Non ci sono nuove dipendenze.

## Già presenti nel ramo di origine, da non duplicare

Preventivatore, Kalamos locale (nessun invio del testo), stato e preferenze
di contatto, attribuzione, coda CRM, portale HubSpot autorizzato,
Ernesto interno con azioni da confermare e budget, accettazione versionata,
ledger Stripe, handoff di produzione e fatture in coda, notifiche
configurabili, flag indipendenti. La presenza del codice non equivale al
collaudo reale né all'attivazione.

## Verifiche ed esiti locali

* Installazione dipendenze lockfile riuscita; typecheck riuscito.
* Lint senza errori, quattro avvisi preesistenti (controllo iniziale).
* 34 test mirati verdi: preventivatore, interfaccia editoriale, soglie,
  PayPal con fetch simulato e calendario follow-up.
* 2 test di integrazione mirati verdi su PGlite: salvataggio e valorizzazione
  del preventivo, idempotenza del follow-up, pausa e compito manuale.
* Il primo giro completo rilevava 3 errori (timeout di un caso CRM e due
  aspettative precedenti sulla data/necessità di consulenza); i test
  mirati relativi al nuovo percorso passano dopo l'aggiornamento delle
  aspettative. Un secondo giro prima degli ultimi aggiornamenti mostrava
  un'ulteriore aspettativa storica sul riepilogo salvato, corretta e
  riprovata. Ultimo giro completo: **397 test su 397, 46 file su 46**, con timeout di 20 secondi per la suite locale. Build Next.js completata con exit code 0.
* Nessun test con conto PayPal reale o sandbox remota, Resend reale,
  HubSpot reale, Vercel o database di produzione. Non sono stati verificati
  gli account di Edgar e Alberto in questa sessione.

## GO / NO-GO

| Componente | Esito |
|---|---|
| Preventivatore, importi e instradamento | GO al collaudo di anteprima |
| Follow-up V2 | GO ai test isolati; NO-GO invii effettivi fino a registro consensi, prova outbox e collaudo preferenze |
| PayPal | NO-GO checkout: adapter sandbox predisposto, integrazione ledger e webhook persistente non completata |
| HubSpot | NO-GO sincronizzazione reale: verificare portale autorizzato e capacità proprietà/pipeline, owner Edgar, coda e retry |
| Ernesto AI, manoscritti, operations | NO-GO attivazione automatica; mantenere flag precedenti e revisione umana |
| Contratti e pagamento | NO-GO attivazione fino ad approvazione legale, riconciliazione e test end-to-end |
| Campagne | Nessuna attivazione; valutare solo landing/lead già collaudati |
| Sconto acquisto autonomo | Da approvare: proposta iniziale 5%, margine e non cumulabilità; non applicato |

## Sequenza residua, in ordine

1. Integrare PayPal sandbox con identità dell'ordine locale, scelta provider
   persistente e migrazione reversibile. Il ritorno PayPal non conferma
   l'incasso. Capture solo server-side dopo verifica della persona e delle
   condizioni; prova dal GET firmato/autenticato al provider, evento webhook
   verificato e idempotente. Webhook per pagato, pending/denied, rimborsi,
   contestazioni, errori e retry, con riconciliazione Finance e commissioni.
   Mai inventare identificativi Stripe.
2. Verificare che un solo incasso generi una sola riga ledger, un solo
   progetto, un solo handoff, una sola fattura e una sola notifica al ruolo
   operations. Verificare fatture/IVA e le condizioni di recesso con il legale.
   Pay Later: solo indicazione di disponibilità effettiva del provider,
   nessuna promessa di 3/6/12/24 rate o tasso garantiti.
3. Verificare portale HubSpot del progetto, permessi, piano e limiti effettivi,
   pipeline con fase Nuovi lead, mapping venditore, deduplicazione e scrittura
   sintetica autorizzata. Se la capacità schema non basta, riprogettare
   modalità compatta preservando idempotenza e consensi o approvare upgrade.
   WhatsApp Business: verificare piano, numero, permessi e consenso per
   canale; evitare doppio invio o automazioni concorrenti in HubSpot.
4. Collaudare dal browser preview con database di test separato e
   `HUBSPOT_SYNC_PREVIEW=0`; provare Edgar e Alberto con account di test,
   notifiche email e in app, consenso, upload privato, briefing, commenti,
   rimbalzo e passaggio operativo. Configurare il calendario delle chiusure.
5. Sconto non automatico finché non viene approvata una regola economica
   versionata, salvata con proposta, contratto, fattura e attribuzione.
   Nessun cambiamento alla provvigione del venditore.
6. Verificare il tracciamento di lead e acquisto (quest'ultimo solo dopo
   incasso verificato), banner/consenso, UTM privi di dati personali, mobile.
   Budget test Ads distinto dall'attivazione dei pagamenti.
7. Rilascio progressivo, backup e ripristino testato. Ogni feature con proprio
   interruttore e report; autorizzazione al rilascio dopo collaudo reale.

## Rollback

Nessuna migrazione o variazione infrastrutturale in questo intervento.
Per tornare allo stato precedente, non effettuare merge del ramo derivato
oppure revert del commit in un'eventuale integrazione futura. I nuovi flag
sono indipendenti e inizialmente disattivati; rimettere a 0 quello del
follow-up impedisce l'invio delle sue email già accodate. La sequenza legacy
rimane regolata dalle impostazioni preesistenti. Non accendere funzioni
critiche solo perché le chiavi dei servizi sono presenti.
