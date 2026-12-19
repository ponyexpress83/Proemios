# MVP commerciale

Aggiornato: 13/12/2026. Percorso coperto: pagina di arrivo → preventivatore → contatto → HubSpot → avviso al commerciale → acquisto.

Livelli usati in questo documento: **codice** = scritto; **test** = verificato nei test automatici con servizi simulati; **locale** = provato nel browser su un database di prova; **produzione** = attivo per i clienti. Niente qui è in produzione.

## Cosa fa il preventivatore

Sei passi, uno alla volta, più i contatti:

| Passo | Cosa chiede | Entra nel prezzo |
|---|---|---|
| 1. Tipo di libro | romanzo, saggio, memoir, libro professionale, sola grafica | sì |
| 2. Stato del testo | finito e revisionato, da revisionare, bozza incompleta, solo materiali (ghostwriting) | sì |
| 3. Lunghezza | in parole, cartelle da 1.800 battute, battute o pagine; conteggio da testo incollato o da file, nel browser | sì, convertita in parole |
| 4. Servizi | editing, correzione di bozze, impaginazione, EPUB, copertina, KDP, ISBN, scheda Amazon; un servizio solo o un percorso | sì |
| 5. Tempi | standard o prioritari | sì |
| 6. Extra e lavorazione | servizi aggiuntivi, lavorazione con o senza AI, livello di editing indicato, genere | solo i servizi aggiuntivi con un prezzo approvato |

Il prezzo lo calcola il motore di `lib/pricing.ts` dal listino di `config/pricing.ts`. I servizi aggiuntivi li calcola `lib/service-catalog.ts` dal catalogo approvato. Nessun modello linguistico decide un importo e il browser non può inviare prezzi: il server ricalcola tutto e rifiuta i campi in più.

### Servizi aggiuntivi

Catalogo modificabile da Impostazioni CRM → Servizi aggiuntivi (regola versionata `service-catalog`: anteprima, approvazione, storico). Ogni voce ha nome, descrizione, gruppo, prezzo IVA esclusa, unità (a forfait o a cartella) e visibilità.

La proposta iniziale contiene: valutazione editoriale, scheda editoriale, traduzione, seconda correzione di bozze, secondo editing, copertina per la stampa, logo o stemma, sito dell'autore con ProntoSito, servizi promozionali. **Nessuna ha un prezzo**: finché l'amministrazione non lo inserisce, il cliente le vede «su preventivo» e l'importo lo indica il team nella proposta. Copertina dell'ebook, impaginazione e assistenza KDP sono già nel listino principale.

Un preventivo salvato conserva i servizi e i prezzi del momento, con la versione del catalogo. Le modifiche valgono solo per i preventivi successivi.

### Riepilogo dei costi

Prima dei contatti e dopo il salvataggio il cliente vede, per il percorso consigliato: ogni voce, i servizi aggiuntivi, imponibile, IVA e totale IVA inclusa. L'aliquota e il regime vengono dalla regola fiscale in vigore (`payment-policy`, predefinita: 22%, esclusa dal listino). I servizi su preventivo sono elencati come esclusi dal totale. Il sito non propone rate né finanziamenti.

### Lavorazione con o senza AI

Tre scelte: nessuna preferenza, solo lavorazione umana senza AI generativa, lavorazione assistita dall'AI e verificata da un professionista. Il prezzo non cambia: non esiste una tariffa approvata che le distingua.

«Solo lavorazione umana» è un vincolo, non una nota: sul progetto che nasce da quel preventivo il motore editoriale AI non avvia lavorazioni (`HUMAN_ONLY`), nemmeno quelle automatiche delle revisioni. Il commerciale e la produzione lo vedono sulla proposta.

### Percorso commerciale

| Caso | Percorso | Cosa vede il cliente |
|---|---|---|
| Progetto standard sotto la soglia | senza videocall | «verifichiamo la fattibilità e ti scriviamo con la proposta da confermare» |
| Ghostwriting, memoir e biografie, bozze incomplete | colloquio di approfondimento | «prevediamo un colloquio con il team prima della proposta definitiva» |
| Imponibile dalla soglia in su | colloquio di approfondimento | come sopra |

La soglia è nel catalogo (`consultationThresholdCents`, proposta: 2.000 € IVA esclusa) e si cambia dalle impostazioni. Il confronto è sull'imponibile del percorso consigliato più i servizi aggiuntivi a prezzo fisso.

