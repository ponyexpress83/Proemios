# Ernesto, l'assistente commerciale di Proemios

Data: 21/12/2026. Ernesto è l'evoluzione dell'assistente commerciale già presente, non un agente esterno: niente secondo CRM, niente secondo calcolatore, nessuna piattaforma terza oltre al modello Anthropic per la parte AI.

## Architettura

| Livello | Cosa fa | Dove |
|---|---|---|
| Regole (senza AI) | Segnali della trattativa con motivo e suggerimento: impegno scaduto, nessuna prossima azione, proposta ferma, in scadenza, cliente che chiede di risentirsi più avanti, budget sotto la proposta, stima da verificare, prezzo di listino, acquisto autonomo, attribuzione incerta, consenso revocato. Panoramica di oggi ordinata per priorità | `lib/platform/ernesto/insight.ts` |
| Azioni da confermare | Nota, prossima azione, preventivo dal calcolatore ufficiale, invio del link alla proposta, richiesta di eccezione a Valerio. Token monouso (hash in tabella, 10 minuti, legato a persona e dati), rifiutato se la trattativa è cambiata dopo la proposta. L'esecuzione passa dagli stessi handler e permessi del lavoro manuale | `lib/platform/ernesto/actions.ts`, tabella `ernesto_actions` |
| AI con strumenti | Ciclo lato server (massimo 6 turni): strumenti di sola lettura e strumenti che **propongono** azioni. Nessun invio; bozze con i canali ammessi dal consenso e avvisi su sconti, percentuali, omaggi, tempi garantiti. Costi in `ai_usage` come `sales_assistant` | `lib/platform/ernesto/agent.ts`, `callToolTurn` in `lib/platform/ai-client.ts` |
| Interfaccia | Pannello sulla trattativa (Analizza, Prepara messaggio, Programma follow-up, Chiedi approvazione, Chiedi a Ernesto, Da confermare) e «da guardare oggi» nella home del venditore | `components/platform/seller-views.tsx` |
| API | `/api/platform/crm/ernesto/status`, `today`, `deals/:id`, `deals/:id/propose`, `actions/:id`, `chat` | `lib/platform/crm-router.ts` |

Strumenti del modello: `list_my_open_deals`, `get_deal_context`, `get_approved_catalog`, `check_pricing_requirements`, `compute_quote`, `propose_quote`, `propose_quote_send`, `propose_next_action`, `propose_note`, `request_manager_approval`, `draft_client_message`, `get_my_commission_summary`. `confirm_crm_update` non è uno strumento del modello: la conferma esiste solo nell'interfaccia.

## Regole che il codice fa rispettare

- Il venditore resta responsabile della trattativa; Valerio decide le eccezioni (approvazione `exception`, nessuna auto-approvazione).
- Prezzi solo da `computeQuote`; il catalogo dei servizi aggiuntivi mostra importi solo se approvato, altrimenti «su preventivo».
- Nessun invio da Ernesto: WhatsApp solo come testo da copiare; la risposta porta sempre `sent: false`.
- Ogni strumento legge con i permessi del venditore (`dealAccess`): la trattativa di un altro venditore torna come errore, non come dato. La domanda su una trattativa altrui viene rifiutata prima di chiamare il modello.
- Al modello arrivano nome di battesimo, fasi, importi di listino e testi delle attività; mai email, telefono, manoscritti, file, pagamenti.
- Il testo di note e messaggi dei clienti è trattato come dato (regola 7 del prompt di sistema); la difesa vera è che il modello non può eseguire nulla senza la conferma della persona.
- Separazione dal motore editoriale: `ERNESTO_ENABLED` e `salesMonthlyCapUsd` per Ernesto; `EDITORIAL_AI_ENABLED` e `monthlyCapUsd` per le lavorazioni. La spesa di uno non consuma il tetto dell'altro.
- Nessuna modifica a provvigioni o accordi: Ernesto mostra il riepilogo del registro e segnala l'attribuzione (`seller_originated`, `assisted`, `self_service`, `uncertain`).

## Accendere la parte AI (amministratore)

