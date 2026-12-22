# Report unico · 21 dicembre 2026

> Superato da `docs/REPORT_UNICO_2026-12-22.md`.

> **Aggiornamento della sera (`docs/lancio/COLLAUDO_FINALE_2026-12-21.md`). Verdetto: NO-GO al lancio con HubSpot dal primo giorno.** Anteprima raggiunta dal browser del titolare: CTA, caso di riferimento, crediti e Studio PASS. Email al cliente in Posta in arrivo, SPF e DKIM pass, DMARC assente. HubSpot letto sul portale 149747518: limite di proprietà e fasi da correggere. Le sezioni 10, 11, 13, 15 e 20 qui sotto descrivono la situazione del pomeriggio.

Ramo `claude/proemios-complete-v1-w78xtx` (PR 35, in bozza). Nessun merge, nessun deploy, nessuna scrittura su dati reali, nessuna email a clienti, nessun accesso al portale HubSpot di Acathesis.

Legenda: **scritto** = nel codice · **verificato** = in test o in collaudo locale · **attivo** = in produzione. Oggi nulla di nuovo è attivo in produzione.

**Verdetto: GO CON LIMITI sul codice; la messa in linea resta NO-GO finché non passano tre verifiche esterne** (§20). Dettaglio in `docs/GO_NO_GO_LANCIO_LIMITATO.md`.

Questo aggiornamento segue il «Master prompt di consolidamento e collaudo pre-lancio» (§1–§26). La parte del mattino (interruttori, HubSpot, Ernesto, backup) è ripresa nei punti 8–10 e 15.

## 1. Grafica

Tavolozza e caratteri invariati: blu notte, avorio, corallo, Source Serif 4 e Manrope; Bodoni solo dove era già approvato.

- **Apertura su desktop.** Occupa il primo schermo insieme alla barra di navigazione e si chiude con una fascia («Lavoriamo su…» e «Da dove parti? ↓»).
- **Pulsanti dell'apertura.** «Calcola il tuo preventivo» (principale) e «Analizza il tuo testo» sono alti 74 px. Sotto c'è la nota «Stima immediata, senza registrazione».
- **Apertura su telefono.** L'ordine è titolo, valore, i due pulsanti, garanzie, poi l'immagine. Nessuna altezza forzata.
- **«Da dove parti?».** Sei schede in tre toni controllati (carta, nebbia, notte), senza numeri decorativi. Ogni scheda dice il problema che risolve e porta alla pagina giusta.
- **Sezioni della homepage.** Tolte le numerazioni 01–0X.
- **Servizi in homepage.** Prima i quattro percorsi completi, poi l'indice «Oppure un solo servizio», che resta raggiungibile ma secondario.
- **Moduli.** Due correzioni: i radio erano alti 48 px come i campi di testo, e il titolo di conferma era quasi invisibile sulla pagina scura. In più, i link nelle note ora sono sottolineati.

## 2. Schermate prima e dopo

In `docs/lancio/consolidamento/`:

| Prima | Dopo |
|---|---|
| `prima-home-1440.jpg` | `dopo-home-1440.jpg` |
| `prima-home-390.jpg` | `dopo-home-390.jpg` |
| `prima-da-dove-parti.jpg` | `dopo-da-dove-parti.jpg` |
| `prima-servizi-home.jpg` | `dopo-servizi-aree.jpg` (catalogo per aree in `/servizi`) |

Ci sono anche schermate nuove senza un «prima»:
- `dopo-progetto-su-misura.jpg`
- `dopo-studio-in-arrivo.jpg`
- `dopo-crediti.jpg`

Controllo senza scorrimento orizzontale a 390, 768, 1024, 1440 e 1920 px su homepage e pagine nuove: superato.

## 3. Nuovi servizi

Il catalogo di `/servizi` ha sette aree (`serviceAreas` in `lib/editorial-content.ts`), ciascuna marcata «listino» o «su misura»:

| Area | Prezzo |
|---|---|
| Scrittura e progettazione editoriale | listino |
| Ricerca e raccolta documentale | su misura |
| Revisione e miglioramento dei testi | listino |
| Produzione e pubblicazione | listino |
| Promozione editoriale, artistica e culturale | su misura |
| Professionisti e aziende | su misura |
| Case editrici e agenzie | su misura |

