# Sicurezza e riservatezza

Data: 12/12/2026. La riservatezza dei manoscritti è un requisito del prodotto. Qui c'è cosa protegge il codice, cosa è verificato nei test e cosa resta da decidere o da far validare.

## Protezioni nel codice

| Rischio | Protezione | Verificato nei test |
|---|---|---|
| Accesso a risorse di altri | permessi controllati sul server per ogni progetto, file, preventivo, fattura; chi non ha diritto riceve 404 | sì |
| Furto di sessione | sessioni su database, revoca immediata, codice a due passaggi obbligatorio per il team | sì |
| Richieste da altri siti (CSRF) | controllo dell'origine sulle modifiche | sì |
| Modifica dei prezzi dal browser | prezzo ricalcolato sul server prima del checkout | sì |
| Pagamenti falsi | conferma solo da webhook Stripe con firma valida; eventi ripetuti ignorati | sì |
| File pericolosi | controllo del tipo reale, limiti sugli archivi DOCX, rifiuto dei contenuti attivi (macro, script, oggetti incorporati, collegamenti esterni), antivirus esterno, quarantena finché non è pulito | sì |
| Abuso delle API | limiti di frequenza su moduli pubblici, analisi, inviti, MCP | sì per moduli, analisi e inviti; il limite di MCP non ha un test dedicato |
| Istruzioni nascoste nel manoscritto | il testo è passato al modello solo come dato; il modello non ha strumenti e non decide prezzi | sì |
| SQL injection | query parametrizzate (Drizzle), mai composte con testo dell'utente; input validati con schemi rigidi | per costruzione; nessun test dedicato |
| XSS | contenuti dei moduli sempre trattati come testo; Content-Security-Policy restrittiva | sì |
| Segreti esposti | chiavi solo nelle variabili d'ambiente; diagnostica e log senza valori | sì |
| Doppia fatturazione | una fattura per incasso, con chiave di idempotenza | sì |
| Rimborsi non autorizzati | preparazione e autorizzazione da due persone diverse | sì |

