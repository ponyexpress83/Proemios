# Proemios: audit e baseline del master prompt (20 dicembre 2026)

Branch `claude/proemios-complete-v1-w78xtx` (PR 35, bozza). Non è stato fatto nessun merge, nessuna migrazione su dati reali, nessun pagamento, fattura o email reale. Prezzi e `DEPOSIT_RATE` non sono cambiati.

Legenda: **scritto** (nel codice) · **configurato** (variabili presenti) · **funzionante** (provato in un ambiente) · **verificato e2e** (provato dall'inizio alla fine con il servizio reale o in sandbox).

## 1. Baseline (prima delle modifiche di questo commit)

| Controllo | Esito |
|---|---|
| `npx tsc --noEmit` | pulito |
| `npm run lint` | 0 errori nel progetto, 4 avvisi (variabili inutilizzate in `components/preventivo/*`, un'espressione in `components/editorial/landing-sections.tsx`). Gli errori che `eslint .` mostra in locale vengono solo da `.claude/skills/` installate nella sessione: la cartella è esclusa da git e non entra nella CI |
| `npx vitest run` | 334/334, compresi i test di integrazione su PGlite |
| `npm run build` | riuscita |
| Collaudo nel browser `scripts/collaudo-sito.mjs` (build di produzione in locale, Postgres di prova, posta su cartella) | 34 PASS · 0 FAIL · 2 NOT TESTED (F35 pagamento, F36 HubSpot: coperti solo da test con servizi **simulati**) |
| Navigazione di tutte le pagine pubbliche raggiungibili dai link (54 indirizzi, 1440 e 390 px) | tutte 200, nessun errore JavaScript o di idratazione, nessuna richiesta fallita, nessuno scorrimento orizzontale, un solo `h1` per pagina, `noindex` voluto finché `PROEMIOS_PRODUCTION_READY` non è attivo |
| `npm audit --omit=dev` | 6 vulnerabilità (5 alte, 1 media): vedi P1-3 |

## 2. Cosa c'è e in che stato

| Area | Stato |
|---|---|
| Sito pubblico, homepage D, servizi, percorsi, preventivatore, Kalamos, contatti, guide | scritto · funzionante in locale · collaudato nel browser (F01–F27) |
| Registrazione, verifica email, accesso, recupero password, uscita, ruoli | scritto · funzionante in locale con posta di prova (F28–F33) · **sull'anteprima Vercel mostra «in attivazione»** perché mancano le variabili |
| Pagamento acconto (Stripe), webhook, progetto, fattura (Fatture in Cloud) | scritto · verificato solo con eventi firmati **simulati** · mai provato in sandbox Stripe |
| Email (Resend) | scritto · funzionante solo su cartella di prova · dominio da verificare |
| HubSpot | scritto · verificato con HubSpot **simulato** |
| File (Vercel Blob) | scritto · funzionante su cartella locale |
| AI editoriale e analisi AI | scritto, spento per scelta (`EDITORIAL_AI_ENABLED`, `ANALYSIS_ENABLED`) |
| PayPal | non esiste un'integrazione diretta: da non pubblicizzare |
| Server MCP | scritto, sola lettura, dietro `MCP_ENABLED` |

Dettaglio delle integrazioni e dei passi esterni in `docs/RELEASE_REPORT_LANCIO.md` §5.

## 3. Problemi, per priorità

### P0, bloccano il lancio commerciale

1. **Anteprima senza ambiente di prova.** Accessi, email, pagamenti e HubSpot non funzionano sull'anteprima: mancano `DATABASE_URL` (ramo Neon di prova), `BETTER_AUTH_SECRET`, chiavi Stripe **test** e segreto del webhook, `RESEND_API_KEY`. Dalla sessione l'anteprima non è raggiungibile (il proxy blocca `*.vercel.app`). Serve un'azione del titolare.
2. **Percorso pagato mai provato in sandbox.** Preventivo → proposta → acconto → webhook → progetto → area autore è verificato solo con Stripe simulato. Non si può dichiarare funzionante.

### P1, commerciali, operativi o di sicurezza

1. **Homepage troppo lunga:** 11.420 px su desktop, 15.161 px su telefono (390). Il master prompt chiede di ridurla senza perdere informazioni.
2. **Pagine servizio sullo stesso schema:** le sette pagine hanno la stessa struttura e quasi la stessa altezza (2.880–3.730 px). Manca l'elemento distintivo per servizio (esempi di correzioni, livelli di editing, formati di copertina, passi della pubblicazione, canali di promozione senza risultati garantiti).
3. **Dipendenze vulnerabili:** `postcss` dentro `next` (alta), `zod` < 4.6.6 (consumo di memoria con collezioni molto grandi, alta), catena `@vercel/blob` → `@vercel/oidc` → `@vercel/cli-config` → `zod` (alta), `next` (media). Le correzioni proposte da npm sono aggiornamenti maggiori (`next` 16, `zod` 4): vanno fatti in un passo dedicato con build e collaudo completi, non insieme al redesign. **Risolto il 20 dicembre** senza salti di versione di Next: zod 4.6.7, Next 15.5.31 con postcss 8.5.25 e `overrides` per la catena di Blob; `npm audit --omit=dev` a 0.
4. **Percorsi mancanti** rispetto al master prompt: «Ho scritto con supporto AI» e «Ho pubblicato ma non vendo» non hanno una pagina (per il secondo esiste solo la richiesta di promozione `/contatti?motivo=promozione`). Gli altri quattro bisogni sono coperti dai percorsi esistenti.
5. **Magazine:** «Guide e risorse» ha 3 guide pubblicate. Le 12 schede in `content/blog/` sono tracce da scrivere (`pubblicato: false`), giustamente nascoste. Mancano categorie, ricerca, autori e data nell'indice. Il master prompt parla di `proemios.it/blog`, ma il dominio è `proemios.io`: la rivista resta su `/blog` del dominio principale.
6. **Tipografia (risolto, vedi §4):** Bodoni Moda ha aste molto sottili; ai corpi piccoli e medi (titoli dei riquadri, sottotitoli, numeri dei passi) si legge peggio, soprattutto su schermi chiari. Confronto in §4.

### P2, usabilità

1. ~~Preventivatore: la prima domanda era sotto la piega su desktop~~ **Risolto in questo commit:** l'apertura ha un titolo su una riga e margini ridotti; a 1440×900 «Che tipo di libro vuoi realizzare?» sta a 793 px (prima sotto i 900).
2. ~~Riquadro del prezzo troppo stretto con un solo servizio~~ **Risolto:** con un pacchetto il riquadro prende tutta la larghezza utile (con due, due colonne); prima era un terzo della colonna e le etichette andavano a capo.
3. ~~La cifra grande era l'imponibile~~ **Risolto:** la cifra principale è il totale IVA inclusa, con l'etichetta; imponibile, IVA, acconto e saldo restano sotto. Gli importi non cambiano (caso di riferimento: 1.877,00 € imponibile, 2.289,94 € IVA inclusa, acconto 916,22 €, saldo 1.373,72 €).
4. ~~Il pulsante di caricamento di Kalamos e del preventivatore seguiva la lingua del browser («Choose file»)~~ **Risolto:** nuovo `InputFile` in `components/ui/campi.tsx` con «Scegli un file» / «Nessun file scelto»; l'input resta raggiungibile da tastiera e dai lettori di schermo. Il caricamento dell'analisi professionale era già in italiano.
5. Preventivatore su telefono: la prima domanda a scelta sta a 995 px (schermo di 844); in prima schermata c'è il riquadro «Raccontaci il tuo libro», che è già un modo di cominciare. Da rivedere con il passo sul preventivatore.
6. Nella colonna «La tua stima» la riga del servizio mostra l'imponibile accanto al totale IVA inclusa: da uniformare.
7. Area autore: il caricamento del manoscritto usa ancora il pulsante nativo; barra laterale nei toni della fase 3, non della D.
8. CLS intermittente su `/analisi-manoscritto` da telefono (arrivo del font).
9. Lighthouse telefono 80–83 su `/come-funziona` e `/chi-siamo` (LCP simulato 4,7 s, misurato 0,2 s): il titolo dell'apertura carica il corsivo di Source Serif (128 KB) prima di disegnarsi. C'era già prima della homepage corta (`/chi-siamo` non è stata toccata). Rimedio proposto: niente corsivo nell'apertura delle pagine interne, oppure precaricare il corsivo solo dove serve.

### P3, estetici o evolutivi

1. Avvisi di lint: da 4 a 1 (le variabili inutilizzate del preventivatore ora servono per il totale IVA inclusa); resta un'espressione senza effetto in `components/editorial/landing-sections.tsx`.
2. `depcheck` segnala `tailwindcss`, `postcss`, `prettier` come inutilizzati: falsi positivi (usati da configurazione). `playwright` non è in `package.json` ma gli script di collaudo lo usano dall'installazione di sistema: da dichiarare se il collaudo entra nella CI.

## 4. Tipografia: confronto

Schermate: `docs/audit-master/tipografia-confronto.jpg` (homepage, editing e preventivatore a 1440; homepage a 390). Prova fatta solo nel browser sostituendo `--ds-serif` e `--ds-sans`: il sito non è cambiato.

| | Attuale | Prova 1 | Prova 2 |
|---|---|---|---|
| Titoli e testo editoriale | Bodoni Moda | Source Serif 4 (con dimensione ottica) | Literata |
| Interfaccia | Schibsted Grotesk | Manrope | Manrope |
| Lettura | contrasto forte, aste sottili: elegante nei titoli grandi, debole sotto i 24 px | aste più piene, si legge bene anche nei sottotitoli e nel preventivatore | più libresca e calda, corsivo molto marcato |
| Carattere | il più «da copertina» | il più sobrio e da studio editoriale | il più vicino alla pagina stampata |

Proposta: **Source Serif 4 per titoli e testo, Manrope per interfaccia, preventivatore e dashboard**, con Bodoni Moda solo per il logotipo e per pochi titoli molto grandi (apertura della homepage). Corsivo solo nelle citazioni e nelle parole evidenziate, non nei titoli funzionali. Entrambi i caratteri sono liberi (SIL OFL) e verrebbero ospitati in `public/fonts/brand/` come gli attuali, senza servizi esterni. **Approvata e applicata il 20 dicembre 2026** (`app/editorial.css`, `app/arte.css`, `app/layout.tsx`; Schibsted Grotesk rimosso). Verifica dopo il cambio: collaudo 34 PASS · 0 FAIL, axe senza violazioni su 6 pagine, Lighthouse telefono `/` 96, `/preventivo` 98, `/analisi-manoscritto` 98, accessibilità 100.

## 5. Kalamos: cosa si calcola davvero

Dal browser (`lib/local-stats.ts`, `lib/metrics.ts`): parole, frasi, lettere, parole per frase, indice Gulpease, pagine stimate, quota di frasi oltre 35 parole, frase più lunga, varietà lessicale, parole ripetute (con frequenza per mille), avverbi in «-mente» per mille, quota di dialogo. **Non** si calcolano oggi: distribuzione completa della lunghezza delle frasi, frequenza di tutte le parole. Si possono aggiungere con le stesse regole deterministiche; nessun indicatore va mostrato prima di essere calcolato.

## 6. Cosa resta del master prompt, in ordine proposto

1. Tipografia approvata → applicazione su token e scala (H1–H3, sottotitoli, testo, etichette, pulsanti, prezzi, stati).
2. ~~Homepage più corta~~ fatta: vedi §7.
3. Pagine servizio differenziate (da fare); ~~due percorsi mancanti~~ aggiunti (§7).
4. Preventivatore: telefono, colonna di riepilogo, tre esiti distinti (simulazione, «Richiedi il preventivo definitivo», acquisto diretto).
5. Kalamos: risultati visivi e richiesta del report separata dai consensi.
6. Magazine: indice con categorie, ricerca e autori; nessun articolo o autore inventato.
7. Area autore: verifica delle voci del §23 (testo del prompt interrotto a «Non trasformarla in un CRM complesso dal punto di vista»).
8. ~~Aggiornamenti di sicurezza (`next`, `zod`, `@vercel/blob`) in un passo a sé~~ fatti in un commit separato: `npm audit --omit=dev` a 0 (dettaglio in `docs/SECURITY_PRIVACY.md`, «Dipendenze»).

## 7. Homepage più corta (Sprint A, 20 dicembre 2026)

Approvata dal titolare («procedi con la homepage più corta, mantenendo la direzione artistica e i caratteri approvati»). Stessa direzione D, stessi caratteri, stessi colori; cambia la gerarchia.

**Altezze** (Chromium, `scrollHeight`, intestazione e piè di pagina inclusi):

| | Prima | Dopo | Differenza |
|---|---|---|---|
| Desktop 1440 | 11.395 px | 7.858 px | −31% |
| Telefono 390 | 15.044 px | 10.518 px | −30% |

Schermate a pagina intera: `docs/audit-master/home-desktop-prima.jpg`, `home-desktop-dopo.jpg`, `home-telefono-prima.jpg`, `home-telefono-dopo.jpg` (catturate con movimento ridotto, così i titoli che salgono allo scorrimento sono già al loro posto).

**Ordine nuovo:** apertura (Calcola il preventivo · Analizza il tuo testo) → 01 Da dove parti? (sei bisogni) → 02 sette servizi → 03 correzione o editing (confronto conservato) → 04 preventivo in breve → 05 Kalamos → 06 come lavoriamo, con le consulenze → 07 guide → chiusura.

**Mappa di ciò che è cambiato**

| Prima | Dopo |
|---|---|
| Tre percorsi con foto (Ho già scritto · Voglio scrivere · Un solo servizio) | Sei bisogni in un indice senza foto: ho già scritto, manoscritto da migliorare, idea da sviluppare, **scritto con il supporto dell'AI** (nuovo), voglio pubblicare, **ho pubblicato ma non vendo** (nuovo). «Un solo servizio» è ora l'ottava casella dei servizi (`/preventivo?singolo=1`) |
| Sette servizi con la copertina illustrativa | Sette servizi in griglia compatta, senza immagine; sul telefono due colonne di soli titoli |
| Preventivo con i cinque fattori di prezzo | Preventivo in breve senza l'elenco dei fattori (restano nel preventivatore e nelle domande frequenti) |
| Metodo con l'area autore esplorabile | Metodo con fasi e garanzie; **area autore esplorabile spostata in `/come-funziona`** (sostituisce lì l'immagine statica) |
| Consulenze in una sezione con foto | Consulenze in una riga dentro il metodo (`id="consulenze"`, tre link invariati) |
| Domande frequenti (15) | **Spostate in `/come-funziona`**, unite alle tre del metodo, con dati strutturati `FAQPage` |
| — | Nuovo blocco «Guide per chi scrive»: solo le tre guide pubblicate, nessuna bozza |
| Telefono: demo delle misure di Kalamos | Nascosta sul telefono; restano i tre passi e il pulsante |

Nessuna URL è cambiata; i link interni verso `/come-funziona`, `/percorsi`, `/servizi`, `/blog` sono nella pagina.

**Due percorsi nuovi** (`lib/editorial-content.ts`): `/percorsi/scritto-con-ai` porta al preventivatore con «finito, da revisionare» e una nota di contesto per il team; nessuna promessa sui rilevatori, nessuna «umanizzazione», invito a verificare le regole della piattaforma (per esempio la dichiarazione dei contenuti AI su Amazon KDP). `/percorsi/libro-pubblicato` porta a `/contatti?motivo=promozione`, perché la promozione non ha un prezzo a listino; budget pubblicitario separato, nessuna vendita garantita.

**Percorso più breve:** preventivo e analisi sono i due pulsanti dell'apertura, a un clic dalla homepage (e ripetuti nella chiusura e nella barra del telefono).

**Verifiche** (locale, server di produzione `next start`): collaudo del sito 34 PASS · 0 FAIL · 2 NOT TESTED (F08 ora copre sette percorsi; F09 e F12 provano domande e area autore su `/come-funziona`); axe senza violazioni su `/` a 390, 768 e 1440, `/come-funziona`, i due percorsi nuovi; Lighthouse telefono `/` 97 prestazioni, 100 accessibilità (LCP 2,5 s, CLS 0); `/come-funziona` 81/99 (vedi P2.9, problema preesistente); vitest 334/334 (due test aggiornati: ordine delle sezioni e numero dei percorsi). Scritto nel codice e verificato in locale; **non ancora visto sull'anteprima Vercel** né in produzione.

**Non fatto in questo passo:** pagine servizio differenziate, area team con i caratteri nuovi, preventivatore su telefono, problema del corsivo (P2.9).

## 8. Area team e area autore con i caratteri nuovi (20 dicembre 2026)

Prova in locale (`next start`, database locale, account di prova: titolare con verifica in due passaggi, autrice «Giulia Prova» con un progetto di prova). Ogni voce del menu aperta a 1440 e a 390, con registro degli errori del browser e controllo degli sbordi orizzontali.

| | Voci | Esito |
|---|---|---|
| Area team (titolare, tutti i permessi) | 22 | 22 ok a 1440 e a 390, nessun errore, nessuno sbordo, dopo la correzione qui sotto |
| Area autore | 6 | 6 ok a 1440 e a 390 (sul telefono dal pulsante Menu); nessun testo interno (costi AI, prompt, note del team) visibile |

Caratteri: titoli in Source Serif 4, interfaccia e pulsanti in Manrope, logotipo in Bodoni Moda; nessun titolo in corsivo. A corpo molto grande (per esempio «Oggi» nell'area team) Source Serif 4 usa la sua dimensione ottica «display», più contrastata: è il comportamento previsto del carattere, non un ritorno del Bodoni.

**Corretto:**
- «Cabina di regia» andava in errore («Cannot read properties of undefined») quando non c'erano ancora progetti con un preventivo: il server non mandava l'elenco dei margini per servizio. Ora lo manda vuoto (`lib/platform/admin-dashboard.ts`). Non dipendeva dall'aggiornamento di zod: è un caso che i test non coprivano perché partono già con un progetto.
- Telefono, area team: «Esci» stava più in basso di «Sicurezza e sessioni» e «Assistenza» (pulsante centrato, link allineati in alto). Ora le tre voci sono allineate (`app/platform.css`).

**Da fare:** sul telefono le schede dell'area team scorrono in orizzontale senza un segno che ce ne sono altre («Studio» resta tagliata sul bordo); la scheda «Accettate senza acconto» va a capo e sposta il numero. Non provati: ruoli diversi dal titolare in questo giro (i permessi per ruolo sono coperti dai test di integrazione).

## 9. Prompt 01 completato: pagine servizio, area team, collaudo (21 dicembre 2026)

**Stato iniziale verificato:** HEAD 1493c8d, PR 35 in bozza, senza conflitti, CI verde. La homepage più corta (§7) e le correzioni dell'area team (§8) erano già fatte: non sono state rifatte.

**Pagine servizio differenziate** (`lib/editorial-content.ts`, `ServicePage` in `components/editorial/internal-pages.tsx`). Ognuna delle sette pagine (bozze, editing, ghostwriting, impaginazione, copertina, pubblicazione, promozione) ha ora sezioni sue:
- per chi è;
- il problema che risolve;
- cosa comprende e cosa non comprende;
- quattro fasi;
- cosa puoi aspettarti, senza promesse di vendita;
- servizi aggiuntivi: solo nomi già presenti nel catalogo `service-catalog` o nel preventivatore, nessun prezzo, «su preventivo» dove manca la tariffa;
- il metodo;
- la preferenza sull'AI, con le stesse tre scelte del preventivatore. «Solo lavorazione umana» blocca le lavorazioni AI (`humanOnlyProject`).

Le pagine non promettono nulla sui rilevatori di AI e non parlano di umanizzazione. La promozione separa il budget pubblicitario (Amazon Ads, social) dal compenso di gestione. Il pulsante preseleziona il servizio (`/preventivo?servizio=…`; la promozione va a `/contatti?motivo=promozione`). Due test nuovi controllano campi, servizi aggiuntivi e parole vietate.

**Area team sul telefono** (`app/platform.css`):
- le schede scorrevoli mostrano un'ombra solo sul lato dove ce ne sono altre (CSS, senza script);
- le cifre dei riquadri restano allineate anche quando un'etichetta va su due righe.

Un primo tentativo con un bordo sfumato copriva la scheda attiva: sostituito.

**Verifiche** (locale, `next start`, database locale):

| Prova | Esito |
|---|---|
| 36 pagine pubbliche × 360, 390, 768, 1024, 1440, 1920 | nessuno sbordo orizzontale, nessun errore JavaScript, nessuna risposta 4xx/5xx; 59 link interni tutti raggiungibili |
| Collaudo del sito F01–F36 | 34 PASS · 0 FAIL · 2 NOT TESTED (F35 pagamento e F36 HubSpot: servono le chiavi di test) |
| axe | nessuna violazione sulle sette pagine servizio e su `/` a 360 e 1920 |
| Lighthouse telefono | `/servizi/editing` 97/100 (LCP 1,2 s), `/servizi/promozione` 87/100 (LCP 3,9 s: corsivo dell'apertura, P2.9) |
| Area team, 22 voci a 1440 e 390 | ok dopo le modifiche |
| vitest | 336/336 |
| tsc | pulito |
| eslint su app, components, lib, tests, scripts | 1 avviso preesistente |
| Altezze homepage | 1920: 7.978 px; 360: 10.909 px |

Un solo messaggio nella console, solo in locale: su `/aiuto` a 768 px il server rimanda a `localhost` mentre la prova gira su `127.0.0.1`. È la configurazione locale, non il sito.

Schermate: `docs/audit-master/servizio-editing-desktop.jpg`, `servizio-promozione-telefono.jpg`, `team-schede-telefono.png`.

**SEO:** nessun URL cambiato. I contenuti tolti dalla homepage nel §7 (domande frequenti, area autore) vivono in `/come-funziona` con i loro dati strutturati FAQ. Le pagine servizio mantengono canonical, dati strutturati del servizio (senza prezzo) e breadcrumb.

**Fuori scope, con motivo:**
- preventivatore sul telefono (prima domanda sotto la piega) ed esiti distinti simulazione / preventivo definitivo / acquisto: sono del Prompt 05;
- indice del Magazine: Prompt 10;
- corsivo nelle aperture interne (P2.9): problema di prestazioni preesistente.

Nessuna regressione nel preventivatore: F01–F07 e la griglia del singolo servizio sono passati.

**Vulnerabilità:** `npm audit --omit=dev` dà 0 avvisi. L'audit completo dà 7 avvisi, solo negli strumenti di sviluppo (Vitest 5, drizzle-kit). Restano nel Prompt 02; nessun P0 runtime.

Scritto nel codice e verificato in locale; **non ancora visto sull'anteprima Vercel**, produzione invariata.

## 10. Prompt 05: preventivatore, lead e HubSpot (21 dicembre 2026)

**Esito: PRONTO CON LIMITAZIONI DOCUMENTATE.**

Prima: unità (parole, battute, cartelle da 1.800, pagine), servizi aggiuntivi dal catalogo, IVA dalla regola fiscale, acconto e saldo, percorso con o senza colloquio, lavorazione con o senza AI e «solo lavorazione umana», mappatura HubSpot (`docs/PROEMIOS_HUBSPOT.md`), outbox Resend e matrice delle integrazioni (`docs/RELEASE_STATUS.md`) erano già nel codice. Non li ho rifatti.

Modifiche:
- **Caso di riferimento bloccato da un test** (`tests/quote-summary.test.ts`): 80.000 parole, solo editing, prioritaria. Risultato: imponibile 1.877,00 €, IVA 412,94 €, totale 2.289,94 €, acconto 916,22 €, saldo 1.373,72 €. Il test usa le stesse funzioni della pagina (`computeQuote`, `withVat`, policy IVA predefinita). Prezzi e `DEPOSIT_RATE` non sono cambiati.
- **La prima domanda si vede subito.** Su telefono (390 px) e su desktop (1440 px) «Che tipo di libro vuoi realizzare?» sta sopra la piega. Il riquadro della dettatura ora viene dopo la domanda, come alternativa («Preferisci raccontarlo?»). Schermata: `docs/audit-master/preventivo-prima-domanda-telefono.png`.
- **I tre esiti hanno un nome.** Sono «Simulazione · stima anonima» (riquadro laterale prima dei contatti), «Stima indicativa · il preventivo definitivo arriva dopo la verifica» e «Acquisto diretto · proposta acquistabile». La scheda del percorso resta com'è: senza videocall, colloquio, conferma dall'area.

Prove:

| Prova | Esito |
|---|---|
| vitest | 343/343 PASS |
| tsc | PASS |
| eslint sui file toccati | PASS |
| Collaudo F01–F36 | 34 PASS, 0 FAIL, F35 e F36 NOT TESTED |
| axe su /preventivo a 390 e 1440 px | 0 violazioni |

| Integrazione | Stato |
|---|---|
| HubSpot reale | **BLOCKED**: nessun token del portale in questo ambiente; solo test con HubSpot simulato |
| Resend reale | **BLOCKED**: dominio e chiave da configurare (decisione aperta) |
| Tracciamento | eventi senza dati personali, già verificati nei test esistenti; nessun nuovo evento |

Rollback: revert del commit «Prompt 05». Scritto nel codice e verificato in locale; non ancora visto sull'anteprima; produzione invariata.

## 11. Prompt 06: area autore, contratti, Stripe, fatture, ordine (21 dicembre 2026)

**Esito: PRONTO CON LIMITAZIONI DOCUMENTATE.** Il percorso esisteva già ed è coperto da test di integrazione: non l'ho riscritto.

| Requisito | Dove | Prova (test di integrazione, provider simulati) |
|---|---|---|
| Ruolo privilegiato non selezionabile alla registrazione, identità non verificate fuori | `lib/auth.ts` | «signup cannot select a staff role…» PASS |
| Verifica email, recupero accesso, revoca della sessione | Better Auth | «verifies email…», «revocation invalidates…» PASS |
| Isolamento fra autori e fra venditori | `lib/platform/access.ts` | «persists separate projects…», «seller … cannot see another seller's data» PASS |
| Proposta versionata, scadenza, accettazione prima del pagamento | `acceptQuote`, `contracts.ts` | «requires economic conditions, versions acceptance…» PASS |
| Prezzi dal browser rifiutati | `payments.ts` | «rejects browser prices…» PASS |
| Webhook firmato, eventi doppi, pagamento asincrono | `app/api/webhooks/stripe` | «requires a valid Stripe signature…», «processes duplicate events only once» PASS |
| Modalità, ordine, importo o account non corrispondenti | `payments.ts` | «rejects mismatched mode, order, amount…» PASS |
| Pagamento verificato dopo scadenza o fallimento, un solo progetto | `payments.ts` | «keeps a verified payment… opens one project only» PASS |
| Rimborsi fuori ordine, quattro occhi | `payments.ts` | «retains out-of-order refunds…», «four eyes» PASS |
| Recesso entro 14 giorni | `contractWithdraw` | «lets a consumer withdraw online…» PASS |
| Fattura dopo l'incasso, nessun doppione, PDF solo al titolare | `lib/platform/invoices` | «queues the invoice with the payment…» PASS |
| Rate entro la regola, oltre serve approvazione | `schedule.ts` | «grants company installments within the rule…» PASS |

**Modifica:** la registrazione dichiara le due accettazioni come distinte. I termini di utilizzo si accettano alla registrazione, le condizioni di vendita con la scheda d'ordine prima di ogni acquisto (`components/platform/auth-form.tsx`). Il registro versionato di entrambe le accettazioni appartiene al 06B.

| Integrazione | Stato |
|---|---|
| Stripe in modalità test | **BLOCKED**: nessuna chiave di test in questo ambiente. Il webhook è provato con la firma vera di Stripe su un segreto sintetico e con il provider simulato |
| Fatture in Cloud sandbox | **BLOCKED**: simulato; nessuna fattura reale. Le regole fiscali vanno validate dal commercialista |
| HubSpot | **BLOCKED** (vedi §10) |

**Decisioni legali che bloccano funzioni (non le risolve il codice):**
- testi di condizioni generali, termini e informativa approvati da un legale;
- applicabilità della legge 132/2025 art. 13 e dell'AI Act alle prestazioni;
- clausole sul diritto d'autore;
- recesso per servizi personalizzati iniziati.

Fino ad allora niente checkout reale (gate P0 del 06B).

Rollback: revert del commit «Prompt 06». Produzione invariata.

## 12. Prompt 06B: contratti, registro legale, fascicolo, comunicazioni (21 dicembre 2026)

**Esito: PRONTO CON LIMITAZIONI DOCUMENTATE.** Il nucleo è chiuso prima del motore AI (07), come richiesto. Il dettaglio di cosa è fatto e cosa no è in `docs/ROADMAP_06B_CONTRATTI.md` («Stato»).

Modifiche:
- **Registro dei documenti legali** (`lib/legal/registry.ts`): pubblicati e bozze, versione, lingua, regime. Solo i pubblicati diventano vincolanti. Un test con l'impronta di ogni versione pubblicata impedisce di cambiare un testo senza versione nuova.
- **Due accettazioni distinte, con prova.** Alla registrazione si salvano termini e informativa presentata, con versione e impronta. All'acquisto si salvano le condizioni con il contratto, nella stessa transazione. Tabella `platform_legal_acceptances`, migrazione additiva `0018`.
- **Modalità AI nel contratto.** La scelta del preventivo (senza AI generativa, con AI e revisione, nessuna preferenza) entra nella scheda d'ordine e nel PDF, con un testo che non promette «100% umano». Il motore AI la legge dal contratto.
- **Fascicolo del progetto.** Parte compilato dal preventivo e mostra i dati del contratto in sola lettura. Ogni salvataggio è una versione con blocco ottimistico, e l'indice unico impedisce le sovrascritture. Stati: in compilazione, inviato, chiarimento richiesto, approvato, modificato. Approva solo chi ha `project.assign` (Alberto, amministratore, titolare), non l'autore né l'editor. Stesso componente nell'area autore e nello spazio del team.
- **Gate prima del 07:** nessuna lavorazione AI senza fascicolo approvato. Una modifica dopo l'approvazione la ferma di nuovo.
- **Email di progetto neutre** («Hai un nuovo aggiornamento sul tuo progetto…»), senza titoli, file o contenuti. La chiave dell'evento sostituisce l'ora, quindi niente email doppie.
- **Bozze legali** in `docs/legale/`: condizioni generali B2C/B2B, condizioni per categoria, incarico e ordine di modifica, termini di utilizzo, riservatezza dei manoscritti, metodologia e AI, recesso con modulo tipo, reclami, tabella delle decisioni legali. Tutte BOZZA, con `[DA COMPLETARE]` dove manca un dato. Nessun dato inventato e nessun link alla piattaforma ODR.

Prove:

| Prova | Esito |
|---|---|
| vitest | 347/347 PASS; nuovo test di integrazione su accettazioni, modalità AI, fascicolo e gate |
| tsc, eslint | PASS |
| build | PASS |
| Collaudo F01–F36 | 34 PASS, 0 FAIL, 2 NOT TESTED |
| Navigatore | fascicolo visibile e senza errori nell'area autore (390 px) e nello spazio del team (1440 px) |
| Schermate | `docs/audit-master/brief-autore-telefono.png`, `brief-team-desktop.png` |

Nella vista del team resta un 404 preesistente: il pannello del passaggio chiama `crm/handoffs` su un progetto senza preventivo. Non dipende da questa modifica.

**Test §11 del 06B:**

| Punto | Esito | Note |
|---|---|---|
| 1 | PASS | proposta, versione esatta, scadenza: test esistenti più il nuovo |
| 2 | PASS per il recesso online | calcolo proporzionale: NOT IMPLEMENTED, decide una persona |
| 3 | PASS con Stripe simulato | Stripe test reale BLOCKED |
| 4 | PASS | fascicolo dal preventivo, conflitti, chiarimento, approvazione, modifica dopo approvazione. Commenti per sezione e addendum: NOT IMPLEMENTED |
| 5 | PASS per l'email neutra e i messaggi interni invisibili | bounce: NOT IMPLEMENTED |
| 6 | PASS | gate AI su contratto e fascicolo |
| 7 | PASS per l'isolamento fra progetti | due tenant: NOT IMPLEMENTED per ADR |
| 8 | NOT TESTED | CMP prima e dopo il consenso |

**Gate legale P0 invariato:** niente checkout reale né manoscritti reali prima dell'approvazione delle bozze.

Rollback: revert del commit «Prompt 06B». La migrazione `0018` aggiunge solo due tabelle e non tocca quelle esistenti.

## 13. Prompt 07: motore editoriale AI (21 dicembre 2026)

**Esito: PRONTO CON LIMITAZIONI DOCUMENTATE.** Il motore esisteva già, con coda, porzioni, checkpoint, budget e costi, ed è coperto dai test di integrazione con trasporto simulato. Ho aggiunto tre cose:
- la versione dei prompt bloccata da un test;
- la prova di prompt injection sul motore editoriale;
- un benchmark sintetico con funzione di punteggio.

Dettaglio, gate e blocchi in `docs/AI_ENGINE_07.md`.

Prove: vitest 352/352 PASS (5 nuovi), tsc PASS. Benchmark reale e verifica delle condizioni del fornitore: **BLOCKED** (nessuna chiave, nessun budget autorizzato, nessuna verifica documentale fatta). Nessun costo API sostenuto. Rollback: revert del commit «Prompt 07».

## 14. Prompt 08: Studio e cruscotto di Alberto (21 dicembre 2026)

**Esito: PRONTO CON LIMITAZIONI DOCUMENTATE.** Studio, cruscotto di produzione, coda AI, revisioni, controllo qualità e consegna esistevano già e sono coperti dai test di integrazione (`tests/studio.integration.test.ts`, 28 test). Ho aggiunto i due stati che chiedeva il 06B §8.

| Richiesta | Stato | Dove |
|---|---|---|
| Stati operativi autorevoli | scritto · verificato | `OPS_STATUSES` e `TRANSITIONS` in `lib/platform/crm-handoff.ts`: materiali mancanti → da assegnare → assegnato → in lavorazione → controllo qualità → revisione del cliente → concluso. Ogni passaggio è controllato dal server (materiali presenti, incasso, responsabile QA diverso da chi ha lavorato) |
| Stati delle lavorazioni AI | scritto · verificato | `ai_jobs.status` (in coda, in corso, da rivedere, in pausa, bloccata, fallita) |
| **Fascicolo da validare** (nuovo) | scritto · verificato | sezione `briefToValidate`: ultima versione del fascicolo inviata o modificata dopo l'approvazione |
| **Attesa del termine di recesso** (nuovo) | scritto · verificato | sezione `withdrawalWait`: consumatore, nessun avvio anticipato richiesto, termine non scaduto, nessun recesso chiesto |
| Cruscotto: nuovi ordini, coda AI, errori, revisioni, assegnazioni, scadenze, carico | scritto · verificato | `productionDashboard` in `lib/platform/documents/production.ts`, vista Produzione |
| Permessi per persona | scritto · verificato | chi ha solo progetti assegnati vede solo quelli; autore e venditore ricevono 404 |
| Revisione delle proposte, revisioni DOCX | scritto · verificato | inserimenti e cancellazioni scritti come revisioni native (`w:ins`, `w:del`) sull'originale. **Verificato fuori dai test:** pandoc e LibreOffice 7 aprono il file esportato e mostrano 4 inserimenti e 4 cancellazioni come revisioni da accettare o rifiutare. **Microsoft Word non è stato provato** |
| Registro delle decisioni | scritto · verificato | ogni accetta, modifica o rifiuta crea una revisione nuova con blocco ottimistico, nel registro `audit` |
| Gate finale lato server | scritto · verificato | l'AI non approva niente: le proposte diventano testo solo per decisione di una persona. La versione finale va consegnata solo dopo il controllo qualità e, se la regola lo chiede, dopo il saldo |
| Consegna sicura nell'area autore | scritto · verificato | versione immutabile con DOCX e PDF. Il cliente vede solo il testo approvato |
| Percorso dall'ordine alla consegna | verificato in integrazione | in sequenza: contratto, incasso simulato, fascicolo, lavorazione AI con trasporto simulato, revisione, controllo qualità, consegna |

Prove:
- `studio.integration` 28/28 PASS;
- tsc e eslint PASS sui file toccati; build PASS;
- vista Produzione in locale a 1440: 0 errori di rete o console (schermata `docs/audit-master/produzione-team-desktop.png`).

Lavorazione AI reale e Word reale: **BLOCKED** (manca la chiave del fornitore; Word non è disponibile qui).

Decisione per Valerio: durante il termine di recesso, senza avvio anticipato richiesto, oggi il progetto è **segnalato** ad Alberto ma **non bloccato**. Bloccare le lavorazioni in quel periodo è una scelta legale e commerciale, da prendere con il legale.

Rollback: revert del commit «Prompt 08».

## 15. Prompt 09: collaudo globale e launch gates (21 dicembre 2026)

**Esito: NO-GO per il lancio completo; GO possibile solo per un lancio limitato «richieste e preventivi», previa autorizzazione di Valerio.**

Matrice, prove, gate 1–8, proposta di lancio limitato, decisioni e piano di rilascio in `docs/GO_NO_GO_09.md`.

Prove:
- vitest 352/352;
- collaudo nel browser 34 PASS / 0 FAIL / 2 NOT TESTED (pagamento, HubSpot);
- axe su 27 pagine e 6 larghezze: corretti 3 difetti (contrasto nelle pagine legali, etichetta su fondo scuro, elenco numerato);
- Lighthouse: accessibilità 100, CLS 0, LCP al telefono 4,4–4,9 s con rete lenta simulata;
- `npm audit`: 0 vulnerabilità;
- nessun segreto nel repository;
- backup e ripristino sintetico in locale riuscito.

Corretto anche un test CRM che falliva a caso in CI: cercava «333», cifre che un id casuale può contenere.

Rollback: revert dei commit «Prompt 09».

## 16. Prompt 10: Magazine, SEO e contenuti (21 dicembre 2026)

**Esito: PRONTO CON LIMITAZIONI DOCUMENTATE.**

I due sistemi di contenuti (3 guide nel codice e 12 tracce MDX, con un indirizzo in conflitto) ora sono uno solo: `content/blog/*.mdx`.
- **Stati:** bozza, revisione, pubblicato. Solo i pubblicati con data diventano pagine; bozze e revisioni rispondono 404.
- **Elenco:** ricerca, filtro per categoria e paginazione.
- **Pagina della guida:** date reali, minuti calcolati dal testo, link al servizio, guide correlate, dati strutturati `Article` e `BreadcrumbList`.
- **Altri usi:** homepage, sitemap, `llms.txt` e MCP leggono la stessa fonte.

Indirizzi e testi delle 3 guide pubblicate sono invariati. Nessuna traccia pubblicata, nessun contenuto nuovo messo online.

Inventario, flusso redazionale per Ilaria (PR e merge dell'amministratore), checklist, modello di brief, cluster, priorità, audit SEO e rischi in `docs/magazine/README.md`.

Prove:
- vitest con `tests/blog.test.ts`;
- nel browser: ricerca e filtro funzionano, 0 errori;
- axe: 0 violazioni.

Da decidere: protezione del ramo principale e ruolo di Ilaria su GitHub; ampliamento delle 3 guide brevi.

Rollback: revert del commit «Prompt 10».

## 17. Prompt 11: MCP, tracciamento, KPI e automazioni (21 dicembre 2026)

**Esito: PRONTO CON LIMITAZIONI DOCUMENTATE.**

Il server MCP non è stato rifatto: tre strumenti in sola lettura, spenti per impostazione, già coperti dai test.

Aggiunte:
- le consegne (`version_delivered`, `final_delivered`) nel funnel economico scritto dal server, senza testo;
- nel cruscotto, «Contatti al giorno (obiettivo 5–10)» e «Valore medio d'ordine». Quest'ultimo risulta «non disponibile» senza contratti.

Schema degli eventi, KPI, automazioni, matrice delle integrazioni e azioni da approvare in `docs/TRACKING_KPI_11.md`.

Documentazione ufficiale MCP e OpenAI: **BLOCKED**, gli host non sono consentiti dalla rete della sessione. Nessuna pubblicazione MCP, nessun Ads, nessuna campagna.

Prove: vitest, compresi i nuovi controlli in `studio.integration`.

Rollback: revert del commit «Prompt 11».

## 18. Prompt 12: SaaS B2B, white label, ProntoSito (21 dicembre 2026)

**Esito: BLOCCATO per l'implementazione; roadmap consegnata.**

Il prompt richiede un B2C stabile o un perimetro autorizzato, e oggi nessuno dei due c'è: il Prompt 09 dà NO-GO al lancio completo e il lancio limitato attende Valerio. Inoltre l'ADR 003 prevede che il secondo tenant entri con tutti gli strati insieme, non con una colonna.

Quindi:
- nessun codice multi-tenant;
- nessun tenant fittizio;
- nessun prodotto Stripe;
- nessun DNS toccato.

In `docs/ROADMAP_SAAS_B2B_12.md` ci sono:
- gli strati di separazione, con i test negativi richiesti;
- l'onboarding manuale;
- i tre modelli di servizio;
- i prezzi 99/249/499/999, **solo come ipotesi**;
- i crediti AI;
- le condizioni go/no-go per il secondo tenant;
- le fasi e la checklist dei contratti.

Rollback: revert del commit «Prompt 12» (solo documentazione).
