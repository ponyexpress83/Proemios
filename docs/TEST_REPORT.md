# Rapporto dei test

Data: 12/12/2026, ramo `claude/proemios-complete-v1-w78xtx`.

| Controllo | Esito |
|---|---|
| `npm test` | **270 test su 270**, 22 file |
| `npm run typecheck` | pulito |
| `npm run lint` | pulito |
| `npm run build` | completata (Next.js 15.5.29) |

**Cosa provano questi test.** Girano su un database Postgres isolato (PGlite) con le migrazioni reali e l'autenticazione reale. Stripe, Fatture in Cloud, Resend, HubSpot, Anthropic, Google, lo scanner e l'archivio dei file sono simulati. Nessun test certifica un servizio reale.

**Cosa non è stato eseguito.** Nessuna prova in sandbox (Stripe in modalità test) e nessuna prova su un ambiente pubblicato: mancano le credenziali. La prova nel browser su telefono e da tastiera risale a ottobre e non è stata ripetuta in questo ciclo.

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

## Difetti trovati e corretti in questo ciclo

1. Next.js 15.5.22 con avvisi di sicurezza critici: aggiornato a 15.5.29.
2. L'analisi chiedeva JSON a parole e lo cercava nel testo della risposta: sostituita dall'output strutturato.
3. Il punteggio dei contatti era fisso nel codice e senza motivi.

## Da ripetere sulla beta

La prova generale con i servizi reali in modalità di prova è in `PROMPT_COWORK_LANCIO_OGGI.md` (passo 5) e in `PROEMIOS_COLLAUDO.md`. Finché non è eseguita, nessuna integrazione va dichiarata verificata.
