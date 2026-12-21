# Audit della roadmap: 12 prompt operativi e Prompt 06B (21 dicembre 2026)

Ramo `claude/proemios-complete-v1-w78xtx`, commit `11b0b32` (PR 35 in bozza). Audit in sola lettura: codice, test in `tests/`, collaudo nel browser registrato (`docs/lancio/collaudo-sito-risultati.json`, F01–F36) e report esistenti (`docs/AUDIT_MASTER_2026-12.md` §1–§18, `docs/GO_NO_GO_09.md`, `docs/GO_NO_GO_LANCIO_LIMITATO.md`, `docs/ROADMAP_06B_CONTRATTI.md`, `docs/AI_ENGINE_07.md`, `docs/TRACKING_KPI_11.md`, `docs/ROADMAP_SAAS_B2B_12.md`, `docs/magazine/README.md`). Nessun servizio esterno chiamato. Ultima esecuzione completa di vitest dichiarata: 358/358.

In parallelo, mentre scrivevo, nel working tree c'erano modifiche non ancora committate (flag di produzione per funzione in `lib/platform/launch.ts` e file collegati). L'audit descrive il commit `11b0b32`, non quelle modifiche.

## Legenda

| Stato | Significato |
|---|---|
| **COMPLETATO E VERIFICATO** | Il codice esiste e un test in `tests/` o un collaudo registrato (F01–F36, prova manuale annotata nell'audit) ne prova il comportamento. Se il servizio esterno è simulato, la colonna Evidenza dice «verificato con servizio simulato»: è provato solo il nostro codice, non il servizio. Per i requisiti che chiedono solo un documento (ADR, roadmap, piano), vuol dire che il documento esiste e corrisponde al codice |
| **IMPLEMENTATO MA NON VERIFICATO** | Il codice esiste, ma nessun test lo esercita |
| **PARZIALMENTE IMPLEMENTATO** | Manca una parte, indicata nella riga |
| **NON IMPLEMENTATO** | Non c'è codice |
| **BLOCCATO DA CONFIGURAZIONI ESTERNE** | Funziona solo con credenziali reali o con una decisione legale o del titolare, indicate nella riga |

## Riepilogo

| Prompt | Completato e verificato | Implementato, non verificato | Parziale | Non implementato | Bloccato (esterno) | Totale |
|---|---|---|---|---|---|---|
| 01 Homepage e percorsi | 11 | 0 | 2 | 0 | 0 | 13 |
| 02 Sicurezza | 8 | 1 | 1 | 0 | 0 | 10 |
| 03 Architettura e permessi | 6 | 0 | 0 | 3 | 2 | 11 |
| 04 Vault e Kalamos | 6 | 0 | 2 | 0 | 5 | 13 |
| 05 Preventivatore, lead, HubSpot | 10 | 0 | 3 | 0 | 2 | 15 |
| 06 Area autore, Stripe, fatture | 10 | 0 | 1 | 1 | 2 | 14 |
| 06B Contratti, fascicolo, comunicazioni | 8 | 2 | 6 | 6 | 1 | 23 |
| 07 Motore AI | 7 | 1 | 0 | 2 | 3 | 13 |
| 08 Studio e Alberto | 9 | 1 | 1 | 0 | 1 | 12 |
| 09 Collaudo e launch gates | 5 | 0 | 2 | 1 | 2 | 10 |
| 10 Magazine e SEO | 6 | 0 | 2 | 1 | 1 | 10 |
| 11 MCP, tracciamento, KPI | 6 | 1 | 1 | 2 | 2 | 12 |
| 12 SaaS B2B | 1 | 0 | 1 | 7 | 1 | 10 |
| **Totale** | **93** | **6** | **22** | **23** | **22** | **166** |

In sintesi:
- Il percorso del lancio limitato (homepage, servizi, preventivatore, raccolta delle richieste) è scritto e verificato in locale.
- HubSpot, Resend, Stripe, Blob, antivirus, Fatture in Cloud e Anthropic non sono mai stati provati con il servizio reale.
- Le parti B2B (Prompt 12) e alcune comunicazioni del 06B non esistono.

---

## Prompt 01: homepage, design, percorsi commerciali

| # | Requisito | Stato | Evidenza | Dipendenze / criticità |
|---|---|---|---|---|
| 1 | Apertura con «Calcola il preventivo» come CTA primaria e «Analizza il tuo testo» come secondaria; la call non è il percorso obbligatorio | COMPLETATO E VERIFICATO | `components/home/arte.tsx`; `tests/home-acceptance.test.ts` C, D, E, F; F01 | — |
| 2 | Nessun prezzo nell'HTML della homepage | COMPLETATO E VERIFICATO | `home-acceptance` A, I | — |
| 3 | Sei situazioni dell'autore, comprese «scritto con il supporto dell'AI» e «ho pubblicato, ma non vendo», con preselezione nel preventivatore | COMPLETATO E VERIFICATO | `lib/editorial-content.ts`; `tests/prefill-links.test.ts` «i percorsi sono accettati…», «le tre porte della homepage…»; F08 | Nel JSON del collaudo del 19/12 F08 conta 5 percorsi; l'audit §9 ne riporta 7 dopo il Prompt 01. Il JSON va rigenerato |
| 4 | Catalogo compatto dei sette servizi | COMPLETATO E VERIFICATO | F07; `home-acceptance` | — |
| 5 | Confronto interattivo correzione/editing prima e dopo | COMPLETATO E VERIFICATO | F10, F11 | — |
| 6 | Kalamos in una sola sezione, con la sua CTA | COMPLETATO E VERIFICATO | `home-acceptance` G | — |
| 7 | Magazine in homepage: solo guide pubblicate | COMPLETATO E VERIFICATO | `tests/blog.test.ts` «pubblica solo i testi approvati e datati» | — |
| 8 | Homepage più corta del 30–40%, con FAQ e area autore spostate senza perdere URL | COMPLETATO E VERIFICATO | Misura registrata nell'audit §7 (−31% desktop, −30% telefono); F09, F12 su `/come-funziona` | — |
| 9 | Pagine servizio differenziate (pubblico, problema, incluso/escluso, fasi, esiti, aggiuntivi, AI, CTA preselezionata), senza promesse vietate | COMPLETATO E VERIFICATO | `tests/editorial-journey.test.ts` «ogni servizio ha pubblico, problema…», «i servizi aggiuntivi esistono nel catalogo…»; `prefill-links` | — |
| 10 | Testata, logo che torna alla home, piè di pagina, menu e barra del telefono | COMPLETATO E VERIFICATO | F03, F05, F06, F13, F14 | — |
| 11 | Nessun link rotto, sbordo o errore JS a 360–1920 px | COMPLETATO E VERIFICATO | F02, F04, F34; prova registrata nell'audit §9 (36 pagine × 6 larghezze) | — |
| 12 | Accessibilità e Lighthouse confrontati con la baseline | PARZIALMENTE IMPLEMENTATO | axe 0 violazioni, accessibilità 100 (GO_NO_GO_09 §2) | Prestazioni al telefono 78–82, LCP 4,4–4,9 s. Il corsivo dell'apertura delle pagine interne (audit P2.9) non è risolto |
| 13 | Correzioni dell'area team (telefono, schede, «Esci») | PARZIALMENTE IMPLEMENTATO | `app/platform.css`; prova manuale registrata nell'audit §8–9 (22 voci, solo con il ruolo titolare) | Altri ruoli non provati nel browser; nessun test automatico dell'interfaccia del team |

## Prompt 02: sicurezza e stabilizzazione Next.js/Zod

| # | Requisito | Stato | Evidenza | Dipendenze / criticità |
|---|---|---|---|---|
| 1 | Audit delle dipendenze e correzione mirata, senza `--force` | COMPLETATO E VERIFICATO | `npm audit` a 0 in produzione e in sviluppo, registrato in GO_NO_GO_09 §2; commit `5e37b3d`, `9128853` | Da ripetere prima del merge |
| 2 | Next 15.5.31, zod 4.6.7, Vitest 4 senza regressioni | COMPLETATO E VERIFICATO | build, tsc e 358/358 test | — |
| 3 | Intestazioni di sicurezza; nessuna cache sulle pagine riservate | COMPLETATO E VERIFICATO | `tests/security-headers.test.ts` | — |
| 4 | CSP senza aperture indiscriminate | PARZIALMENTE IMPLEMENTATO | `next.config` / intestazioni | Resta `unsafe-inline` |
| 5 | Protezione da richieste cross-site, mass assignment, sessioni mancanti | COMPLETATO E VERIFICATO | `platform.integration` «rejects missing sessions, cross-site modifications and mass assignment» | — |
| 6 | Limiti di frequenza sulle route pubbliche | COMPLETATO E VERIFICATO | `lib/platform/rate-limit.ts` usato in `public-forms.ts` (10/h per il preventivo); `crm.integration` «captures leads through a scoped API key with idempotency, rate limits…» | Sui moduli pubblici il limite c'è nel codice ma nessun test lo esercita direttamente. Nessuna trappola anti-spam (honeypot) |
| 7 | Variabili pubbliche separate dallo schema del server; `.env.example` senza valori; nessun segreto nel repository | IMPLEMENTATO MA NON VERIFICATO | `lib/public-env.ts`, `lib/env.ts`; ricerca dei segreti registrata in GO_NO_GO_09 | Nessun test controlla che il bundle del browser non contenga segreti |
| 8 | Firma dei webhook | COMPLETATO E VERIFICATO | `platform.integration` «requires a valid Stripe signature…» (verificato con servizio simulato) | — |
| 9 | Caricamenti sicuri (tipo, struttura, contenuti attivi) | COMPLETATO E VERIFICATO | `tests/file-safety.test.ts` | Antivirus: vedi Prompt 04 |
| 10 | Collaudo nel browser delle route commerciali e autenticate | COMPLETATO E VERIFICATO | F01–F34 PASS | Collaudo solo in locale, non sull'anteprima |

## Prompt 03: architettura, autenticazione, fondamenta multi-tenant

| # | Requisito | Stato | Evidenza | Dipendenze / criticità |
|---|---|---|---|---|
| 1 | ADR: mappa delle interfacce, domini, classificazione dei dati, migrazione incrementale | COMPLETATO E VERIFICATO | `docs/ADR_003_TENANCY_E_PERMESSI.md` (documento) | Domini `autori.`/`studio.`/`proemios.studio` solo proposti |
| 2 | Registrazione, verifica dell'email, recupero, uscita, revoca della sessione | COMPLETATO E VERIFICATO | F30–F32; `platform.integration` «verifies email through Better Auth…», «revocation invalidates…» | — |
| 3 | Registrazione pubblica senza ruoli privilegiati | COMPLETATO E VERIFICATO | F33; «signup cannot select a staff role…» | — |
| 4 | MFA obbligatoria per lo staff | COMPLETATO E VERIFICATO | «enforces MFA challenges and forbids staff disabling TOTP» | — |
| 5 | Matrice ruoli × azioni controllata dal server (venditori senza manoscritti, editor solo sugli assegnati) | COMPLETATO E VERIFICATO | `tests/rbac-team.test.ts`; «seller … cannot see another seller»; «search predicates retain resource isolation…» | — |
| 6 | Offboarding: revoca, riassegnazione, storico conservato | COMPLETATO E VERIFICATO | `crm.integration` «deactivates a seller without losing history…» | — |
| 7 | Account reali del team (Valerio, Alberto, Edgar, Nikita…) | BLOCCATO DA CONFIGURAZIONI ESTERNE | modelli di ruolo provati in «takes every role template…» | Servono gli inviti dal titolare su un ambiente con database e posta reali |
| 8 | Tenant A/B, organizzazioni, RLS | NON IMPLEMENTATO | Scelta dell'ADR 003: un'azienda per installazione | Diventa necessario solo con il secondo tenant (Prompt 12) |
| 9 | Accesso di supporto ai tenant: eccezionale, temporaneo, registrato | NON IMPLEMENTATO | — | Dipende dal punto 8 |
| 10 | Interfaccia operativa in inglese (i18n) | NON IMPLEMENTATO | nessuna libreria né stringhe tradotte | — |
| 11 | Cloudflare Zero Trust per lo staff | BLOCCATO DA CONFIGURAZIONI ESTERNE | solo proposta | Acquisto e decisione del titolare |

## Prompt 04: Secure Vault, Kalamos, conservazione

| # | Requisito | Stato | Evidenza | Dipendenze / criticità |
|---|---|---|---|---|
| 1 | Modello delle minacce e flusso dei dati | COMPLETATO E VERIFICATO | `docs/VAULT_THREAT_MODEL.md` (documento) | — |
| 2 | Accesso ai file negato per impostazione, controllato su ogni lettura, scaricamento e consegna | COMPLETATO E VERIFICATO | «rejects forbidden formats, author deliveries and unauthorized downloads», «persists separate projects and limits lists…» | — |
| 3 | Caricamento: tipo, struttura, macro, script, oggetti incorporati | COMPLETATO E VERIFICATO | `file-safety.test.ts`; `studio.integration` «refuses a DOCX with macros even when the antivirus says clean» | — |
| 4 | Antivirus esterno | BLOCCATO DA CONFIGURAZIONI ESTERNE | `lib/platform/file-safety.ts`; «records the antivirus as what cleared a file…» (verificato con servizio simulato) | Scelta del fornitore e chiave. Senza antivirus si accetta solo TXT |
| 5 | Archivio privato Vercel Blob | BLOCCATO DA CONFIGURAZIONI ESTERNE | `lib/platform/storage.ts`; provato su cartella locale | `BLOB_READ_WRITE_TOKEN` privato |
| 6 | Originale immutabile, versioni, SHA-256 | COMPLETATO E VERIFICATO | `projects.ts:443-452`; «approval binds a version; a new revision requires a fresh approval» | — |
| 7 | Kalamos locale: il testo non lascia il browser | COMPLETATO E VERIFICATO | `tests/local-stats.test.ts`; `consent.integration` 9-10; F22–F25; `npm run verify:kalamos` registrato (0 fughe su 45 richieste) | — |
| 8 | Analisi avanzata con account e risultati salvati | BLOCCATO DA CONFIGURAZIONI ESTERNE | `lib/platform/analysis.ts`; «gates costly analysis…» | `ANALYSIS_ENABLED`, `ANALYSIS_POLICY_APPROVED`, chiave Anthropic, informativa approvata |
| 9 | Cancellazione delle fonti private scadute | COMPLETATO E VERIFICATO | «…deletes expired private sources and derived reports» | — |
| 10 | Regola di conservazione (30/180 giorni, sospensione per motivi legali) | BLOCCATO DA CONFIGURAZIONI ESTERNE | `lib/platform/retention.ts`; `consent.integration` «conservazione: senza regola approvata non si cancella nulla» | Approvazione della regola `retention-rules` (titolare e legale) |
| 11 | Registro di audit minimo e allerta sulle anomalie | PARZIALMENTE IMPLEMENTATO | `auditEvents` scritto in projects, documents e team | Nessuna allerta sulle anomalie; nessun test dedicato al contenuto del registro |
| 12 | Backup e ripristino separati, RPO/RTO | PARZIALMENTE IMPLEMENTATO | «restores the synthetic database in a separate instance»; `pg_dump`/`pg_restore` locale (GO_NO_GO_09) | PITR o ramo di Neon e backup dello storage non provati. Manca il responsabile |
| 13 | DPA, sub-fornitori, trasferimenti fuori dal SEE, NDA dei collaboratori | BLOCCATO DA CONFIGURAZIONI ESTERNE | `docs/PRIVACY_DATA_MAP.md`, bozze in `docs/legale` | Revisione legale |

## Prompt 05: preventivatore, lead, HubSpot, MVP commerciale

| # | Requisito | Stato | Evidenza | Dipendenze / criticità |
|---|---|---|---|---|
| 1 | Sei passaggi, preselezione dalle pagine servizio, griglia del singolo servizio | COMPLETATO E VERIFICATO | `prefill-links.test.ts`; `editorial-ui.test.ts`; F07, F19, F20 | — |
| 2 | Unità (parole, battute, cartelle da 1.800, pagine) e arrotondamenti | COMPLETATO E VERIFICATO | `length.test.ts`; `service-catalog` «converte cartelle, battute e pagine…» | — |
| 3 | Servizi aggiuntivi dal catalogo, urgenza, IVA, acconto e saldo, minimo di progetto | COMPLETATO E VERIFICATO | `pricing.test.ts`, `service-catalog.test.ts`, `quote-summary.test.ts`; F16 | — |
| 4 | Caso di riferimento 1.877 € + IVA = 2.289,94 € (acconto 916,22 €, saldo 1.373,72 €) | COMPLETATO E VERIFICATO | `quote-summary` «caso di riferimento invariato…»; F15 | — |
| 5 | Interfaccia: prima domanda visibile, modifica senza perdere le risposte, scarico della stima | COMPLETATO E VERIFICATO | F17, F18; `editorial-ui` «l'assistente conserva le risposte…»; schermata dell'audit §10 | — |
| 6 | Tre esiti distinti: simulazione, stima indicativa, acquisto diretto | PARZIALMENTE IMPLEMENTATO | `components/preventivo/configuratore.tsx:356`, `risultato.tsx:73` | Nel lancio limitato l'interfaccia mostra ancora «Acquisto diretto · proposta acquistabile» e «Crea l'account e conferma» quando accesso ed email sono configurati. Il server poi rifiuta l'accettazione (`LIMITED_LAUNCH`): l'utente finisce in un vicolo cieco |
| 7 | Modalità di lavorazione (con AI e revisione, senza AI generativa, nessuna preferenza) registrata e rispettata | COMPLETATO E VERIFICATO | `platform.integration` «salva le scelte con i prezzi del catalogo approvato…»; `studio.integration` `HUMAN_ONLY` | — |
| 8 | Lead registrato una sola volta, con il contatto aggiornato | COMPLETATO E VERIFICATO | `consent.integration` 12; `crm.integration` «…keeps one contact and one open deal per person»; F21, F26 | — |
| 9 | Instradamento a Edgar/Nikita, coda libera, scadenze ed escalation | COMPLETATO E VERIFICATO | `crm.integration` (instradamento, coda, presa in carico); `crm-core.test.ts` | Senza un venditore attivo tutto va in coda (GO/NO-GO limitato §2) |
| 10 | HubSpot: proprietà, deduplica, associazioni, attività, ripetizioni ed errori | COMPLETATO E VERIFICATO | `tests/hubspot-sync.test.ts`, 7 test (verificato con servizio simulato) | Un solo proprietario (`HUBSPOT_SALES_OWNER_EMAIL`): la mappatura per venditore è in corso in un lavoro separato |
| 11 | HubSpot reale sul portale di Proemios, mai su quello di Acathesis | BLOCCATO DA CONFIGURAZIONI ESTERNE | — | Token dell'app privata del portale Proemios. Il controllo del portale lato server è in corso in un lavoro separato |
| 12 | Pipeline commerciale (esplorativo → qualificato → proposta → accettato → checkout → chiuso) | PARZIALMENTE IMPLEMENTATO | `lib/platform/pipeline.ts` verificata in «derives the pipeline from facts…» | Verso HubSpot vanno solo tre fasi (lead, accettato, vinto: `hubSpotConfig`). `deal.stage_changed`, persa e prossima azione non si sincronizzano (`HUBSPOT_EVENT_TYPES`) |
| 13 | Email transazionali Resend per richieste e conferme | BLOCCATO DA CONFIGURAZIONI ESTERNE | outbox (`lib/platform/mail.ts`); `home-leads.integration` (verificato con servizio simulato) | Dominio `proemios.io` «failed» su Resend: DKIM, MX e SPF da aggiungere |
| 14 | Tracciamento: UTM, inizio e fine del preventivo, richiesta, pagamento, senza dati personali | COMPLETATO E VERIFICATO | `consent.integration` 13-14, 20; «registers campaigns with tracked links…» | — |
| 15 | Fonti dei lead (preventivo, Kalamos, moduli, Magazine, Ads, AddLance, referral, manuale, MCP) | PARZIALMENTE IMPLEMENTATO | `leadSourceEnum` in `db/schema.ts` | Magazine, Ads e referral si distinguono solo dagli UTM; nessuna acquisizione da MCP |

## Prompt 06: area autore, contratti, Stripe, fatture, ordine

| # | Requisito | Stato | Evidenza | Dipendenze / criticità |
|---|---|---|---|---|
| 1 | Account unico per Kalamos e area autore, area protetta, isolamento fra autori | COMPLETATO E VERIFICATO | F28–F33; «persists separate projects and limits lists, reads and edits» | — |
| 2 | Area autore con cosa aspetta il team e cosa aspetta l'autore, stati distinti (stima, proposta, contratto, pagamento, progetto) | COMPLETATO E VERIFICATO | `components/author/real-workspace.tsx`; «lists for the author what the team is waiting for…»; prova manuale registrata nell'audit §8 (6/6) | — |
| 3 | Proposta e contratto versionati, con scadenza, accettazione prima del pagamento | COMPLETATO E VERIFICATO | «requires economic conditions, versions acceptance and protects proposal expiry» | — |
| 4 | Prezzi dal browser rifiutati; importi lato server | COMPLETATO E VERIFICATO | «rejects browser prices, stores price versions…» | — |
| 5 | Webhook Stripe firmato, eventi doppi e fuori ordine, pagamento asincrono, nessun successo dal redirect | COMPLETATO E VERIFICATO | «waits for asynchronous payment and processes duplicate events only once», «rejects mismatched mode, order, amount…» (verificato con servizio simulato) | — |
| 6 | Stripe in modalità test | BLOCCATO DA CONFIGURAZIONI ESTERNE | F35 NOT TESTED | `STRIPE_SECRET_KEY` e `STRIPE_WEBHOOK_SECRET` di test sull'anteprima |
| 7 | Un solo ordine e un solo progetto, con notifica alla produzione | COMPLETATO E VERIFICATO | «keeps a verified payment even after expiry and failure events, and opens one project only»; `crm-handoff.ts:111` (verificato con servizio simulato) | — |
| 8 | Trattativa HubSpot chiusa all'acconto, senza manoscritto | COMPLETATO E VERIFICATO | `hubspot-sync` «…closes it as won on the deposit…» (verificato con servizio simulato) | — |
| 9 | Rimborsi a quattro occhi, rate entro la regola | COMPLETATO E VERIFICATO | «prepares and authorizes a refund with four eyes…», «grants company installments within the rule…» | — |
| 10 | Fatture in Cloud: dati fiscali, nessun doppione, PDF solo a chi spetta | COMPLETATO E VERIFICATO | «queues the invoice with the payment…», «collects valid billing data once…» (verificato con servizio simulato) | — |
| 11 | Fatture in Cloud reale o sandbox | BLOCCATO DA CONFIGURAZIONI ESTERNE | — | Credenziali e regole fiscali validate dal commercialista |
| 12 | Recesso online entro 14 giorni | COMPLETATO E VERIFICATO | «lets a consumer withdraw online within 14 days…» | Vedi 06B, righe 11–13 |
| 13 | Verifica legale (Codice del consumo, legge 132/2025, AI Act, diritto d'autore) | PARZIALMENTE IMPLEMENTATO | elenco delle decisioni in `docs/legale/decisioni-legali.md` | La revisione del legale non c'è: blocca il checkout reale |
| 14 | PayPal | NON IMPLEMENTATO | — | Non previsto: da non pubblicizzare |

## Prompt 06B: contratti, condizioni legali, fascicolo, comunicazioni

| # | Requisito | Stato | Evidenza | Dipendenze / criticità |
|---|---|---|---|---|
| 1 | Registro unico dei documenti legali (stati, versione, lingua, regime, impronta); versione pubblicata immutabile | COMPLETATO E VERIFICATO | `lib/legal/registry.ts`; `tests/legal-registry.test.ts` | — |
| 2 | Area di amministrazione dei documenti legali (da bozza a pubblicato, per permesso) | NON IMPLEMENTATO | il registro si cambia solo nel codice | — |
| 3 | Bozze legali in italiano, con `[DA COMPLETARE]` e senza dati inventati | BLOCCATO DA CONFIGURAZIONI ESTERNE | `docs/legale/*` (10 file); `legal-registry` «le bozze restano bozze…» | Revisione legale e dati dell'entità venditrice (P.IVA, sede, PEC) |
| 4 | Pagine pubbliche (`/condizioni-generali-di-vendita`, `/diritto-di-recesso`, `/reclami-e-assistenza`, `/riservatezza-manoscritti`, `/metodologia-editoriale`) | PARZIALMENTE IMPLEMENTATO | esistono `/termini`, `/privacy`, `/cookie` | Le altre non vanno pubblicate prima dell'approvazione (corretto) |
| 5 | Stati della proposta: bozza, inviata, accettata, scaduta, sostituita, annullata | PARZIALMENTE IMPLEMENTATO | `quoteStatusEnum` (`draft`, `sent`, `deposit_paid`, `won`, `lost`), `quoteVersions` | «Scaduta» è calcolata; «sostituita» e «annullata» non sono stati espliciti |
| 6 | Riepilogo prima del pagamento e PDF del contratto prima dell'accettazione; allegato del team congelato | COMPLETATO E VERIFICATO | `purchase-confirm.tsx`; «binds a team PDF attachment into the order sheet before acceptance and freezes it afterwards» | — |
| 7 | Prova dell'accettazione (versione, impronta, ora del server, documenti mostrati); due accettazioni distinte | COMPLETATO E VERIFICATO | tabella `platform_legal_acceptances` (`0018`); `studio.integration` «records both acceptances with version…» | — |
| 8 | All'acquisto, scelte separate e non preselezionate (condizioni, scheda, avvio anticipato, marketing) | COMPLETATO E VERIFICATO | `platform.integration` (asserzioni su `acceptances`, righe 239 e 821) | — |
| 9 | Pagamento impossibile da proposta scaduta o non accettata | COMPLETATO E VERIFICATO | «…protects proposal expiry»; `ACCEPT_FIRST` | — |
| 10 | Approvazione specifica ex artt. 1341-1342 c.c., firma elettronica avanzata, contratti personalizzati da modello | NON IMPLEMENTATO | — | Decisione 4 in `docs/legale/decisioni-legali.md`, legale e costo della firma |
| 11 | Funzione di recesso art. 54-bis: ricevuta, blocco dei pagamenti, pausa | PARZIALMENTE IMPLEMENTATO | `contractWithdraw` in `contracts.ts`; test del recesso online | Richiede l'accesso all'account: manca un percorso per chi ha problemi di account |
| 12 | Importo proporzionale in caso di recesso dopo l'avvio | NON IMPLEMENTATO | — | Per scelta decide una persona; serve almeno un calcolo proposto |
| 13 | Reclami distinti dal recesso | NON IMPLEMENTATO | solo la bozza `docs/legale/reclami-e-assistenza.md` e il motivo «assistenza» nel modulo contatti | — |
| 14 | Modalità AI nel contratto e blocco del motore | COMPLETATO E VERIFICATO | `studio.integration` `HUMAN_ONLY` | — |
| 15 | Fascicolo del progetto: precompilato, versioni, blocco ottimistico, stati, chiarimenti, approvazione di Alberto, gate prima dell'AI | COMPLETATO E VERIFICATO | `lib/platform/briefs.ts`; `studio.integration` `BRIEF_NOT_APPROVED` | — |
| 16 | Commenti per sezione del fascicolo; richieste di modifica con addendum e pagamento extra | NON IMPLEMENTATO | — | — |
| 17 | Cronologia del progetto: messaggi pubblici e note interne separate, segni di lettura, testo con escape | PARZIALMENTE IMPLEMENTATO | «separates internal messages and persists read markers»; «…escapes content…» | Mancano thread per argomento, allegati tramite Vault, menzioni, ricerca, risoluzione dei thread |
| 18 | Notifiche: outbox, testo neutro, chiave idempotente, tentativi con attesa crescente | PARZIALMENTE IMPLEMENTATO | `mail.ts`; «keeps failed email records, bounds attempts…» | Testo neutro (`projects.ts:103`) senza test. `documents/service.ts:261` costruisce la chiave con `Date.now()`, quindi può mandare email doppie |
| 19 | Gestione dei bounce e stato di consegna (inviato, consegnato, letto) | NON IMPLEMENTATO | esiste solo per Brevo (`app/api/webhooks/brevo`) | Per Resend nessun webhook: lo stato si ferma ad «accettato» |
| 20 | Frequenza e riepilogo per gli eventi non critici | IMPLEMENTATO MA NON VERIFICATO | preferenze per ruolo («persists self preferences…») | Nessun riepilogo (digest) |
| 21 | Vista di Alberto: «fascicolo da validare» e «attesa del termine di recesso» | IMPLEMENTATO MA NON VERIFICATO | `documents/production.ts`; `briefToValidate` provato (`studio.integration:265`) | `withdrawalWait` non ha asserzioni in nessun test. Il blocco delle lavorazioni durante il recesso attende la decisione di Valerio |
| 22 | HubSpot riceve solo stato, ID e dati commerciali, mai fascicolo o contenuti | COMPLETATO E VERIFICATO | `hubspot-sync.test.ts` (verificato con servizio simulato) | — |
| 23 | Test della CMP prima e dopo il consenso, e alla revoca | PARZIALMENTE IMPLEMENTATO | banner in `components/marketing/analytics.tsx` | NOT TESTED nell'audit §12; nessun test automatico |

## Prompt 07: motore editoriale AI

| # | Requisito | Stato | Evidenza | Dipendenze / criticità |
|---|---|---|---|---|
| 1 | Profili per servizio con limiti di intervento e output validato | COMPLETATO E VERIFICATO | `SERVICES` e `validateOutput` in `ai-engine.ts`; `ai-engine-prompts` «il validatore scarta proposte fuori porzione…» | — |
| 2 | Prompt versionati | COMPLETATO E VERIFICATO | `ai-engine-prompts` «un prompt cambiato richiede una versione nuova» (snapshot) | — |
| 3 | Un solo gateway lato server, chiave mai nel browser, costo registrato in `ai_usage` | COMPLETATO E VERIFICATO | `ai-client.ts`; `ai.test` «non spende se il modello non è a listino…» (verificato con servizio simulato) | — |
| 4 | Modalità senza AI generativa bloccata tecnicamente | COMPLETATO E VERIFICATO | `studio.integration` `HUMAN_ONLY` | — |
| 5 | Prompt injection: il testo entra come dato | COMPLETATO E VERIFICATO | `ai-engine-prompts` «il testo entra solo nel messaggio utente, come JSON…» | — |
| 6 | Coda durevole, porzioni, checkpoint, ripresa, nessun doppio lavoro | COMPLETATO E VERIFICATO | «processes in chunks, retries a dropped connection without repeating work…» (verificato con servizio simulato) | — |
| 7 | Budget per lavorazione e mensile, pausa, ripresa motivata | COMPLETATO E VERIFICATO | «pauses at the job budget, resumes only on an explicit, logged decision…» | — |
| 8 | Listino dei modelli versionato | IMPLEMENTATO MA NON VERIFICATO | `PRICE_VERSION`, `MODEL_PRICES` | Prezzi da riverificare sul listino ufficiale |
| 9 | Benchmark sul servizio reale | BLOCCATO DA CONFIGURAZIONI ESTERNE | benchmark sintetico `lib/platform/documents/benchmark.ts` più fixture | Chiave Anthropic, regole `ai-rules` approvate, budget di prova |
| 10 | Condizioni del fornitore (addestramento, conservazione, ZDR, regione, DPA) | BLOCCATO DA CONFIGURAZIONI ESTERNE | — | Verifica documentale e contrattuale |
| 11 | Lavorazione reale attiva | BLOCCATO DA CONFIGURAZIONI ESTERNE | gate in `startJob` | `EDITORIAL_AI_ENABLED=1`, chiave, regole approvate, lancio completo |
| 12 | Crediti commerciali separati dai token | NON IMPLEMENTATO | — | Collegato al Prompt 12 |
| 13 | Misura del tempo umano per lavorazione | NON IMPLEMENTATO | — | Serve per la capacità di 50 lavori al mese |

## Prompt 08: Studio, cruscotto di Alberto, revisione, consegna

| # | Requisito | Stato | Evidenza | Dipendenze / criticità |
|---|---|---|---|---|
| 1 | Stati operativi autorevoli, passaggi controllati dal server, percorso senza AI | COMPLETATO E VERIFICATO | `OPS_STATUSES`/`TRANSITIONS` in `crm-handoff.ts`; `crm.integration` «hands off with missing materials…», «suggests and assigns operators…» | — |
| 2 | Nuovo ordine → un progetto e notifica al responsabile | COMPLETATO E VERIFICATO | «…opens one project only»; `crm-handoff.ts:111` | — |
| 3 | Cruscotto di produzione per sezioni, con link diretti | COMPLETATO E VERIFICATO | `studio.integration` «lists production work per section…»; prova manuale registrata nell'audit §14 | — |
| 4 | Sezione «fascicolo da validare» | COMPLETATO E VERIFICATO | `studio.integration:265` | — |
| 5 | Sezione «attesa del termine di recesso» | IMPLEMENTATO MA NON VERIFICATO | `withdrawalWait` in `production.ts` | Nessuna asserzione nei test, contrariamente a quanto dice l'audit §14 |
| 6 | Editor e grafici vedono solo i progetti assegnati; venditore e autore ricevono 404 | COMPLETATO E VERIFICATO | `rbac-team.test.ts`; «…limits operators to their projects» | — |
| 7 | Confronto, accetta/modifica/rifiuta, nuova revisione con blocco ottimistico | COMPLETATO E VERIFICATO | `documents.test.ts`; «accepts, modifies and rejects proposals into a new revision…» | — |
| 8 | DOCX con revisioni native | COMPLETATO E VERIFICATO | `documents` «writes tracked changes on the original…»; apertura in LibreOffice registrata nell'audit §14 | Microsoft Word non provato |
| 9 | Controllo qualità separato, gate finale lato server, l'AI non approva | COMPLETATO E VERIFICATO | «keeps quality control separate…», «refuses a delivered final version before the balance…» | — |
| 10 | Consegna sicura nell'area autore, solo testo approvato | COMPLETATO E VERIFICATO | «delivers an immutable version with DOCX and PDF; the client sees only approved text» | — |
| 11 | Produttività: tempo di revisione, rilavorazioni, capacità residua | PARZIALMENTE IMPLEMENTATO | `operator_load`, `late` nel cruscotto | Manca la misura del tempo e della capacità |
| 12 | Percorso completo con AI reale e consegna sintetica | BLOCCATO DA CONFIGURAZIONI ESTERNE | percorso provato con trasporto simulato | Chiave Anthropic e regole approvate |

## Prompt 09: collaudo globale, launch gates, rilascio controllato

| # | Requisito | Stato | Evidenza | Dipendenze / criticità |
|---|---|---|---|---|
| 1 | Funzioni incompiute spente dal server, non simulate | COMPLETATO E VERIFICATO | `lib/platform/launch.ts`; `tests/launch-scope.test.ts` | Flag per singola funzione in arrivo (lavoro parallelo). L'interfaccia non riflette ancora il perimetro (Prompt 05, riga 6) |
| 2 | Collaudo nel browser del percorso commerciale | COMPLETATO E VERIFICATO | F01–F34 PASS | Solo in locale |
| 3 | Scenario completo in sandbox (lead in HubSpot → Stripe test → progetto → consegna) | BLOCCATO DA CONFIGURAZIONI ESTERNE | F35, F36 NOT TESTED | Chiavi di test Stripe, token HubSpot, dominio Resend |
| 4 | Percorsi negativi (doppioni, replay, revoca, ID altrui, link scaduto, budget, injection) | COMPLETATO E VERIFICATO | `platform.integration`, `crm.integration`, `studio.integration` (elenco in GO_NO_GO_09 §2) | — |
| 5 | Accessibilità e prestazioni a tutte le larghezze | PARZIALMENTE IMPLEMENTATO | axe 0 su 27 pagine; Lighthouse accessibilità 100 | Prestazioni al telefono 78–82 |
| 6 | Dipendenze e segreti | COMPLETATO E VERIFICATO | `npm audit` 0, ricerca dei segreti (GO_NO_GO_09 §2) | — |
| 7 | Backup e ripristino sintetico | PARZIALMENTE IMPLEMENTATO | test di ripristino e `pg_dump` locale | Neon (PITR o ramo) da verificare |
| 8 | Matrice go/no-go, lancio limitato, piano di rilascio e rollback | COMPLETATO E VERIFICATO | `docs/GO_NO_GO_09.md`, `docs/GO_NO_GO_LANCIO_LIMITATO.md`, `docs/ROLLBACK.md` (documenti) | — |
| 9 | Gate 4 (fornitore AI) e 6 (informative e processi legali) | BLOCCATO DA CONFIGURAZIONI ESTERNE | — | Legale e fornitore AI |
| 10 | Collaudo nel browser nella CI | NON IMPLEMENTATO | `.github/workflows/ci.yml` esegue solo typecheck, test, eslint e build | `playwright` non è in `package.json` |

## Prompt 10: Magazine, SEO, contenuti

| # | Requisito | Stato | Evidenza | Dipendenze / criticità |
|---|---|---|---|---|
| 1 | Un solo sistema di contenuti con stati bozza, revisione, pubblicato | COMPLETATO E VERIFICATO | `lib/blog.ts`; `tests/blog.test.ts` | — |
| 2 | Le tracce non si pubblicano; bozze e revisioni rispondono 404 | COMPLETATO E VERIFICATO | `blog` «pubblica solo i testi approvati e datati, mai le tracce» | — |
| 3 | Minuti di lettura reali, guide correlate | COMPLETATO E VERIFICATO | `blog` «calcola i minuti dal testo reale…», «propone correlati pubblicati…» | — |
| 4 | Ricerca, filtro per categoria, paginazione | COMPLETATO E VERIFICATO | prova nel browser registrata nell'audit §16 (axe 0) | Nessun test automatico |
| 5 | SEO tecnica: sitemap, robots, canonical, dati strutturati veritieri, `llms.txt` | COMPLETATO E VERIFICATO | `tests/seo.test.ts` | — |
| 6 | Inventario, cluster, brief, flusso redazionale, checklist | COMPLETATO E VERIFICATO | `docs/magazine/README.md` (documento) | — |
| 7 | Permessi redazionali per Ilaria (approva l'amministratore) | PARZIALMENTE IMPLEMENTATO | flusso tramite PR su GitHub | Nessun ruolo nell'app; protezione del ramo da decidere |
| 8 | Copertine autorizzate, autori | PARZIALMENTE IMPLEMENTATO | — | Copertine e autori reali da fornire |
| 9 | Feed RSS | NON IMPLEMENTATO | — | Facoltativo («se previsto») |
| 10 | Nuovi contenuti e ampliamento delle 3 guide | BLOCCATO DA CONFIGURAZIONI ESTERNE | 3 pubblicate su 15 | Approvazione dei contenuti da parte del titolare |

## Prompt 11: MCP, tracciamento, KPI, automazioni

| # | Requisito | Stato | Evidenza | Dipendenze / criticità |
|---|---|---|---|---|
| 1 | Tre strumenti MCP in sola lettura, stesso motore dei prezzi, spenti per impostazione | COMPLETATO E VERIFICATO | `tests/mcp.test.ts` | — |
| 2 | Pubblicazione MCP, requisiti OpenAI | BLOCCATO DA CONFIGURAZIONI ESTERNE | — | Documentazione ufficiale non raggiungibile; autorizzazione del titolare |
| 3 | Acquisizione dei lead da MCP | NON IMPLEMENTATO | per scelta | Servono OAuth e consenso esplicito |
| 4 | Eventi documentati, senza dati personali, idempotenti; consegne nel funnel economico | COMPLETATO E VERIFICATO | `docs/TRACKING_KPI_11.md`; `consent.integration` 13-14; `studio.integration` (evento di consegna) | — |
| 5 | Pagamento confermato solo dal webhook | COMPLETATO E VERIFICATO | `platform.integration` (webhook) | — |
| 6 | GA4 solo con consenso | IMPLEMENTATO MA NON VERIFICATO | `lib/analytics.ts`, `components/marketing/analytics.tsx` | Banner senza test; attivazione bloccata da ID e approvazione |
| 7 | Cruscotto di Valerio: contatti al giorno (5–10), valore medio d'ordine, incassi contro valore degli ordini, indicatori «non disponibile» | COMPLETATO E VERIFICATO | `admin-dashboard.ts`; «shows sections by permission and explains unavailable indicators…», «computes the contribution margin…» | — |
| 8 | Viste per persona (Edgar/Nikita «Il mio lavoro», Alberto Produzione) | COMPLETATO E VERIFICATO | «shows each person a single work board…»; «shows clickable buckets from the derived pipeline…» | Nessuna prova nel browser della vista del venditore (`seller-views.tsx`) |
| 9 | Promemoria e recuperi con permessi riletti e stop | COMPLETATO E VERIFICATO | «sends each reminder once…», «recovers abandoned checkouts step by step…» | Testi e tempi da approvare |
| 10 | Report commerciale settimanale; «qualificati» e «call» come indicatori | NON IMPLEMENTATO | — | Il report via email dopo la prova di Resend |
| 11 | Pianificatore del lavoro frequente (SLA, posta, HubSpot) | BLOCCATO DA CONFIGURAZIONI ESTERNE | `.github/workflows/crm-frequent-cron.yml` predisposto; `vercel.json` ha solo il giornaliero | Segreti `CRON_URL`/`CRON_SECRET` sul ramo predefinito oppure piano Vercel con cron frequenti |
| 12 | Ads e pixel | PARZIALMENTE IMPLEMENTATO | importazione della spesa e campagne in `marketing.ts` | Nessun pixel, per scelta, finché il titolare non decide |

## Prompt 12: SaaS B2B, white label, ProntoSito

| # | Requisito | Stato | Evidenza | Dipendenze / criticità |
|---|---|---|---|---|
| 1 | Roadmap, strati di separazione, tre modelli di servizio, condizioni per il secondo tenant | COMPLETATO E VERIFICATO | `docs/ROADMAP_SAAS_B2B_12.md` (documento) | — |
| 2 | Due tenant fittizi con marchio, onboarding manuale | NON IMPLEMENTATO | ADR 003 | Premessa del B2C stabile non soddisfatta |
| 3 | Marchio dinamico per tenant (token, logo, email) | NON IMPLEMENTATO | — | — |
| 4 | Mappatura dei domini lato server | NON IMPLEMENTATO | — | DNS e `proemios.studio`: decisione del titolare |
| 5 | Entitlements, quote, flag per tenant, posti | NON IMPLEMENTATO | — | — |
| 6 | Registro dei crediti AI idempotente | NON IMPLEMENTATO | — | — |
| 7 | Abbonamenti Stripe in test | NON IMPLEMENTATO | — | Autorizzazione del titolare |
| 8 | Prezzi 99/249/499/999 come ipotesi | BLOCCATO DA CONFIGURAZIONI ESTERNE | solo nel documento | Approvazione dei prezzi |
| 9 | Presentazione B2B separata | PARZIALMENTE IMPLEMENTATO | `/per-agenzie` (raccolta di richieste delle agenzie) | Nessuna pagina «Proemios Studio» |
| 10 | Integrazione ProntoSito | NON IMPLEMENTATO | — | — |

---

## Lacune da chiudere nel codice (senza configurazioni esterne)

Aggiornato in serata, dopo il lavoro dello stesso giorno. «Chiusa» vuol dire scritta e verificata in test o nel collaudo locale, non attiva in produzione.

| # | Lacuna | Stato | Dove |
|---|---|---|---|
| 1 | L'interfaccia non seguiva il perimetro del lancio | **Chiusa**: senza pagamento e contratti il preventivatore e le proposte mostrano «conferma con il team», non «acquista» | `dc2ab10`, `tests/assisted-sale.test.ts` |
| 2 | HubSpot non riceveva i lead senza il cron frequente | **Chiusa**: sincronizzazione subito dopo ogni richiesta (`after()`), con blocco contro i doppi giri, e nel lavoro giornaliero | `09d0577`, `tests/hubspot-sync.test.ts` |
| 3 | Fase e assegnazione non arrivavano in HubSpot | **Chiusa**: `lead.assigned` (solo con collegamento verificato) e `deal.stage_changed` (perdita → `closedlost`; «vinta» solo dall'incasso) | `6b3ad79` |
| 4 | Stato delle email fermo ad «accettato» | **Chiusa nel codice**: webhook Resend firmato (consegnato, rimbalzato, segnalato, in ritardo). Da configurare su Resend | `26faa00`, `docs/RESEND_PROEMIOS_IO.md` |
| 5 | Email duplicabili agli autori (`Date.now()` nella chiave) | **Chiusa**: chiave stabile per versione o decisione, test di idempotenza. Il testo neutro aveva già un test | `55de476` |
| 6 | Nessuna prova nel browser dell'area del venditore | **Chiusa in locale**: `scripts/collaudo-venditore.mjs`, 18/18. Ha trovato e fatto correggere due difetti reali | `87c6e5b`, `docs/lancio/COLLAUDO_VENDITORE.md` |
| 7 | Test mancanti | Limite per IP: **chiuso** (`tests/rate-limit.test.ts`). `withdrawalWait`: era già coperto. Banner dei consensi: **aperto** | `878ddcb` |
| 8 | Anti-spam dei moduli | **Già presente**: campo trappola `sito` nei moduli e rifiutato dal server (`lib/validation.ts`). La segnalazione dell'audit era sbagliata | — |
| 9 | Prestazioni al telefono (LCP 4,4–4,9 s) | **Aperta** | `app/pagine.css`, `app/layout.tsx` |
| 10 | Origine dei lead più leggibile in HubSpot | **Aperta** | `lib/platform/hubspot-sync.ts` |
| 11 | Rimandabili dopo il lancio limitato (recesso senza account, stati della proposta, reclami, Playwright in CI, report settimanale) | **Aperte**, come previsto | — |

Fatti nello stesso giorno, fuori da questo elenco:
- flag di produzione separati per pagamento, manoscritti, contratti, Ernesto e AI editoriale;
- guardia del portale HubSpot (`HUBSPOT_PORTAL_ID`) contro l'uso del portale Acathesis;
- collegamento verificato venditore ↔ responsabile HubSpot;
- Ernesto: analisi deterministica, azioni con token monouso, ciclo con strumenti, pannello e panoramica di oggi;
- backup cifrato con prova di ripristino isolata (`scripts/backup-db.sh`, `docs/BACKUP_RIPRISTINO.md`).
