# Fascicolo per la revisione legale

**Per:** un avvocato esperto di commercio elettronico, privacy e proprietà intellettuale.
**Preparato il:** 21 dicembre 2026, aggiornato il 22 dicembre, dal codice della PR 35 (ramo `claude/proemios-complete-v1-w78xtx`).
**Stato:** materiale di lavoro. Non è un parere legale e non attesta la conformità. Nessun testo in bozza è pubblicato.

Il fascicolo serve a decidere due cose:
1. che cosa deve essere pronto e approvato **prima del lancio limitato** «richieste e preventivi»;
2. che cosa serve **prima di accendere** l'acquisto online, l'accettazione dei contratti e il caricamento dei manoscritti, che oggi restano spenti dal server.

## 1. Cosa fa il sito al lancio limitato

| Attività | Al lancio | Dati trattati |
|---|---|---|
| Presentazione dei servizi, magazine, crediti delle immagini | sì | nessuno, salvo i dati tecnici |
| Preventivatore con stima indicativa calcolata dal server | sì | nome, email, telefono (facoltativo), dati del progetto, scelte di contatto |
| Modulo di contatto, consulenze, progetti su misura (13 tipi più Proemios Studio «in arrivo») | sì | nome, email, telefono (facoltativo), testo libero, tipo e volume del progetto |
| Modulo per case editrici e agenzie | sì | ragione sociale, referente, contatti, servizi, volumi |
| Kalamos, statistiche dell'estratto | sì, **solo nel browser** | il testo non lascia il dispositivo (verificato: 0 richieste di rete) |
| Gestione delle richieste da parte del commerciale (Edgar) nella piattaforma e in **HubSpot** | sì | contatto, trattativa, stato dei permessi, punteggio del contatto |
| Email di conferma al cliente e notifiche al team (Resend) | sì | indirizzo, oggetto, contenuto della notifica |
| Analytics (Google Analytics 4) | solo con consenso nel banner | eventi senza dati personali |
| Acquisto online (Stripe), accettazione delle proposte, caricamento dei manoscritti, analisi AI del manoscritto, AI editoriale, assistente commerciale con AI | **no**, spenti dal server | — |

## 2. Documenti, stato e cosa chiediamo

Il registro che dice cosa è vincolante è `lib/legal/registry.ts`. Solo i documenti `published` valgono; ogni testo pubblicato ha la sua impronta in `tests/legal-registry.test.ts` e non cambia senza versione nuova.