1. Impostazioni CRM → AI: regole con `salesAssistant: true` e un tetto mensile, approvate con nuova versione. Pilota proposto: `salesMonthlyCapEur: 50` (tetto complessivo), `salesUserMonthlyCapEur: 50` (tetto per persona, da abbassare quando i venditori sono più di uno), `usdPerEur: 1` (tasso prudente: i costi in `ai_usage` sono in dollari e con 1:1 il tetto in dollari resta sotto i 50 € reali). Se c'è anche `salesMonthlyCapUsd` vale il più basso. Il consumo del mese (complessivo e della persona) è in `GET /api/platform/crm/ernesto/status` → `budget` e nella cabina di regia; al tetto Ernesto si ferma prima della chiamata successiva, anche a metà conversazione.
2. Su Vercel: `ANTHROPIC_API_KEY` (già usata dal motore editoriale, se presente) ed `ERNESTO_ENABLED=1`.
3. Senza questi tre passaggi Ernesto funziona lo stesso per analisi, follow-up e richieste di approvazione.

Spegnere: togliere `ERNESTO_ENABLED`. Il pannello resta, i pulsanti AI si disattivano con il motivo.

## Account di Edgar e collegamento a HubSpot (amministratore)

1. Team → Aggiungi una persona → modello «Venditore», email aziendale di Edgar (invito valido 48 ore; serve la posta funzionante). Edgar attiva la verifica in due passaggi al primo accesso.
2. In HubSpot (portale Proemios, mai quello di altre attività) invitare Edgar come utente; posto gratuito.
3. Team → Collegamento a HubSpot → «Suggerisci per email» oppure id del responsabile → «Verifica e collega». Proemios controlla l'id con l'API Owners sul portale autorizzato e registra la modifica.
4. Stessa procedura per Nikita, Philippe e i prossimi venditori. Disattivando una persona si spegne anche il collegamento.

L'integrazione è aziendale, da server a server: le credenziali personali dei venditori non servono e non vanno mai chieste.

## Guida per Edgar

- **Ogni mattina:** home del venditore → «Ernesto · da guardare oggi». Prima gli impegni scaduti, poi le proposte ferme e quelle in scadenza.
- **Su una trattativa:** leggi i segnali. «Programma follow-up» prepara la prossima azione (se il cliente ha chiesto gennaio, propone il primo giorno lavorativo di gennaio): controlla e premi **Conferma**.
- **Messaggi:** «Prepara messaggio» o «Chiedi a Ernesto» scrivono una bozza. Rileggila, correggila e inviala tu dal canale indicato come ammesso. Se compare un avviso su sconti o tempi, togli quella frase.
- **Prezzi:** chiedi a Ernesto di calcolare con il calcolatore ufficiale; i pacchetti sono gli stessi del sito. Se il budget non basta, Ernesto propone il pacchetto più leggero o una richiesta di eccezione a Valerio: non promettere sconti.
- **Le proposte scadono in 10 minuti** e non si confermano se nel frattempo la trattativa è cambiata: in quel caso premi di nuovo «Analizza trattativa».

## Stato

| Voce | Stato |
|---|---|
| Regole, casi A–F della specifica | verificato nei test (`tests/ernesto.test.ts`) |
| Token monouso, riuso, token sbagliato, dati cambiati, venditore diverso, richiesta di eccezione | verificato nei test di integrazione (`tests/studio.integration.test.ts`) |
| Ciclo con strumenti, permessi, bozze con avvisi, costi registrati, nessuna email in uscita | verificato con il modello **simulato** (`setToolTransport`) |
| Tetto di spesa separato | verificato nei test |
| Pilota in euro, tetto per persona, consumo e blocco al tetto | scritto · verificato nei test (`tests/studio.integration.test.ts`) · non attivo: `ERNESTO_ENABLED` non impostato e regole non approvate |
| Chiamate reali ad Anthropic con gli strumenti | **non verificato**: serve `ANTHROPIC_API_KEY` in un ambiente di prova |
| Lettura diretta da HubSpot (note e attività scritte in HubSpot) | non fatta: Ernesto legge il CRM di Proemios, che invia a HubSpot. Da valutare dopo il collegamento reale |
| Interfaccia nel browser | da collaudare con un account venditore sintetico |