Intestazioni di sicurezza: Content-Security-Policy, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`. Le aree private aggiungono `no-store` e `noindex`.

## Manoscritti

- Archivio privato: nessun file ha un indirizzo pubblico. Il download passa dal server, che controlla i permessi a ogni richiesta.
- Un editor vede i file solo dopo l'assegnazione al progetto. Finance, marketing e venditori non vedono i manoscritti.
- L'estratto usato dall'analisi e il report vengono cancellati dopo `MANUSCRIPT_RETENTION_DAYS` (verificato nei test).
- Nei log non entrano testi dei manoscritti né contenuti dei report.
- In HubSpot e negli strumenti pubblicitari non vanno testi, note interne o dati di pagamento.
- I manoscritti non sono usati per pubblicità né per addestrare modelli da parte di Proemios.

**Cosa non si può promettere da qui.** Cifratura a riposo, conservazione e uso dei dati dipendono dai fornitori (Neon, Vercel Blob, Anthropic, lo scanner). Vanno letti i loro termini e le impostazioni dell'account prima di scriverlo nell'informativa. Il sito non dichiara «nessuna conservazione» da parte dei fornitori.

## File caricati dai clienti

Ogni DOCX e PDF passa da tre controlli, nell'ordine.

1. **Tipo e struttura.** Il contenuto deve corrispondere all'estensione; gli archivi DOCX hanno limiti di dimensione e di numero di voci.
2. **Contenuti attivi** (`lib/platform/file-safety.ts`). Un manoscritto non ne ha bisogno, quindi il file viene rifiutato sempre, anche se l'antivirus lo considera pulito, quando contiene:
   - DOCX: macro, controlli ActiveX, oggetti incorporati, file eseguibili, modelli o immagini caricati da un indirizzo esterno. I link nel testo sono ammessi.
   - PDF: script, azioni che avviano programmi o inviano dati, file allegati, moduli attivi, protezione con password. Il controllo legge anche gli oggetti dentro i flussi compressi.
3. **Antivirus esterno**, se configurato (`FILE_SCANNER_URL`).

**Senza antivirus** ci sono due comportamenti:

| `UPLOAD_ALLOW_INSPECTED` | Cosa succede |
|---|---|
| 0 (predefinito) | si accettano solo file TXT |
| 1 | si accettano DOCX e PDF che superano il controllo dei contenuti attivi. Un PDF oltre 30 MB o che non si riesce a leggere per intero viene rifiutato |

**Limite da conoscere.** Il controllo dei contenuti attivi non è un antivirus: toglie i veicoli più comuni, ma non riconosce malware noto né file costruiti per sfruttare un difetto del programma che li apre. Accettare file senza antivirus è una scelta tua. Riduce ulteriormente il rischio il fatto che gli editor lavorano nello Studio sul testo importato e scaricano file rigenerati dalla piattaforma, non l'originale.

Nel registro ogni file porta come è stato accettato: `scanner` o `inspection`.

## Dipendenze

### Prompt 02, 21 dicembre 2026: strumenti di sviluppo e controlli dell'applicazione

**Ambiente rilevato:**
- Node 22.23.5, npm 10.9.9 con `package-lock.json` (nessun altro gestore di pacchetti);
- Next 15.5.31 (App Router e `middleware.ts`), React 19, TypeScript 5, zod 4.6.7.

**Next 16 non serve:** 15.5.31 non ha avvisi aperti e un salto di versione principale non correggerebbe nulla. Si valuta a parte, con la guida ufficiale, quando la serie 15 smetterà di ricevere correzioni.

| | Prima (20 dic.) | Dopo |
|---|---|---|
| `npm audit --omit=dev` (produzione) | 0 | 0 |
| `npm audit` completo | 7 (2 critici, 5 moderati) | **0** |

**Avvisi chiusi:**

| Avviso | Percorso | Raggiungibile | Correzione |
|---|---|---|---|
| GHSA-5gmw-xhrv-c9v3, GHSA-85c8-ppgw-ccpr (critici, tinypool) | `vitest` 3.2.7 → `tinypool` 1.1.1 | No in produzione: solo nel processo dei test, in locale e in CI | `vitest` 4.1.12, che non usa più tinypool. Non serve la 5: `npm audit` la proponeva, ma la correzione c'è già nella 4.1.12 |
| GHSA-82fw-gwwq-j7x9, GHSA-qxg6-89mg-rqv8 (`@vitest/mocker`) | `vitest` | come sopra | `vitest` 4.1.12 |
| GHSA-67mh-4wv8-2f99 (esbuild ≤ 0.24.2, server di sviluppo) | `drizzle-kit` → `@esbuild-kit/core-utils` → `esbuild` 0.18 | No: drizzle-kit non avvia il server di esbuild | `overrides`: `@esbuild-kit/core-utils` usa `esbuild` ^0.25.12, la stessa versione di drizzle-kit. Prova: `drizzle-kit generate` risponde «No schema changes» |

**Cambi di codice per Vitest 4:** in `vitest.config.ts` l'opzione `esbuild.jsx` diventa `oxc.jsx`, perché Vite 8 compila con oxc. Nessun test modificato.

**Controlli dell'applicazione (verificati in locale):**
- **Segreti.** Nessuna chiave nei file tracciati né nella cronologia: sono state cercate chiavi Stripe, Anthropic, Neon, Blob, GitHub, AWS e chiavi private. `.env.example` contiene solo valori non sensibili.
- **Codice inviato al browser.** Nessun valore segreto né indirizzo di database. Però i componenti client (pulsante WhatsApp) caricavano `lib/env.ts` con lo schema delle variabili del server. Ora le variabili pubbliche stanno in `lib/public-env.ts` e i componenti client importano solo quello.
- **Intestazioni.** CSP restrittiva (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`), `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy. Aggiunta **Permissions-Policy**: fotocamera, microfono, posizione, pagamenti, USB e topics spenti. Le pagine riservate hanno `private, no-store` e `noindex`. L'HSTS lo aggiunge Vercel sui suoi domini, da verificare sull'anteprima. Test: `tests/security-headers.test.ts`.
- **Prove negative sul server locale:**

| Richiesta | Risposta |
|---|---|
| API della piattaforma senza sessione | 401 |
| Checkout senza sessione | 401 |
| Mutazione da origine estranea | 403 |
| JSON non leggibile | 400 |
| Campi sconosciuti o mancanti | 422 |
| Corpo da 2 MB | 413 |
| Link di proposta falso | 404 |
| Webhook Stripe senza configurazione o firma | 503 |
| Cron e lavori AI senza segreto | 503 |
| API v1 e MCP spenti | 404 |
| Undicesima richiesta di preventivo nell'ora | 429 |

- **XSS.** React esegue l'escape; le email passano da `esc()`. L'unico HTML grezzo è il JSON-LD, con `<` codificato.
- **Limiti di frequenza** su tutte le route pubbliche che scrivono (preventivo, contatto, eventi, lista d'attesa, motivo, preferenze, proposta, analisi).

**Rischi residui:**
- `script-src 'unsafe-inline'` nella CSP: serve agli script inline di Next. Un nonce richiederebbe il rendering dinamico di ogni pagina. Responsabile: sviluppo, da rivalutare nel Prompt 09.
- Nessun antivirus collegato ai file caricati: il controllo interno non è un antivirus (vedi «Decisioni aperte»).

**Rollback:** `git revert` del commit del Prompt 02 e `npm ci`.

### Controllo del 20 dicembre 2026 (master prompt PR 35, §5)

`npm audit --omit=dev` prima: 6 avvisi (5 alti, 1 moderato). **Dopo: 0.** Nessun salto di versione principale di Next, nessun `npm audit fix --force`.

| Avviso | Pacchetto e percorso | Raggiungibile? | Correzione |
|---|---|---|---|
| GHSA-mrhx-c7xc-m3w5 (alto): esaurimento di memoria validando raccolte grandi con vincoli | `zod` 3.25.76, usato dall'app per validare ogni richiesta | Sì, in teoria: gli input pubblici passano da zod. Già limitato da `readBody` (corpo oltre 100 KB rifiutato) e dai `.max()` sulle liste | `zod` 4.6.7. Cambi nel codice: `z.record` con la chiave esplicita (12 punti), `z.partialRecord` dove la chiave è un elenco chiuso (resta facoltativa come in zod 3), un `errorMap` diventato `message`. Nessun `.default({})` dipendeva da valori interni. I messaggi predefiniti in inglese di zod cambiano formulazione; i messaggi italiani scritti negli schemi no. Corregge anche `better-call` (dentro Better Auth), che chiedeva zod 4 e riceveva zod 3 |
| Stesso avviso, via `@vercel/blob` 2.8.1 → `@vercel/oidc` → `@vercel/cli-config` → `zod` 4.1.11 | caricamento dei file | Poco: `cli-config` legge la configurazione locale della CLI, non dati degli utenti | `overrides` in `package.json`: `@vercel/cli-config` usa `zod` ^4.6.7. `@vercel/blob` 3.0 (versione principale) non serve |
| GHSA-qx2v-qp2m-jg93, GHSA-6g55-p6wh-862q, GHSA-fxqj-rqcc-2cmp, GHSA-r28c-9q8g-f849 (alti): XSS nell'output e lettura di file `.map` tramite `sourceMappingURL` | `postcss` 8.4.31 dentro `next` | No a runtime: postcss lavora solo i CSS del repository durante la build | `overrides`: `next` usa `postcss` ^8.5.25 (stessa serie 8.x). Next da 15.5.29 a 15.5.31 (ultima della serie 15.5) |
| Avviso moderato su `next` | solo per il postcss incluso | come sopra | risolto con la riga precedente |

Strumenti di sviluppo (`npm audit` completo, non vanno in produzione): corretti senza salti di versione `brace-expansion` e `semver`. Restano 7 avvisi che chiedono versioni principali nuove: `vitest` 3 → 5 (e `tinypool`, `@vitest/mocker`: riguardano il server dei test, che gira solo in locale e in CI) e `drizzle-kit` (esbuild del suo server di sviluppo, che non usiamo). Piano: Vitest 5 in un passo a sé con la suite completa; `drizzle-kit` quando esce la 1.0 stabile.

**Verifiche dopo l'aggiornamento:** typecheck pulito, lint invariato (1 avviso preesistente), vitest 334/334 (compresi i test di integrazione su PGlite), build di produzione riuscita, collaudo del sito nel browser 34 PASS · 0 FAIL · 2 NOT TESTED. **Rollback:** ripristinare `package.json`, `package-lock.json` e i 10 file di `lib/` del commit di sicurezza (`git revert` del solo commit) e rifare `npm ci`.

Prima di caricare manoscritti reali restano da chiudere i punti P0 del lancio (staging con chiavi di test, verifica dell'area autore e del Vault): questo aggiornamento toglie gli avvisi critici e alti di produzione, non sostituisce quel collaudo.

### Controllo del 12 dicembre 2026

- **Corretto:** Next.js aggiornato da 15.5.22 a 15.5.29. La versione precedente aveva avvisi critici: esecuzione di codice remoto senza autenticazione nell'ottimizzazione delle immagini, avvelenamento della cache, esposizione di cookie sulle route Edge. Aggiornati anche undici, sharp, @xmldom/xmldom e cross-spawn.
- Restavano aperti zod 3, postcss incluso in Next.js e @vercel/blob: chiusi il 20 dicembre (sopra).
- **Da fare a ogni rilascio:** `npm audit --omit=dev` e aggiornamento di Next.js all'ultima versione della serie.

## Da validare con un legale

Sono bozze o testi esistenti da rivedere: non ho pubblicato né modificato testi legali.

| Testo | Cosa controllare |
|---|---|
| Informativa privacy | fornitori che trattano i testi (Anthropic, scanner, eventuale Google), HubSpot come CRM, tempi di conservazione, estratto di 8.000 parole |
| Cookie | GA4, pixel e tracciamento HubSpot solo dopo il consenso; pagina da aggiornare prima di attivarli |
| Condizioni | cicli di revisione, extra, consegna definitiva dopo il saldo |
| Approvazione tacita dopo 15 giorni | clausola presente nelle condizioni, non applicata dal sistema; segnalata come contestabile verso i consumatori |
| Recesso | 14 giorni per i consumatori, gestito online; avvio anticipato della prestazione e servizi personalizzati vanno formulati senza rinunce generiche |
| Diritti d'autore | l'autore mantiene i diritti sulle opere caricate: da scrivere in modo esplicito |

## Decisioni aperte

| Decisione | Stato |
|---|---|
| Crawler di addestramento AI | ammessi; `ROBOTS_BLOCK_AI_TRAINING=1` li esclude |
| Repository `Kalamos-AI` | è pubblico e contiene documenti riservati: valutare se renderlo privato |
| Antivirus dei file | servizio da scegliere, con dati in UE. Nel frattempo: solo TXT, oppure `UPLOAD_ALLOW_INSPECTED=1` |
| Conservazione dei manoscritti dei progetti conclusi | oggi restano nell'area del cliente; tempi da decidere |
