# Report unico · 22 dicembre 2026

Ramo `claude/proemios-complete-v1-w78xtx`, PR 35 in bozza. Nessun merge verso rilascio o produzione, nessuna pubblicazione, nessuna scrittura su HubSpot, DNS, Stripe o database veri.

**Verdetto: NO-GO al lancio. GO sul codice per il lancio limitato «richieste e preventivi».**
I difetti del codice trovati dal collaudo del 21/12 sono corretti. Mancano le prove con i servizi veri e l'approvazione legale dell'informativa.

Etichette: **PASS locale** = provato qui, con servizi simulati · **PASS anteprima reale** = visto sull'anteprima Vercel · **PASS servizio reale** = provato con il fornitore vero · FAIL · BLOCCATO · NON ESEGUITO.

## 1. Integrazione dei lavori paralleli

| Fonte | Esito |
|---|---|
| `collaudo/esiti-2026-12-21` (Cowork) | integrato (`0b5fc2d`) |
| PR 36 `prelaunch/qa` | ripresi con commit separati: CSP, dati societari nel piè di pagina, immagini di condivisione, preferenze, report. Il contrasto dei documenti legali era già presente. **Non ripreso** il cambio a `/termini` (testo pubblicato: serve approvazione). La pulizia di quella PR toglieva tre import ancora usati dal preventivatore: ripristinati |

La PR 36 ora è superflua: la chiusura spetta al titolare.

## 2. Difetti del collaudo e correzioni

| Difetto del 21/12 | Ora |
|---|---|
| HubSpot: 40 proprietà contro le 10 del piano gratuito | **3** proprietà personalizzate; il resto in campi standard o in Proemios |
| Trattativa persa che resta aperta; riassegnazioni saltate | corretto. Trovata anche una seconda causa: la perdita registrata dalla scheda della richiesta non generava alcun evento |
| Doppioni a ogni ripresa | id permanenti, ricerca prima di creare, rilettura dopo ogni scrittura |
| Nuove richieste in «Appuntamento pianificato» | «Nuovi lead» (`6611107035`), id reali come predefiniti |
| Alberto senza utente HubSpot | lavora solo in Proemios; nessuna attività di produzione in HubSpot |
| Rimbalzi non registrati | webhook completo nel codice; resta il collegamento su Resend |
| Titolo dell'email e «Acconto da pagare ora» | «La stima per il tuo libro» con una sola proposta; «Acconto alla conferma» |

**Trovato in questo giro:** la cancellazione dei dati di una persona lasciava indirizzo e testo delle email già consegnate. Corretto, con test.

## 3. Verifiche

| Area | Etichetta | Dettaglio |
|---|---|---|
| Test automatici, tipi, lint, build | PASS locale | §6 |
| HubSpot, 12 scenari richiesti | PASS locale | simulatore, `tests/hubspot-sync.test.ts` |
| HubSpot: portale, fasi, utenti, nessuna automazione attiva | PASS servizio reale | lettura di Cowork, 21/12 |
| HubSpot: chiave, permessi, inventario e limite delle proprietà | BLOCCATO | serve la chiave nel modulo protetto |
| HubSpot: contatto e trattativa di prova | NON ESEGUITO | autorizzato; copione pronto (`tests/hubspot-collaudo.test.ts`) |
| `HUBSPOT_SYNC_PREVIEW=0` rispettata dal server | PASS locale | vuota o `0` = nessuna chiamata. Valore sul ramo verificato dal titolare; vale per le distribuzioni create dopo |
| Percorsi del sito F01–F36 | PASS locale | 34 PASS, 0 FAIL, 2 NON ESEGUITI (pagamento, HubSpot reale) |
| CTA, pagine, crediti, Studio, preventivo di riferimento | PASS anteprima reale | Cowork, commit `e429ff3`: da ripetere sul nuovo |
| 14 tipi di richiesta | PASS locale · NON ESEGUITO sull'anteprima | autorizzato; da qui l'anteprima protetta non è raggiungibile |
| Controllo visivo e Lighthouse | PASS locale (21/12) · NON ESEGUITO sull'anteprima | come sopra |
| Edgar da capo a fondo | PASS locale 19/19 · BLOCCATO sull'anteprima | servono la sua password e il suo codice |
| Email al cliente: consegna, Posta in arrivo, SPF, DKIM | PASS servizio reale | Cowork, 21/12 |
| Notifica nella casella di Edgar | NON ESEGUITO | la vede solo Edgar |
| Webhook Resend | PASS locale · BLOCCATO sul servizio reale | manca l'endpoint su Resend |
| DMARC | NON ESEGUITO | record pronto, in sola osservazione; prima la casella |
| Passaggio ad Alberto | PASS locale | fascicolo approvato, servizi, scadenze, materiali, modalità, messaggi del cliente; niente importi, clienti o trattative |
| Funzioni spente (pagamento, contratti, manoscritti, AI, Ernesto con AI, dettatura) | PASS locale | rifiuti del server con i flag di produzione |
| Ripristino Neon isolato | BLOCCATO | la chiave disponibile vede solo il progetto di produzione: non creo rami lì senza un sì |
| Informativa e avvisi dei moduli | BLOCCATO | bozza pronta, serve il legale |