Un servizio singolo a prezzo fisso resta acquistabile subito, come prima, solo se non ci sono servizi aggiuntivi e non è previsto il colloquio. Negli altri casi il preventivo è una stima e la proposta la prepara il team.

### Salvataggio ed email

Il preventivo si salva con i contatti. Il cliente riceve un'email con le stime, i servizi aggiuntivi, il totale con IVA, il percorso previsto e il link per collegarlo al suo account (30 giorni). Dalla sua area ritrova la proposta e la scarica in PDF. La stima anonima si scarica anche prima, senza dati personali.

## Cosa arriva al commerciale

- Notifica nello spazio del team e email interna con servizi, extra, lavorazione, totale e percorso.
- In HubSpot (dagli eventi `crm_events`, con ritentativi idempotenti): contatto senza doppioni, trattativa con canale, valore, servizi, servizi aggiuntivi, genere, lavorazione, percorso, punteggio e prossima azione; attività «Primo contatto» assegnata al responsabile commerciale (`HUBSPOT_SALES_OWNER_EMAIL`, cioè Edgar). Dettagli in `PROEMIOS_HUBSPOT.md`.
- Le credenziali restano sul server. Senza token la sincronizzazione non parte e la diagnostica lo dice.

## Statistiche gratuite dell'estratto

Su `/analisi-manoscritto`, prima dell'analisi automatica: da 30 a 8.000 parole, testo incollato o file TXT/DOCX. Il calcolo è in `lib/local-stats.ts` e gira solo nel browser: nessuna richiesta di rete, nessun salvataggio, nessun modello generativo.

Misure: lunghezza (parole, battute, cartelle, pagine), frasi (media, più lunga, quota oltre 35 parole), indice Gulpease, varietà lessicale su finestre di cento parole, parole piene più ripetute, avverbi in -mente, righe di dialogo.

La pagina dichiara che sono misure statistiche, che non sono una valutazione editoriale professionale e che non permettono di stabilire in modo affidabile se un testo è stato scritto con l'AI.

L'analisi automatica con Claude resta separata, facoltativa e spenta finché non è configurata (`ANALYSIS_ENABLED`, `ANALYSIS_POLICY_APPROVED` e le altre condizioni in `ENVIRONMENT_VARIABLES.md`).

**Kalamos AI (repository `Kalamos-AI`).** Contiene la candidatura PLAI e un prototipo senza inferenza reale: nessun motore riusabile. Riusabile è l'idea del doppio livello (statistiche locali subito, lettura editoriale dopo), che è ciò che questa pagina realizza.

## Predisposto per dopo, non realizzato

| Tema | Dove si innesta | Stato |
|---|---|---|
| Listini per mercato e più valute | `service-catalog` e `payment-policy` sono regole versionate lette da un solo punto (`resolveServiceCatalog`, `resolvePaymentPolicy`); gli importi sono in centesimi interi; `euroCents` è l'unico formattatore dei nuovi importi | solo euro, un listino |
| Più lingue | i testi del preventivatore stanno in `components/preventivo/opzioni.ts`, `config/copy.ts` e nelle etichette di `lib/service-catalog.ts` | solo italiano |
| Più entità giuridiche | condizioni versionate e regola fiscale sono snapshot su ogni proposta | un'azienda per installazione (`CRM_ARCHITETTURA.md`): non si aggiunge un `tenant_id` a metà |
| Area autore, ruoli, assegnazione delle commesse | esistono: `components/author/*`, `permissions.ts`, `crm-handoff.ts` | nel codice e nei test |
| Margini e provvigioni | esistono: `admin-dashboard.ts`, `crm-attribution.ts`, regola `commission-rule` | nel codice e nei test; la regola delle provvigioni va approvata |
| Fatture in Cloud | esiste: `invoices.ts`, in coda dopo l'incasso | mai provato con il servizio reale |
| Asana | nessun codice; punto d'aggancio: gli eventi `crm_events` (`project.handoff_ready`) e i webhook firmati dell'API v1 | da fare |
| ProntoSito | voce «Sito dell'autore» nel catalogo, su preventivo | nessuna integrazione tecnica |

## Cosa serve per usarlo con clienti veri

Vedi `LAUNCH_CHECKLIST.md`. In sintesi: produzione collegata a database, Stripe, Resend e archivio file; token HubSpot del portale giusto ed email di Edgar; migrazioni fino alla `0016` applicate con il sì del titolare; prezzi dei servizi aggiuntivi inseriti e approvati.