I progetti su misura (`lib/custom-projects.ts`) sono sette: archivio di famiglia, genealogia, autobiografia complessa, libro d'impresa, comunicazione continuativa, ufficio stampa, Proemios Studio.

Non promettiamo:
- ritiro o restituzione degli originali;
- risultati genealogici, che dipendono dalle fonti;
- uscite sui media o vendite.

Il budget pubblicitario è separato dal compenso.

Nessun nome o dettaglio di clienti reali: il caso Ghezzo Tardivo resta solo un riferimento interno. L'audit HubSpot dei tipi di richiesta non è stato fatto, perché il portale corretto non è raggiungibile da qui (punto 10).

## 4. Nuovi percorsi

I percorsi passano da 7 a 9:
- nuovo: «Ho documenti, foto e lettere di famiglia» (`/percorsi/archivio-di-famiglia`);
- nuovo: «Voglio valorizzare la mia attività» (`/percorsi/comunicazione-professionale`);
- rinominato: il memoir diventa «Voglio scrivere la mia autobiografia».

La homepage ne mostra sei; l'elenco completo è in `/percorsi` e nel piè di pagina. Ogni percorso su misura ha una nota sui limiti e porta al modulo di progetto, non a un prezzo.

## 5. Preventivatore

**Prezzi e acconto invariati.** Il caso di riferimento torna al centesimo:

| Voce | Importo |
|---|---|
| Imponibile | 1.877 € |
| Totale con IVA | 2.289,94 € |
| Acconto | 916,22 € |
| Saldo | 1.373,72 € |

Collaudo F15 e F16 PASS.

**Tre livelli, distinti:**

| Livello | Da dove viene | Valore |
|---|---|---|
| Stima | calcolata dal server sul listino | indicativa |
| Preventivo su misura | briefing letto da Edgar | nessun prezzo automatico |
| Contratto | scheda d'ordine e condizioni | resta spento |

**Dal primo passo** un link porta al preventivo su misura (`/contatti?motivo=progetto`). Il modulo chiede il tipo di progetto e un volume indicativo su tre livelli. La richiesta arriva a Edgar con «Progetto su misura: … Volume indicato: … Nessun prezzo automatico».

**Lo schema rifiuta un tipo inventato.** Nessun servizio a pagamento è preselezionato.

## 6. Kalamos

**Le statistiche gratuite si calcolano solo nel browser. Verificato oggi sulle richieste di rete:** ho incollato un testo con un marcatore unico e ho premuto «Calcola le statistiche». Dopo il clic non parte nessuna richiesta, e il marcatore non compare in nessun indirizzo né corpo.

La lettura di file TXT e DOCX sul dispositivo è verificata (F24, F25). Nessuna registrazione richiesta.

## 7. Sicurezza dei manoscritti

| Cosa | Stato |
|---|---|
| Caricamento lato server | spento in produzione senza `MANUSCRIPT_UPLOADS_ENABLED=1`, anche con le chiavi configurate |
| Analisi automatica del manoscritto | da oggi segue lo stesso interruttore |
| Prova dal browser | `POST /api/analisi` e `POST /api/checkout` rispondono **403** |
| Controllo dei file | tipo reale, contenuti attivi rifiutati sempre, limiti di dimensione, conservazione e cancellazione: **scritto e verificato in test** |
| Antivirus esterno e archivio privato (Vercel Blob) | **non configurati**: un motivo in più per tenere spento il caricamento |
| Manoscritti in allegato email | mai |

Cifratura, regione UE dell'archivio e copie di backup protette sono da confermare quando l'archivio verrà collegato.

## 8. Ernesto

Invariato rispetto al mattino:
- funziona senza AI: segnali, priorità, azioni da confermare con token monouso;
- non invia messaggi, non accetta, non fa sconti, non cambia prezzi, non conclude contratti;
- la parte AI resta spenta (`ERNESTO_ENABLED`) finché non approvi regole e tetto.

## 9. Edgar

**In locale.** Il collaudo dall'invito alla trattativa è passato 18/18: verifica in due passaggi obbligatoria, ruolo venditore, «Le mie vendite», Ernesto e permessi.

**Notifiche.** Oggi tutte le richieste di progetto su misura di prova (sette, su sei tipi: «ufficio stampa» usa lo stesso modulo e non è stato provato a parte) sono arrivate alla sua casella di prova.

