# Acquisizione, recupero e lavoro di Edgar

> Stato: **scritto** · **verificato** in test · **non attivo** in produzione. Le sequenze automatiche partono solo dal lavoro giornaliero (`runJob`) e il pianificatore frequente non è ancora collegato.

## Punti di acquisizione

| Punto | Registrazione richiesta | Cosa si salva | Dove arriva |
|---|---|---|---|
| Preventivatore | no (stima prima dei dati) | richiesta, preventivo, scelte di contatto, budget e tempi facoltativi | Edgar (`EMAIL_SALES`), CRM, HubSpot |
| Contatti | no | richiesta, scelte | Edgar; «assistenza» ad Alberto (`EMAIL_OPERATIONS`) |
| Agenzie (B2B) | no | richiesta dell'agenzia | Edgar |
| Statistiche gratuite (Kalamos) | no | **nulla**: tutto nel browser | — |
| Analisi con AI e report | sì (account) | estratto, report | area autore |
| Lista d'attesa strumenti AI | no | email e piano | team |
| WhatsApp Business, landing, guide, download | **non presenti nel codice** | — | da progettare con gli stessi moduli e lo stesso registro |

Doppioni: un solo contatto CRM per email normalizzata (verificato in test 12); la cronologia delle richieste resta.

## Stati

Gli stati della pipeline sono derivati dai fatti (`lib/platform/pipeline.ts`): ricevuta · preventivo in preparazione · pronto · inviato · accettato · checkout avviato · pagamento fallito · vinta (solo da incasso verificato) · persa · non raggiungibile · in recupero · in trattativa. Lo **stato dei permessi** è separato e viene dal registro dei consensi: promozioni autorizzate · solo contatti sulla richiesta · consenso promozionale revocato · non contattare.

Fatti registrati e deduzioni restano distinti: un abbandono è un ordine di pagamento rimasto «pending» o fallito (fatto); «preventivo iniziato e non inviato» **non viene tracciato** (nessuna cattura dei campi non inviati, nessun fingerprinting, nessun collegamento tra dispositivi).

## Sequenze

Oggi nel codice (regola `recovery-rules`, versionata, configurabile da Marketing → bozza → attivazione):

| Quando | Canale | Scopo | Condizione |
|---|---|---|---|
| T+2h dall'abbandono | email | assistenza sulla pratica aperta | contatti sulla richiesta permessi |
| T+24h | email | assistenza | come sopra |
| T+60h | compito per il venditore | telefonata/WhatsApp manuale | solo sui canali ammessi dal registro |

Le altre tappe proposte nel brief (T+48/72h, T+5, T+10, T+30 giorni, riattivazione, newsletter) si aggiungono come passi della stessa regola con scopo `cart` o `marketing`: partono solo con consenso promozionale sul canale. Il preventivo non convertito (senza checkout) è coperto dai promemoria operativi (`lib/platform/reminders.ts`: 3 e 7 giorni, scadenza), che sono comunicazioni sulla richiesta.

Fermi: acquisto verificato, risposta della persona (un cambio di preferenze non conta come risposta), attività di un venditore, stato chiuso o in trattativa, recesso, revoca, opposizione, «non contattare», limite settimanale (`maxPerWeek`). I permessi si rileggono **subito prima di ogni invio** (test 7-8, 15-17). Niente «soft spam» per chi non ha comprato; niente su WhatsApp senza consenso.

## Motivo del mancato acquisto

Sotto il risultato del preventivo, chiuso per default: «Possiamo trovare una soluzione più adatta al tuo progetto?» con i motivi del brief. Si registra solo se la persona risponde, una volta per motivo; non cambia prezzo né fase, non genera sconti; arriva sul contatto come attività e su HubSpot (`proemios_motivo_mancato_acquisto`).

## Dashboard di Edgar (home del venditore)

Mostra per le sue trattative: gruppi (nuove, urgenti, oggi, in ritardo, senza prossima azione, proposte senza risposta, contratti da pagare, pagamenti abbandonati o falliti, da ricontattare, in scadenza), valore potenziale delle proposte aperte, giorni dall'ultima attività, **stato dei permessi** con badge (testo + colore) e canali utilizzabili per la richiesta e per le offerte, conteggi per stato dei permessi. Nella scheda contatto: storico delle scelte dal registro. Le azioni restano bloccate sul server se non autorizzate.

## Assistente commerciale

Esiste (`lib/platform/crm-seller.ts`): produce **solo bozze**, è spento finché le regole `ai-rules` approvate non lo abilitano, non propone sconti, rate, date o condizioni non presenti nei fatti, i testi delle note sono dati e non istruzioni, il venditore invia a mano e i blocchi sui consensi valgono anche dopo. Non riceve manoscritti.

## Sconti e alternative

Il prezzo viene solo dal motore (`lib/pricing.ts`); sconti solo entro `purchase-rule` (venditore 0%, massimo 20% con approvazione); nessuno sconto automatico a chi abbandona; nessun prezzo personalizzato da profilazione. Rate: una sola di default. Pagamenti a tappe e riduzione del perimetro: **non presenti**, da progettare con approvazione del titolare (prezzi e `DEPOSIT_RATE` non si toccano senza autorizzazione).

## Report per il titolare

`lib/platform/admin-dashboard.ts` e `lib/platform/marketing.ts` coprono richieste, preventivi, ordini, incassi, conversione, canali. **Mancano**: scontrino medio, tasso di recupero, motivi dichiarati aggregati, tempo medio di risposta di Edgar come indicatore dedicato, numero di contatti con promozioni autorizzate, revoche e opposizioni per periodo. Nessun dato dimostrativo nelle dashboard reali.
