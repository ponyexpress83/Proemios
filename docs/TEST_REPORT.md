# Rapporto dei test

Data: 13/12/2026, ramo `claude/proemios-complete-v1-w78xtx`.

| Controllo | Esito |
|---|---|
| `npm test` | **285 test su 285**, 24 file |
| `npm run typecheck` | pulito |
| `npm run lint` | pulito |
| `npm run build` | completata (Next.js 15.5.29) |

**Cosa provano questi test.** Girano su un database Postgres isolato (PGlite) con le migrazioni reali e l'autenticazione reale. Stripe, Fatture in Cloud, Resend, HubSpot, Anthropic, Google, lo scanner e l'archivio dei file sono simulati. Nessun test certifica un servizio reale.

**Prova nel browser del 13/12/2026 (locale).** Build di produzione avviata in locale su un Postgres 16 di prova con tutte le migrazioni applicate in ordine (fino alla `0016`), posta scritta su file. Chromium a larghezza telefono (390 px): preventivatore completo con lunghezza in cartelle, servizi aggiuntivi, lavorazione solo umana e genere; riepilogo con IVA; salvataggio; pagina delle statistiche. **17 controlli su 17**: nessuno scorrimento orizzontale in sei schermate, nessun errore JavaScript, nessuna richiesta di invio durante il calcolo delle statistiche. Nel database: contatto, preventivo con le scelte e i totali, evento `lead.created`; due email scritte su file (cliente e team). Il database di prova è stato eliminato a fine prova.

**Cosa non è stato eseguito.** Nessuna prova in sandbox (Stripe in modalità test) e nessuna prova su un ambiente pubblicato: mancano le credenziali. Nessuna prova da tastiera o con lettore di schermo in questo ciclo. Nessuna richiesta ha raggiunto HubSpot, Resend o Stripe.

**Una nota sulla stabilità.** Nella prima esecuzione completa del 13/12 cinque test di `crm.integration` sono falliti insieme ai tre dell'interfaccia del preventivatore (questi ultimi attesi: andavano aggiornati al nuovo passo). I cinque del CRM non si sono ripresentati eseguendo il file da solo né nelle esecuzioni complete successive; la causa non è stata individuata.

## I 30 scenari richiesti

Livelli: **T** = test automatico con servizi simulati; **S** = sandbox; **R** = servizio reale; **—** = non eseguito.

| # | Scenario | Livello | Dove |
|---|---|---|---|
| 1 | Registrazione del cliente | T | `platform.integration` (registrazione, verifica email) |
| 2 | Login | T | `platform.integration` (sessioni, codice a due passaggi per il team) |
| 3 | Caricamento di un estratto valido | T | `platform.integration` (analisi con TXT), `studio.integration` (DOCX con scanner simulato) |
| 4 | Rifiuto di un file non valido | T | `platform.integration`, `studio.integration` (falso PDF respinto e cancellato) |
| 5 | Analisi AI | T | `ai.test` (output strutturato, AI simulata) |
| 6 | Timeout dell'AI | T | `ai.test` (rete assente), `platform.integration` (errore salvato sul lavoro, nessuna chiamata durante l'attesa) |
| 7 | Generazione del preventivo | T | `pricing.test`, `platform.integration` |
| 8 | Aggiunta e rimozione di servizi | T sul motore; — sull'interfaccia | `pricing.test` |
| 9 | Prezzi e arrotondamenti | T | `pricing.test` |
| 10 | Salvataggio del preventivo | T | `platform.integration` |
| 11 | Creazione del contatto HubSpot | T | `hubspot-sync.test` |
| 12 | Deduplica dei contatti | T | `hubspot-sync.test` (per email), `crm.integration` (doppioni interni) |
| 13 | Creazione della trattativa | T | `hubspot-sync.test` |
| 14 | Assegnazione a Edgar | T con un responsabile simulato; **R non verificabile** | Edgar non è nel portale HubSpot collegato: serve la sua email HubSpot |
| 15 | Ritentativi HubSpot | T | `hubspot-sync.test` (limite di frequenza, ripresa in ordine) |
| 16 | Checkout in modalità test | T; **S non eseguito** | manca l'account Stripe |
| 17 | Webhook Stripe verificato | T | `platform.integration` (firma valida obbligatoria) |
| 18 | Webhook duplicato | T | `platform.integration` |
| 19 | Aggiornamento dell'ordine | T | `platform.integration` |
| 20 | Simulazione della fattura | T | `platform.integration` (Fatture in Cloud simulato) |
| 21 | Nessuna doppia fatturazione | T | `platform.integration` |
| 22 | Email transazionale | T | `platform.integration` (coda cifrata, trasporto su cartella) |
| 23 | Accesso all'area cliente | T | `platform.integration`, `studio.integration` |
| 24 | Accesso a risorse altrui | T | `platform.integration`, `studio.integration`, `crm.integration` (404) |
| 25 | Cancellazione dei documenti | T | `platform.integration` (estratti e report scaduti cancellati) |
| 26 | Layout su telefono | — in questo ciclo | verificato nel browser a ottobre |
| 27 | Navigazione da tastiera | — in questo ciclo | verificata a ottobre |
| 28 | Metadata | T | `seo.test` |
| 29 | Sitemap | T | `seo.test` |
| 30 | Build di produzione | eseguita | `npm run build` |