**In produzione.** L'account non esiste ancora: va invitato dal titolare. Le identità di collaudo e di produzione restano separate.

## 10. HubSpot

**Scritto e verificato con HubSpot simulato; con il portale vero non è provato.** Il portale da usare è Smart Content Srls (149747518). La guardia del portale resta intatta: con un altro id non parte nessuna chiamata. Acathesis (148973952) non è mai stato usato.

Da qui non posso verificare la chiave sull'anteprima, perché l'anteprima non è raggiungibile (punto 13). La procedura in sola lettura è in `docs/PROEMIOS_HUBSPOT.md`, «Verifica sull'anteprima»:
- portale riconosciuto;
- responsabile di Edgar cercato per email;
- scope mancanti.

**La sincronizzazione resta spenta in anteprima.** Se si parte senza HubSpot, le richieste restano nel database e nella coda degli eventi e partono quando colleghi il portale: nessun lead perso. Questa scelta va dichiarata e autorizzata (punto 17).

## 11. Resend

- **Dominio `proemios.io` verificato.** Letto dall'API: regione UE, invio abilitato.
- **Ultime due email di prova «delivered».** Sono il preventivo al cliente e la notifica a Edgar.
- **«Delivered» non prova l'arrivo in Posta in arrivo.** Significa solo che il server di destinazione l'ha accettata: va controllato a vista che non finisca nello spam.
- **DMARC ancora da decidere.**

## 12. Google Workspace

Piano in `docs/GOOGLE_WORKSPACE_MIGRAZIONE.md`. Divisione dei compiti: Workspace per le persone, Resend per il sito, HubSpot per le conversazioni, Studio per il lavoro.

Il piano copre:
- migrazione IMAP da Private Email;
- MX cambiati solo con la tua autorizzazione;
- un solo SPF;
- DKIM di Google;
- DMARC;
- rientro.

**Nessun record DNS è stato toccato.**

## 13. Vercel

- **Ultima anteprima riuscita: commit `18aefd1`.** I commit di oggi arrivano con il push.
- **Da qui l'anteprima non è raggiungibile, per tre motivi:**
  - il token Vercel risponde 403;
  - la protezione delle anteprime chiede l'accesso;
  - il link di condivisione salvato non vale più.
- **La protezione non è stata toccata.**

## 14. Neon

La chiave disponibile vede solo il progetto di produzione: il database di collaudo `proemios-pr35-collaudo` da qui non si vede.
- Nessuna migrazione è stata eseguita.
- Nessun ramo è stato creato.
- La produzione non è stata toccata.
- Il ramo di backup pre-lancio è ancora da creare, con la tua autorizzazione.

## 15. Test

| Prova | Esito |
|---|---|
| vitest | **378/378 PASS** (42 file) |
| typecheck, build | OK |
| lint sul codice del sito | 0 errori (gli errori segnalati vengono solo dalle skill locali in `.claude/`, fuori dal repository) |
| `scripts/collaudo-sito.mjs` F01–F36, «produzione» simulata in locale | **34 PASS · 0 FAIL · 2 NOT TESTED** (pagamento, HubSpot reale) |
| axe WCAG 2.1 AA, 10 pagine × 2 larghezze | 0 violazioni dopo la correzione del link nella nota del preventivatore |
| Kalamos, richieste di rete | nessun invio del testo |
| Accesso diretto alle funzioni spente | 403 |
| Edgar, `scripts/collaudo-venditore.mjs` (mattina) | 18/18 PASS |
| Backup e ripristino su dati sintetici (mattina) | PASS |

**Dieci clienti sintetici (§22), in locale, con identità `@example.test`:**

| # | Cliente | Prova | Esito |
|---|---|---|---|
| 1 | Con manoscritto | preventivatore, caso di riferimento, salvataggio | PASS (F15–F21) |
| 2 | Senza manoscritto (idea) | percorso → preventivo con pacchetti | PASS (F08, F19) |
| 3 | Autobiografia | percorso e richiesta su misura «autobiografia» | PASS |
| 4 | Documenti di famiglia | richiesta su misura «archivio», volume, notifica a Edgar | PASS |
| 5 | Genealogia | richiesta su misura «genealogia» | PASS |
| 6 | Testo scritto con l'AI | percorso dedicato → preventivo da testo finito | PASS (F08) |
| 7 | Pubblicato ma non vende | richiesta di promozione | PASS (F27) |
| 8 | Professionista (LinkedIn) | richiesta su misura «comunicazione» | PASS |
| 9 | Libro d'impresa | percorso e richiesta su misura «impresa» | PASS |
| 10 | Editore (white label) | «Proemios Studio — in arrivo» → richiesta «studio» | PASS |