| Documento | Dove | Stato | Serve al lancio limitato? | Domanda al legale |
|---|---|---|---|---|
| Informativa privacy | `/privacy` (`app/privacy/page.tsx`, fornitori in `config/legal.ts`) | pubblicato | **sì** | vedi §3, bloccante |
| Testo proposto per l'informativa e l'avviso breve nei moduli | `docs/legale/informativa-privacy-bozza.md` | **bozza** | **sì** | è il testo su cui serve la risposta per primo |
| Cookie policy | `/cookie` | pubblicato | sì | conferma che GA4 solo con consenso, senza pubblicità, sia descritto correttamente |
| Termini di servizio (versione `2026-10-v1`) | `/termini` | pubblicato | sì, per l'area autore | adeguati a un sito che raccoglie solo richieste? |
| Testi di consenso per finalità e canale | `config/consent-texts.ts`, `docs/CONSENT_MANAGEMENT.md` | versionati nel codice | **sì** | formulazioni corrette? scelte separate per canale, mai preselezionate |
| Condizioni generali di vendita B2C e B2B | `docs/legale/condizioni-generali-vendita.md` | bozza | no (servono all'acquisto) | revisione completa |
| Condizioni specifiche per categoria di servizio (allegati alle proposte) | `docs/legale/condizioni-servizio.md` | bozza | no | in particolare ricerca, genealogia, ufficio stampa, social: nessuna promessa di risultato |
| Modello di incarico, allegato specifiche, ordine di modifica | `docs/legale/incarico-individuale.md` | bozza | no | contratti su misura del titolare |
| Diritto di recesso: istruzioni e modulo | `docs/legale/diritto-di-recesso.md` | bozza | no | avvio anticipato su richiesta e perdita del recesso |
| Termini di utilizzo del sito, dell'area autore e di Kalamos | `docs/legale/termini-utilizzo.md` | bozza | consigliato | distinzione tra accettazione alla registrazione e all'acquisto |
| Riservatezza e caricamento dei manoscritti | `docs/legale/riservatezza-manoscritti.md` | bozza | no (caricamenti spenti) | — |
| Metodologia editoriale e uso dell'AI | `docs/legale/metodologia-editoriale.md` | bozza | no (AI spenta) | trasparenza sull'uso dell'AI, diritti sul testo prodotto |
| Reclami e assistenza | `docs/legale/reclami-e-assistenza.md` | bozza | consigliato | — |
| Decisioni legali aperte | `docs/legale/decisioni-legali.md` | elenco | — | da chiudere voce per voce |
| Mappa dei dati personali | `docs/PRIVACY_DATA_MAP.md` | bozza tecnica | sì, come base | — |
| Conservazione e cancellazione | `docs/DATA_RETENTION_POLICY.md`, regola `retention-rules` (spenta) | bozza | sì | periodi e procedura di cancellazione |

## 3. Bloccante per il lancio: l'informativa non corrisponde ai trattamenti reali

Il confronto tra l'informativa pubblicata e ciò che il sito farà al lancio dà queste differenze. **Finché non sono risolte e approvate, il lancio con HubSpot non è GO.**

| # | Nell'informativa oggi | Nella realtà al lancio | Proposta (da approvare) |
|---|---|---|---|
| 1 | Fornitori elencati: Vercel, Neon, Stripe, Resend, Anthropic | Le richieste vanno anche in **HubSpot** (CRM commerciale, dal primo giorno) | aggiungere «HubSpot, Inc. (e HubSpot Ireland Ltd.) — gestione dei contatti e delle trattative commerciali (Unione Europea / Stati Uniti)», dopo aver verificato DPA e luogo dei dati del portale 149747518 |
| 2 | — | La posta delle persone del team passerà a **Google Workspace**; con il collegamento Google ↔ HubSpot le email con i clienti finiscono in HubSpot | aggiungere «Google Ireland Ltd. — posta elettronica e strumenti di lavoro del team», quando la migrazione è decisa |
| 3 | — | I file del team stanno in **Vercel Blob** | rientra in Vercel: chiarire nel ruolo («hosting, archiviazione dei file») |
| 4 | Anthropic elabora l'estratto per il report di analisi | Al lancio l'analisi AI è **spenta** dal server | dire che il servizio non è attivo, oppure togliere la voce fino all'accensione |
| 5 | «Non è previsto alcun processo di profilazione» | Il CRM calcola un **punteggio dei contatti** per ordinare il lavoro (regola versionata, nessuna esclusione, nessun dato irrilevante) | il legale valuti se è profilazione ai sensi dell'art. 4 e come descriverlo |
| 6 | Descrive le finalità generali | La richiesta di **progetto su misura** prevede una valutazione commerciale e operativa prima del preventivo | probabilmente già coperta dalle misure precontrattuali: confermare |
| 7 | — | Il pulsante **WhatsApp** apre una chat dell'utente con il numero del titolare | valutare una riga sull'uso di WhatsApp (Meta) se la conversazione viene usata per il preventivo |
| 8 | Lista d'attesa degli strumenti in abbonamento | Proemios Studio «in arrivo» raccoglie l'interesse dal modulo di contatto | verificare che la voce copra anche Studio |

| 9 | — | Le caselle di proemios.io sono oggi su **Namecheap Private Email** | aggiungere il fornitore finché la posta resta lì |
| 10 | Conservazione delle richieste non convertite: 24 mesi | La regola proposta nel codice è 6 mesi ed è **spenta** finché non approvata | scegliere un periodo e allineare testo e regola |

Altre correzioni ai testi **già pubblicati**, trovate e non applicate perché cambiare un testo pubblicato richiede versione nuova e approvazione:
- `/termini`: «il foro di Foro di Grosseto» → «il Foro di Grosseto»;
- `/termini` e condizioni versionate (`config/contract-terms.ts`): il richiamo alla piattaforma europea ODR, chiusa il 20 luglio 2025 (Reg. UE 2024/3228), va tolto.

Come si applica una volta approvato: il testo cambia in `app/privacy/page.tsx` e `config/legal.ts`, `AGGIORNAMENTO_DOCUMENTI` prende una data nuova e l'impronta del test si aggiorna nella stessa revisione. Nessuno di questi cambiamenti è stato fatto: il testo pubblicato non si tocca senza approvazione.

## 4. Inventario dei trattamenti e dei fornitori

Titolare: Smart Content S.r.l.s. Le colonne «ruolo» e «trasferimenti» sono proposte da confermare sui contratti: **nessun DPA è stato letto o firmato da chi ha preparato questo fascicolo**.

### 4.1 Fornitori attivi al lancio

| Fornitore | Finalità | Dati | Ruolo proposto | Documenti da raccogliere | Conservazione | Trasferimento fuori UE |
|---|---|---|---|---|---|---|
| Vercel | ospitare sito, funzioni (Francoforte), file del team (Blob) | tutto ciò che transita, log tecnici | responsabile, art. 28 | DPA, elenco dei sub-responsabili | log secondo il piano; file fino a cancellazione | sede USA: DPF o clausole tipo |
| Neon | database della piattaforma | contatti, preventivi, consensi, account, registro delle email | responsabile | DPA, regione del progetto (Francoforte), durata dei backup | regola `retention-rules`; i backup scadono dopo | possibile accesso di assistenza dagli USA |
| Resend | email del sito | indirizzo, oggetto, contenuto, esito di consegna | responsabile | DPA, durata dei log | log secondo il piano; in Proemios contenuto cifrato e cancellabile | invio dalla regione UE (Irlanda); sede USA |
| HubSpot | gestione commerciale di contatti e trattative | nome, email, telefono, importo, fase, riepilogo del progetto, permessi; note e attività scritte da Edgar | responsabile | DPA, regione dei dati del portale 149747518, società contraente | allineata a Proemios; **cancellazione manuale**, con avviso automatico agli amministratori | da verificare sulla regione del portale |
| Namecheap Private Email | caselle delle persone | corrispondenza con i clienti | responsabile | DPA | decisa dal titolare | USA |
| Google Analytics 4 | statistiche, solo dopo il consenso | eventi senza dati personali inseriti, identificatori tecnici | responsabile | DPA, durata impostata in GA4 | 2 o 14 mesi, da scegliere | DPF o clausole tipo |
| WhatsApp (Meta) | conversazione avviata dalla persona | numero e messaggi | titolare autonomo per il servizio | condizioni WhatsApp Business | decisa dal titolare sul telefono | possibile |

### 4.2 Fornitori non attivi al lancio

| Fornitore | Quando | Da fare prima |
|---|---|---|
| Google Workspace | se si sposta la posta | DPA, regione dei dati, informativa. Collegare Gmail a HubSpot copia le email dei clienti nel CRM: decisione separata |
| Stripe, Fatture in Cloud | acquisto online | informativa, ruolo di Stripe (in parte titolare autonomo) |
| Anthropic | analisi, AI editoriale, Ernesto con AI | DPA, conservazione, esclusione dall'addestramento, valutazione d'impatto |
| Brevo | invii promozionali | DPA, informativa |

### 4.3 Due circuiti separati

| | Commerciale | Editoriale |
|---|---|---|
| Contenuto | recapiti, richiesta, preventivo, trattativa | fascicolo, manoscritti, revisioni, consegne |
| Dove | Proemios e HubSpot | solo Proemios |
| Chi | Valerio, Edgar | Alberto e le persone assegnate al progetto |
| Al lancio | attivo | caricamento dei manoscritti **spento** |

HubSpot non è un archivio di materiale editoriale: il codice non ha un percorso che vi mandi file, testi o note del modulo. Resta una regola per le persone: **non incollare brani o allegati nelle note di HubSpot.**

### 4.4 Richieste degli interessati

1. La richiesta arriva all'indirizzo privacy; si verifica l'identità.
2. Accesso o portabilità: esportazione manuale da Proemios e da HubSpot.
3. Cancellazione: funzione riservata al titolare in Proemios; revoca subito i consensi, rende anonima la richiesta e svuota le email inviate. Un avviso indica il contatto HubSpot da eliminare definitivamente.
4. Contratti e pagamenti restano per gli obblighi di legge.
5. Risposta entro un mese, con traccia nel registro.

## 5. Domande aperte per il legale

1. Il punteggio dei contatti va descritto come profilazione? (§3, n. 5)
2. Per i servizi senza risultato garantito (ricerca documentale e genealogica, ufficio stampa, comunicati, social, LinkedIn, promozione) le formule usate nel modulo («non garantiamo uscite sui media», «dipende dalle fonti disponibili») sono sufficienti o servono clausole nelle condizioni per categoria?
3. Archivi familiari e genealogia trattano dati di terzi, anche defunti, e talvolta dati particolari: quali istruzioni e garanzie chiedere al cliente?
4. Biografie e libri d'impresa: diritti d'autore sul testo del ghostwriter, menzione dell'autore, liberatorie per interviste e fotografie.
5. Romanzi ispirati a storie vere: tutela delle persone riconoscibili e diffamazione.
6. Contratti su misura del titolare: quando l'incarico individuale prevale sulle condizioni generali.
7. Conservazione delle richieste non convertite: il periodo proposto in `CONSERVAZIONE.leadNonConvertiti` è adeguato?
8. B2B e B2C nello stesso modulo: come distinguere il consumatore prima della proposta.
9. L'avviso breve nei moduli (bozza, ultima sezione) basta al momento della raccolta?
10. Serve una valutazione d'impatto per il punteggio dei contatti o solo per le funzioni con AI?

## 6. Cosa resta spento finché il legale non approva

- `CONTRACT_ACCEPTANCE_ENABLED`: accettazione online delle proposte. Senza le condizioni di vendita approvate e pubblicate nel registro, il server rifiuta l'accettazione (503) e l'interfaccia non mostra il pulsante.
- `CHECKOUT_ENABLED`: pagamento online.
- `MANUSCRIPT_UPLOADS_ENABLED`: caricamento dei manoscritti nell'area autore e analisi automatica; con l'interruttore spento l'area autore non mostra il modulo di caricamento.
- `EDITORIAL_AI_ENABLED`, `ERNESTO_ENABLED`: lavorazioni e assistente con AI.

Scritto nel codice · verificato in test · attivo in produzione: i blocchi del §6 sono scritti nel codice; la logica degli interruttori è verificata in `tests/launch-scope.test.ts` e i rifiuti del server (403/503) nel collaudo locale con i flag di produzione; in produzione restano spenti finché le variabili non valgono 1. Le differenze del §3 sono **aperte**.