## Test aggiunti in questo ciclo

| File | Cosa copre |
|---|---|
| `length.test` | battute, cartelle da 1.800 battute, stima dichiarata dalle parole |
| `lead-score.test` | punteggio, fasce, motivi, budget basso che non esclude, regole non valide rifiutate |
| `ai.test` (riscritto) | output strutturato, criticità con prova, limiti dell'estratto, tetto di spesa, modello non a listino, rifiuti e risposte troncate, manoscritto trattato come dato |
| `seo.test` | robots chiuso prima del lancio, aree private escluse, crawler di ricerca e di addestramento separati, sitemap, llms.txt, metadata, dati strutturati |
| `file-safety.test`, `studio.integration` (esteso) | DOCX con macro, oggetti incorporati e modelli remoti; PDF con script, avvio di programmi e allegati, anche nei flussi compressi; file illeggibili mai dichiarati puliti; accettazione senza antivirus solo per scelta esplicita |
| `mcp.test` | inizializzazione, elenco degli strumenti, stima uguale al motore del sito, argomenti non validi, strumento sconosciuto |
| `hubspot-sync.test` (esteso) | provenienza, consenso, servizi, lunghezza, totale, punteggio e priorità sulla trattativa |
| `studio.integration` (esteso) | punteggio ricalcolato all'accettazione, regola versionata applicata solo da quel momento |

### Aggiunti il 13/12/2026 (MVP commerciale)

| File | Cosa copre |
|---|---|
| `service-catalog.test` | catalogo iniziale senza prezzi, forfait e prezzi a cartella, chiavi sconosciute e servizi non attivi ignorati, IVA nei tre regimi uguale al resto della piattaforma, soglia del colloquio, conversione tra parole, cartelle, battute e pagine, numeri scritti all'italiana |
| `local-stats.test` | limite di 30 parole, troncamento dichiarato a 8.000, frasi, Gulpease, ripetizioni senza parole grammaticali, avverbi, dialoghi |
| `platform.integration` (esteso) | preventivo con servizi aggiuntivi: prezzi solo dal catalogo approvato, campi in più rifiutati senza salvare nulla, permesso richiesto per approvare il catalogo, totali con la regola fiscale in vigore, stessa chiave senza doppioni, preventivi vecchi con i prezzi di allora, colloquio oltre la soglia, comportamento invariato senza extra |
| `hubspot-sync.test` (esteso) | servizi aggiuntivi, genere, lavorazione, percorso, valore con gli extra e testo dell'attività del commerciale |
| `studio.integration` (esteso) | «solo lavorazione umana» blocca l'avvio dell'AI e non crea lavorazioni |
| `editorial-ui.test` (aggiornato) | sesto passo, riepilogo dei costi con IVA, messaggio sul percorso, lunghezza in cartelle |

Prova a contrario: tolti il blocco «solo lavorazione umana» e la regola «con extra resta una stima», i test corrispondenti falliscono; ripristinati, passano.

## Difetti trovati e corretti in questo ciclo

1. Next.js 15.5.22 con avvisi di sicurezza critici: aggiornato a 15.5.29.
2. L'analisi chiedeva JSON a parole e lo cercava nel testo della risposta: sostituita dall'output strutturato.
3. Il punteggio dei contatti era fisso nel codice e senza motivi.

## Da ripetere sulla beta

La prova generale con i servizi reali in modalità di prova è in `PROMPT_COWORK_LANCIO_OGGI.md` (passo 5) e in `PROEMIOS_COLLAUDO.md`. Finché non è eseguita, nessuna integrazione va dichiarata verificata.