**Reali in queste prove:** browser, server, database locale, regole di prezzo, posta scritta in cartella.
**Simulati:** HubSpot, Stripe, Anthropic e l'invio Resend. Resend è verificato a parte, solo dall'API.

**Non eseguiti:**
- collaudo sull'anteprima Vercel;
- Lighthouse;
- prove con HubSpot vero;
- ripristino su Neon.

## 16. Criticità residue

- Collaudo sull'anteprima non eseguito (punto 13).
- HubSpot mai provato con il portale vero.
- Testi legali in bozza; l'accettazione online e il pagamento restano spenti.
- Telefono: LCP 4,4–4,9 s su rete lenta simulata (misura del mattino).
- Il banner dei consensi non ha un test automatico.
- Il cron frequente non ha un pianificatore.
- La dettatura è spenta (`NEXT_PUBLIC_DETTATURA` vuoto). Con «locale» si accende solo dove il browser riconosce l'italiano sul dispositivo, ma va provato su un Chrome reale.
- Il limite di 5 richieste all'ora per indirizzo vale anche per gli uffici che escono da un solo IP. Va bene al lancio, da rivedere se arrivano lamentele.

## 17. Decisioni che servono a te

1. **HubSpot dal primo giorno, o lancio senza?** Se senza, i lead restano in coda e partono dopo.
2. Quali servizi «su misura» sono davvero offribili oggi (genealogia, ufficio stampa, comunicazione continuativa).
3. DMARC: quale casella riceve i rapporti.
4. Ernesto con AI: regole e tetto mensile, oppure niente AI al lancio.
5. Testi legali: chi li rivede e quando si pubblicano.
6. Dettatura: lasciarla spenta o accenderla in modalità «locale» dopo una prova su Chrome.

## 18. Rollback

Dal più leggero:
1. spegnere l'interruttore della funzione;
2. togliere il token HubSpot;
3. sospendere la manutenzione;
4. Instant Rollback di Vercel;
5. ripristino dal ramo Neon.

I commit di oggi sono separati e ciascuno si annulla da solo:

| Commit | Contenuto |
|---|---|
| `c675b30` | homepage e crediti |
| `173ffe6` | catalogo e progetti su misura |
| `66d1bbd` | dettatura |
| `9c2ce1d` | interruttore dell'analisi |
| `07f8f0d` | moduli |
| successivi | documenti e nota del preventivatore |

Tabella completa in `docs/GO_NO_GO_LANCIO_LIMITATO.md` §6 e in `docs/ROLLBACK.md`.

## 19. Disponibile al lancio

**Attivo:**
- homepage, servizi e percorsi;
- preventivatore con prezzi calcolati dal server;
- richieste di preventivo, contatto, consulenza, promozione e progetto su misura;
- Kalamos nel browser;
- email transazionali;
- pagina «Crediti e licenze»;
- pagina «Proemios Studio — in arrivo» (solo raccolta di interesse);
- area di Edgar con Ernesto senza AI.

**Spento:**
- pagamento online;
- accettazione online delle proposte;
- caricamento dei manoscritti e analisi automatica;
- AI editoriale;
- Ernesto con AI;
- dettatura.

HubSpot è attivo solo se collegato.

## 20. Verdetto

**GO CON LIMITI**, a tre condizioni, tutte esterne al codice:
1. l'anteprima di questi commit passa il collaudo F01–F34 e le verifiche in sola lettura di HubSpot ed email (servono un accesso valido all'anteprima, oppure le esegui tu);
2. Edgar è invitato in produzione con la verifica in due passaggi;
3. decidi se HubSpot deve esserci dal primo giorno.

Fino ad allora la messa in linea resta **NO-GO**. Merge e pubblicazione solo con la tua autorizzazione finale.