Prezzi, IVA, acconti e saldi non sono cambiati.

## 4. Rischi residui

- HubSpot non dà garanzie contro due scritture nello stesso istante: tra rilettura e scrittura passano pochi decimi di secondo. Il controllo giornaliero segnala l'eventuale differenza.
- Il lavoro «frequente» non ha ancora un pianificatore: la sincronizzazione parte dopo ogni richiesta e ogni giorno. Dopo un'interruzione di HubSpot il recupero può arrivare il giorno dopo, o subito con «Riprova».
- In anteprima pagamento e manoscritti seguono le chiavi configurate, non l'interruttore di produzione.
- Le note scritte a mano in HubSpot non sono controllate dal codice.

## 5. Cosa serve dal titolare (elenco unico)

| # | Cosa | Perché | Come | Tempo |
|---|---|---|---|---|
| 1 | Chiave HubSpot | permessi, inventario e prova di scrittura già autorizzata | incollarla **solo** nel modulo protetto della sessione | 5 min |
| 2 | Legale | l'informativa non cita HubSpot: blocca l'apertura | inviare `docs/legale/FASCICOLO_REVISIONE_LEGALE.md` e `docs/legale/informativa-privacy-bozza.md` | 10 min più i tempi dello studio |
| 3 | Migrazione 0020 sul database dell'anteprima | crea la coda di HubSpot | Vercel → variabili Preview del ramo: `RUN_MIGRATIONS_ON_PREVIEW=1`, ridistribuire, poi toglierla | 5 min |
| 4 | Invito e messaggio a Edgar | collaudo reale | anteprima → Team → invito «Venditore»; testo in `docs/MESSAGGIO_EDGAR.md` | 5 min, Edgar 30 |
| 5 | Prove sull'anteprima con il proprio accesso | 14 moduli, controllo visivo, Lighthouse, diagnostica | Cowork con `docs/PROMPT_COWORK_COLLAUDO_FINALE.md`, parti B1 e B5 | 1 ora di Cowork |
| 6 | Webhook Resend sull'anteprima | rimbalzi | `docs/RESEND_PROEMIOS_IO.md` §4 | 10 min |
| 7 | Casella `dmarc@proemios.io`, poi record DMARC | protezione del dominio | `docs/RESEND_PROEMIOS_IO.md` §2 | 10 min |
| 8 | Ripristino Neon | prova del ritorno indietro | chiave del progetto di collaudo, oppure il sì a un ramo temporaneo nel progetto di produzione | 5 min |
| 9 | Variabili di produzione (solo prima della pubblicazione) | email e HubSpot | `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_SALES`, `EMAIL_OPERATIONS`, `RESEND_WEBHOOK_SECRET`, `HUBSPOT_ACCESS_TOKEN`, `HUBSPOT_PORTAL_ID`, `HUBSPOT_SALES_OWNER_EMAIL` | 15 min |

**Diventa GO** quando 1, 2, 4 e 5 sono chiusi senza difetti e il 9 è pronto. 3 serve prima di 4 e 5. 6, 7 e 8 si possono chiudere il giorno della pubblicazione, 8 prima della migrazione di produzione. Poi serve l'autorizzazione definitiva al merge.

## 6. Numeri

| Controllo | Esito |
|---|---|
| vitest, tre gruppi | 409 test superati su 409 (46 file) |
| di cui HubSpot | 23 sulla sincronizzazione, 5 sul copione del collaudo (simulatore) |
| typecheck · lint · build | 0 errori · 0 errori, 3 avvisi · riuscita |
| Collaudo del sito, build con i flag di produzione e database nuovo | 34 PASS · 0 FAIL · 2 NON ESEGUITI |
| Collaudo di Edgar, stesso ambiente, compreso il nuovo pannello HubSpot | 19 PASS |

Lighthouse, controllo visivo e axe non sono stati ripetuti: l'unica modifica visibile alle pagine pubbliche dopo le misure del 21/12 è nei testi e nel piè di pagina.
