# Guida per chi lavora sul codice (persone e agenti)

Proemios è un'app Next.js 15 (App Router, React 19, TypeScript) con Postgres via Drizzle, Better Auth, Stripe Checkout + webhook, Resend (outbox), Fatture in Cloud, Vercel Blob, pdf-lib. Questo file dice dove stanno le cose, quali regole non si toccano e come si verifica.

## Comandi

- `npm ci` · `npm run typecheck` · `npm run lint` · `npm test` · `npm run build`
- Test di integrazione (`tests/platform.integration.test.ts`): PGlite in memoria, migrazioni SQL di `drizzle/` applicate in ordine, posta e file in cartelle temporanee. Nessun servizio esterno viene chiamato: Stripe e Fatture in Cloud sono simulati.
- Migrazioni: modificare `db/schema.ts` o `db/platform-schema.ts`, poi `DATABASE_URL=postgresql://x@localhost/x npx drizzle-kit generate --name <nome>`; mai `db:push` su dati reali.

## Mappa

| Area | File |
|---|---|
| Listino e calcolo prezzi | `config/pricing.ts`, `lib/pricing.ts` (unica fonte dei prezzi; nessun prezzo dal browser) |
| Stati commerciali, regola di acquistabilità, soglie sconto/rate | `lib/platform/commercial.ts` |
| Pipeline CRM (stati derivati + manuali) | `lib/platform/pipeline.ts`, `lib/platform/crm.ts` |
| Contratto (scheda d'ordine, condizioni versionate, PDF, recesso) | `lib/platform/contracts.ts`, `config/contract-terms.ts`, `lib/platform/pdf.ts` |
| Registro dei documenti legali, accettazioni distinte (registrazione / acquisto) con versione e impronta, bozze legali | `lib/legal/registry.ts`, `lib/platform/legal.ts`, tabella `platform_legal_acceptances` (migrazione `drizzle/0018_*`), `docs/legale/`, test `tests/legal-registry.test.ts` |
| Fascicolo del progetto (briefing collaborativo, versioni, approvazione di Alberto, gate prima delle lavorazioni AI) | `lib/platform/briefs.ts`, `components/platform/project-brief.tsx`, route `projects/:id/brief`, tabella `platform_project_briefs`, `docs/ROADMAP_06B_CONTRATTI.md` |
| Pagamenti, piano rate, rimborsi, webhook Stripe, creazione progetto | `lib/platform/payments.ts`, `lib/platform/schedule.ts`, `app/api/webhooks/stripe/route.ts` |
| Progetti e fasi | `lib/platform/projects.ts` |
| Promemoria e recuperi | `lib/platform/reminders.ts`, `lib/platform/recovery.ts` |
| Marketing (campagne, spesa, contatti, dashboard, bozze automazioni) | `lib/platform/marketing.ts`, `lib/platform/integrations.ts` |
| Attribuzione di sessione | `lib/attribution.ts`, `lib/attribution-client.ts`, `components/marketing/session-attribution.tsx` |
| Analytics con consenso | `lib/analytics.ts`, `components/marketing/analytics.tsx` |
| Brevo (predisposto) | `lib/platform/brevo.ts`, `app/api/webhooks/brevo/route.ts` |
| Lunghezza del testo: parole, battute, cartelle editoriali da 1.800 battute, pagine | `lib/length.ts`, `lib/word-count.ts` |
| Servizi aggiuntivi del preventivo: catalogo versionato `service-catalog`, calcolo puro di extra, IVA e percorso (con o senza videocall), dettagli salvati sul preventivo | `lib/service-catalog.ts`, `lib/platform/public-forms.ts` (`publicQuote`, `publicQuoteSettings`), `components/preventivo/*`, migrazione `drizzle/0016_quote_request_details.sql`, `docs/MVP_COMMERCIALE.md` |
| Consensi e preferenze di contatto: registro per finalità e canale, stato per persona, blocco delle promozioni, pagina preferenze, testi versionati | `lib/platform/consent.ts`, `lib/platform/preferences.ts`, `config/consent-texts.ts`, `components/moduli/scelte-contatto.tsx`, `app/preferenze`, migrazione `drizzle/0017_consent_records.sql`, `docs/CONSENT_MANAGEMENT.md` |
| Conservazione e cancellazione dei dati dei contatti (regola `retention-rules`, spenta finché non approvata) | `lib/platform/retention.ts`, `lib/retention-rules.ts`, `docs/DATA_RETENTION_POLICY.md` |
| Motivo del mancato acquisto indicato dal cliente | `publicQuoteFeedback` in `lib/platform/public-forms.ts`, `components/preventivo/motivo-feedback.tsx`, `docs/SALES_RECOVERY_WORKFLOW.md` |
| Homepage (redesign dicembre 2026): composizione server, nessun prezzo pubblico, CTA, Kalamos, consulenze; design token del sito pubblico | `components/home/home-page.tsx`, `components/home/hero-studio.tsx` (apertura «Un libro prende forma»), `app/design-system.css` (token), `app/home.css` (solo `.hp`), `app/area-autore.css` (area autore), identità e tavolozza della fase 3 (corallo, avorio, blu notte, prugna; famiglie `data-famiglia`, aree `data-area`) in `docs/IDENTITA_DI_MARCA.md` e `docs/design-fase-3/`, `docs/REDESIGN_HOMEPAGE.md`, test `tests/home-acceptance.test.ts`, `tests/home-leads.integration.test.ts`, `scripts/verify-deploy.mjs` (test L sull'URL pubblicato) |
| Fase 4, direzione artistica in prova: tre varianti della homepage (A Dark Editorial, B Literary Studio, C Contemporary Editorial), evoluzione del logo, fonti delle immagini; solo anteprima (`noindex`, 404 in produzione), la homepage pubblica non cambia | `app/varianti/*`, `components/home/varianti-foto.ts` (prop `variante` di `HomePage`, `foto` di `HeroStudio`), `public/images/fase4/`, `docs/design-fase-4/README.md`, `docs/design-fase-4/FONTI_IMMAGINI.md` |
| Homepage pubblica: proposta D «The Art of Publishing», approvata il 19 dicembre 2026 e servita su `/` (`app/page.tsx`): apertura con il solo libro impaginato e pulsanti grandi, segni dell'editor, correzione sopra la riga, anteprima del preventivatore senza prezzi, area autore esplorabile con dati di prova. Token `--a-*`, navbar e footer scuri per tutto il sito pubblico; pagine interne in `app/pagine.css` | `components/home/arte.tsx`, `components/home/arte-client.tsx`, `components/home/home-copy.ts`, `app/arte.css` (globale: token, testata, piè di pagina, `.hp-arte`), `app/pagine.css` (aperture e CTA delle pagine interne, pagine operative), `public/images/fase5/`, `docs/design-fase-5/README.md`, `docs/design-fase-5/FONTI_IMMAGINI.md`; le varianti A–C restano solo in `/varianti` (`noindex`, 404 in produzione) |
| Crediti e licenze delle immagini: inventario unico, pagina `/crediti` dal piè di pagina, collegamento discreto accanto alle foto (niente didascalie tecniche nell'apertura) | `lib/image-credits.ts`, `app/crediti/page.tsx`, `docs/design-fase-5/FONTI_IMMAGINI.md` |
| Progetti su misura (13 tipi: ricerca documentale, archivi, genealogia, biografie, romanzi da storie vere, libri d’impresa, LinkedIn, comunicazione, social, promozione artistica, comunicati, ufficio stampa, pubblicazione e promozione; più Studio «in arrivo»): briefing con tipo e volume, nessun prezzo automatico, valutazione commerciale e operativa prima del preventivo definitivo, avvertenza `limite` su ciò che non si garantisce; chiavi stabili (si aggiungono, non si rinominano) | `lib/custom-projects.ts`, `/contatti?motivo=progetto&tipo=…` (`publicContact`), `serviceAreas` e percorsi in `lib/editorial-content.ts`, `components/editorial/internal-pages.tsx` |
| Dettatura vocale: `NEXT_PUBLIC_DETTATURA` (vuoto = spenta, `locale` = solo riconoscimento sul dispositivo, `1` = anche il servizio vocale del browser); testo sempre modificabile, mai inviato da solo | `components/voice/use-dictation.ts`, `components/preventivo/voice-brief.tsx`, test `tests/dictation-flag.test.ts` |
| Posta: Workspace per le persone, Resend per il sito, HubSpot per le conversazioni (piano, MX invariati) | `docs/GOOGLE_WORKSPACE_MIGRAZIONE.md`, `docs/RESEND_PROEMIOS_IO.md` |
| Consulenze: catalogo versionato `consultation-catalog` senza prezzi predefiniti, richiesta da `/contatti?motivo=consulenza&tipo=…` | `lib/consultations.ts`, `app/contatti/page.tsx`, `components/moduli/modulo-contatto.tsx`, `publicContact` in `lib/platform/public-forms.ts` |
| WhatsApp Business (solo con numero confermato) | `lib/whatsapp.ts`, `components/marketing/whatsapp-button.tsx` |
| Statistiche gratuite dell'estratto, calcolate nel browser | `lib/local-stats.ts`, `components/analisi/statistiche-locali.tsx` |
| Punteggio dei contatti: motore puro, regola versionata `lead-score-rules`, salvataggio con i motivi e ricalcolo | `lib/crm-core/lead-score.ts`, `lib/platform/lead-scoring.ts`, migrazione `drizzle/0015_lead_score_detail.sql` |
| Analisi del manoscritto: estratto, output strutturato, report | `lib/ai.ts` (chiama `lib/platform/ai-client.ts`), `lib/metrics.ts`, `lib/platform/analysis.ts`, `components/analisi/report.tsx` |
| File caricati: tipo e struttura, contenuti attivi (macro, script, oggetti incorporati), antivirus esterno | `lib/platform/storage.ts`, `lib/platform/file-safety.ts` |
| Strumenti per assistenti (MCP, sola lettura, dietro `MCP_ENABLED`) | `lib/mcp/tools.ts`, `lib/mcp/server.ts`, `app/api/mcp/route.ts` |
| Magazine `/blog`: un solo sistema, `content/blog/*.mdx` con stato bozza/revisione/pubblicato; solo i pubblicati datati diventano pagine, sitemap, llms.txt e MCP; flusso redazionale e brief | `lib/blog.ts`, `app/blog/*`, `BlogPage`/`ArticleShell` in `components/editorial/internal-pages.tsx`, `docs/magazine/README.md`, test `tests/blog.test.ts` |
| SEO: metadata, dati strutturati, robots, sitemap, llms.txt | `lib/seo.tsx`, `app/robots.ts`, `app/sitemap.ts`, `app/llms.txt/route.ts` |
| HubSpot (CRM di Valerio ed Edgar, piano gratuito): client e tre proprietà personalizzate; coda persistente `hubspot_sync_jobs`, id permanenti `hubspot_links` (migrazione `drizzle/0020_*`), confronto degli stati con rilettura, conflitti segnalati e mai sovrascritti in silenzio, controllo giornaliero, pannello «Allineamento con HubSpot»; modalità CRM e ruoli ritirati | `lib/platform/hubspot.ts`, `lib/platform/hubspot-sync.ts`, `/api/platform/crm/hubspot-sync`, `lib/crm-mode.ts`, `docs/PROEMIOS_HUBSPOT.md`; test `tests/hubspot-sync.test.ts`, copione sul portale vero `tests/hubspot-collaudo.test.ts` (`HUBSPOT_COLLAUDO=lettura` o `scrittura`) |
| Permessi e ruoli | `lib/platform/permissions.ts`, `lib/platform/access.ts`, `lib/platform/realms.ts` |
| Router della piattaforma | `app/api/platform/[...path]/route.ts` |
| Interfacce | `components/platform/workspace.tsx` (team), `components/author/*` (autori) |
| CRM: nucleo riutilizzabile (funzioni pure: orari e SLA, assegnazione, attribuzione, doppioni, campi, pipeline, firme webhook, regole) | `lib/crm-core/*` |
| CRM: schema (contatti, aziende, trattative, assegnazioni, attribuzioni, profili, link, approvazioni, passaggio, configurazione, API) | `db/crm-schema.ts`, migrazione `drizzle/0012_crm_relations.sql` |
| CRM: contatto ↔ richiesta ↔ trattativa, eventi stabili | `lib/platform/crm-relations.ts` |
| CRM: instradamento, coda libera, scadenze ed escalation | `lib/platform/crm-routing.ts` (+ `inbound-routing.ts` come ingresso compatibile) |
| CRM: clienti, cronologia, doppioni e unione, viste salvate | `lib/platform/crm-contacts.ts` |
| CRM: trattative (tabella/Kanban, prossima azione, motivi di perdita) | `lib/platform/crm-deals.ts` |
| CRM: team (modelli di ruolo, profili, disattivazione) | `lib/platform/crm-team.ts` |
| CRM: attribuzione con istantanea, correzioni, prospetto provvigioni | `lib/platform/crm-attribution.ts` |
| CRM: preventivi assistiti, link protetti, eccezioni, acquisto da pacchetto | `lib/platform/crm-quotes.ts`, `app/api/public/proposta/*`, `app/proposta/[token]` |
| CRM: passaggio alla produzione, stati operativi, fasi, suggerimenti, coda reclamabile | `lib/platform/crm-handoff.ts` |
| CRM: bacheca «Il mio lavoro», riepilogo, assistenza, report | `lib/platform/crm-work.ts` |
| CRM: configurazione versionata, campi, modelli, notifiche | `lib/platform/crm-config.ts`, `lib/platform/crm-notify.ts` |
| CRM: API v1, chiavi a scopo, webhook firmati | `lib/platform/crm-api.ts`, `app/api/v1/[...path]` |
| CRM: router e interfaccia | `lib/platform/crm-router.ts` (`/api/platform/crm/...`), `components/platform/crm-views.tsx`, `components/platform/crm-settings.tsx` (Configurazione e Impostazioni CRM) |
| CRM: configurazione guidata, simulatore di assegnazione (stesso motore, nessuna scrittura) | `lib/platform/crm-setup.ts` |
| Attività automatiche: lavori frequente/giornaliero con blocco e registro | `lib/platform/automation.ts`, `app/api/cron/route.ts`, `app/api/cron/frequent/route.ts`, `lib/platform/cron-auth.ts`, migrazione `drizzle/0013_automation_runs.sql`, `.github/workflows/crm-frequent-cron.yml` (predisposto) |
| Perimetro del lancio: in produzione pagamento (`CHECKOUT_ENABLED`), manoscritti (`MANUSCRIPT_UPLOADS_ENABLED`) e accettazione delle proposte (`CONTRACT_ACCEPTANCE_ENABLED`) restano spenti finché il loro flag non vale 1; l'interfaccia lo legge dal server. L'analisi automatica del manoscritto segue anche `MANUSCRIPT_UPLOADS_ENABLED`. AI editoriale (`EDITORIAL_AI_ENABLED`) ed Ernesto (`ERNESTO_ENABLED`) hanno interruttori e tetti separati | `lib/platform/launch.ts`, test `tests/launch-scope.test.ts`, `docs/GO_NO_GO_LANCIO_LIMITATO.md` |
| Ernesto, assistente commerciale: regole deterministiche (segnali, priorità), azioni con token monouso, tetti in euro complessivo e per persona con consumo in `ernesto/status` e blocco al tetto (`ernestoCaps`, `ernestoBudget`), ciclo con strumenti coi permessi del venditore, pannello e panoramica di oggi; collegamento venditore ↔ responsabile HubSpot e guardia del portale (`HUBSPOT_PORTAL_ID`) | `lib/platform/ernesto/{insight,actions,agent}.ts`, `lib/platform/hubspot-owners.ts`, `components/platform/seller-views.tsx`, tabelle `crm_hubspot_owners`, `ernesto_actions`, `ernesto_messages` (migrazione `drizzle/0019_*`), test `tests/ernesto.test.ts`, `tests/studio.integration.test.ts`, `docs/ERNESTO.md` |
| Diagnostica delle integrazioni e stato delle migrazioni | `lib/platform/diagnostics.ts` |
| Backup cifrato del database e prova di ripristino isolata; rami di backup di Neon; email: webhook di consegna Resend (una volta per `svix-id`, avvisi `mail_problem`, spam → revoca delle promozioni) e procedura del dominio | `scripts/backup-db.sh`, `docs/BACKUP_RIPRISTINO.md`, `lib/platform/resend-webhook.ts`, `app/api/webhooks/resend/route.ts`, `docs/RESEND_PROEMIOS_IO.md` |
| Build su Vercel: migrazioni in anteprima con `RUN_MIGRATIONS_ON_PREVIEW=1`; in produzione solo dentro la finestra dichiarata `PRODUCTION_MIGRATION_UNTIL` (al massimo due ore) | `scripts/vercel-build.mjs` (script `vercel-build`), regola in `scripts/migration-plan.mjs` |
| Collaudo dei percorsi del sito nel browser (F01–F36, PASS solo a operazione completata), su server locale o anteprima | `scripts/collaudo-sito.mjs`, risultati e schermate in `docs/lancio/`, report `docs/RELEASE_REPORT_LANCIO.md` |
| Collaudo A–F su un'anteprima con account di prova | `scripts/collaudo-crm.mjs`, `docs/CRM_COLLAUDO.md`, prompt operativo `docs/PROMPT_COWORK_CRM.md` |
| Proemios 2.0: Document Studio (documento di lavoro, revisioni, versioni, consegne, DOCX con revisioni native) | `lib/platform/documents/service.ts`, `text.ts`, `ooxml.ts`, `router.ts` (`/api/platform/studio/...`), `db/document-schema.ts`, migrazione `drizzle/0014_document_studio.sql` |
| Proemios 2.0: motore editoriale AI (coda, porzioni, costi, budget) e client Anthropic | `lib/platform/documents/ai-engine.ts`, `lib/platform/ai-client.ts` (trasporto sostituibile nei test), `app/api/jobs/ai/route.ts` |
| Proemios 2.0: revisioni del cliente, cicli inclusi, controllo qualità | `lib/platform/documents/revisions.ts` |
| Proemios 2.0: cruscotto di produzione, adattatore Google Docs | `lib/platform/documents/production.ts`, `lib/platform/documents/google.ts`, `app/api/integrations/google/callback/route.ts` |
| Proemios 2.0: cabina di regia, marginalità, costi di progetto, home del venditore e assistente | `lib/platform/admin-dashboard.ts`, `lib/platform/crm-seller.ts`; interfacce `components/platform/studio-views.tsx`, `seller-views.tsx`, `components/author/documents.tsx` |
| Rilascio e revisione legale: checklist A–F, fascicolo per l’avvocato con inventario dei fornitori, bozza dell’informativa, report unico e verdetto | `docs/CHECKLIST_RILASCIO_DEFINITIVA.md`, `docs/legale/FASCICOLO_REVISIONE_LEGALE.md`, `docs/legale/informativa-privacy-bozza.md`, `docs/REPORT_UNICO_2026-12-22.md` |
| Documentazione operativa | per il lancio commerciale `docs/RELEASE_STATUS.md`, `docs/LAUNCH_CHECKLIST.md`, `docs/PROJECT_AUDIT.md`, `docs/PRICING_RULES.md`, `docs/DEPLOYMENT.md`, `docs/ROLLBACK.md`; `docs/*.md`, per Proemios 2.0 `docs/PROEMIOS_*.md`; , in particolare `docs/CONSEGNA_CRM_2026-10-17.md`, `docs/CRM_OPERATIVO.md`, `docs/CRM_ARCHITETTURA.md` |

## Regole che non si cambiano senza autorizzazione

- Prezzi e `DEPOSIT_RATE` (`config/pricing.ts`): nessuna modifica senza autorizzazione esplicita del proprietario. Gli sconti esistono solo entro le soglie della regola `purchase-rule`.
- Ogni autorizzazione è server-side: i permessi si controllano nel router/moduli con `demand`/`can`; nascondere un pulsante non autorizza niente.
- Il pagamento è confermato solo dal webhook Stripe firmato; mai dal ritorno del browser. Il progetto nasce solo con l'acconto verificato.
- Il contratto (scheda d'ordine + condizioni versionate) precede il pagamento; i testi legali nuovi restano in bozza (`docs/`) finché non vengono approvati.
- Nessuna email reale nei test, nessuna fattura reale, nessun invio su WhatsApp/SMS simulato: le attività su quei canali sono manuali e registrate.
- Nessun dato personale negli URL, nei link tracciati o negli eventi analytics; niente manoscritti o testi liberi verso strumenti pubblicitari.
- Niente nuove integrazioni LLM per funzioni che bastano regole deterministiche.
- Nessun token hardcoded; le credenziali stanno solo nelle variabili d'ambiente e l'interfaccia mostra solo "configurato / da collegare".
- CRM: «vinta» solo da incasso verificato; una trattativa in corso non si riassegna mai in automatico; l'attribuzione è un'istantanea all'accettazione e si corregge solo con una nuova versione autorizzata e motivata; i contatti non si uniscono sul solo nome; le chiavi API privilegiate non vanno nel frontend.
- HubSpot: ogni nuovo fatto commerciale che cambia fase, importo o responsabile emette un evento `crm_events`; una trattativa si dichiara allineata solo dopo la rilettura; niente file, testi, note del modulo o dati di fatturazione; nessuna quarta proprietà personalizzata senza contare quelle dell'account; la produzione (Alberto) non usa HubSpot e non vede importi.
- Configurazione CRM: ogni regola si salva da un'anteprima con versione nuova; ciò che i record usano (fasi, motivi, pacchetti nei link, opzioni dei campi) si archivia, non si elimina; le modifiche valgono da ora in avanti e non toccano proposte, contratti, attribuzioni o provvigioni esistenti. I valori predefiniti sono proposte: la configurazione guidata non dichiara pronto ciò che non è stato approvato.
- Cron: il lavoro giornaliero non si ripete nello stesso giorno; ogni lavoro passa da `runJob` (blocco e registro). Non dichiarare attivo il cron frequente finché un pianificatore non lo chiama (lo mostra la diagnostica).
- Un link a pacchetto non sottrae un cliente seguito da un altro venditore: la vendita diventa un conflitto da decidere.
- Un'azienda per installazione: non aggiungere `tenant_id` a metà e non presentare il prodotto come multi-azienda (vedi `docs/CRM_ARCHITETTURA.md`).
- Le migrazioni girano tutte in una transazione su un database nuovo: nei dati di migrazione confrontare i valori enum aggiunti nella stessa serie come testo (`"colonna"::text`).

- Documenti legali: solo i `published` del registro sono vincolanti; un testo pubblicato non cambia senza versione nuova (impronta nel test). Le bozze di `docs/legale` non si pubblicano senza revisione legale e approvazione del titolare.
- AI editoriale: Claude produce solo proposte; il testo cambia solo per decisione di una persona (nuova revisione con blocco ottimistico). Nessuna lavorazione parte senza `EDITORIAL_AI_ENABLED=1`, regole `ai-rules` approvate, incasso verificato, contratto e fascicolo del progetto approvato; una richiesta di revisione fuori contratto o senza cicli indicati non avvia mai lavorazioni. Il cliente non vede lavorazioni AI, costi, note interne o proposte del team. L'assistente commerciale restituisce solo bozze. Ogni chiamata registra il costo in `ai_usage`.
- Analisi del manoscritto: il testo dell'autore entra solo come dato nel messaggio utente; il modello non ha strumenti e non decide prezzi; l'estratto non supera il limite dichiarato nell'informativa (8.000 parole). Ogni criticità porta una citazione dal testo.
- File caricati: i contenuti attivi si rifiutano sempre, anche con l'antivirus. Senza antivirus DOCX e PDF si accettano solo con `UPLOAD_ALLOW_INSPECTED=1`; non cambiare questo predefinito e non presentare il controllo interno come un antivirus.
- Strumenti MCP: solo lettura, stesso motore dei prezzi del sito, nessun dato salvato e nessun manoscritto ricevuto. Gli strumenti che scrivono o leggono dati personali richiedono autenticazione e conferma.
- Servizi aggiuntivi: i prezzi vengono solo dal catalogo approvato (`service-catalog`); una voce senza prezzo resta «su preventivo» e non si inventano importi. Il browser non invia prezzi. Con servizi aggiuntivi o colloquio previsto il preventivo resta una stima. «Solo lavorazione umana» blocca le lavorazioni AI del progetto: non aggirare `humanOnlyProject`.
- Homepage: nessun prezzo o tariffa indicativa nell'HTML pubblico della homepage (test A); i prezzi si vedono solo nel preventivatore, calcolati dal server. Niente rotazioni o inclinazioni decorative in `app/home.css`. Le consulenze non mostrano importi finché `consultation-catalog` non ha `published: true` approvato; il pulsante WhatsApp usa solo il numero confermato dal titolare (`BRAND.whatsapp`, sostituibile con `NEXT_PUBLIC_WHATSAPP_NUMBER`, `off` lo spegne) e non conta il clic come conversazione. Dominio del sito ed email: `proemios.io`.
- Statistiche locali: il testo non lascia il browser; non presentarle come valutazione editoriale né come verifica dell'uso di AI.
- Consensi: nessun consenso privacy generico obbligatorio per rispondere a una richiesta; scelte promozionali separate per canale e mai preselezionate; ogni invio o contatto promozionale (automatico o manuale) passa da `promotionalAllowed` sul registro riletto subito prima; una revoca vale per la persona e non si sovrascrive con dati più vecchi; HubSpot riceve lo stato calcolato dal registro, mai dall'evento.
- Punteggio dei contatti: ordina il lavoro, non esclude nessuno e non usa dati personali irrilevanti; pesi e soglie solo dalla regola versionata.
- Nei test i servizi esterni restano simulati (`setAiTransport`, `setGoogleFetch`): non dichiararli verificati finché non sono provati con il servizio reale.

## Convenzioni

- Un modulo = un dominio; le funzioni handler hanno firma `(request, actor, id?)` e usano `readBody` con schemi zod `strict()`.
- Transazioni: dentro `getDb().transaction` usare solo `tx` (una sola connessione in test).
- Idempotenza: chiavi evento (`eventKey`) per outbox, registro e attività; `onConflictDoNothing` per i doppioni.
- Documentare in `docs/` ogni comportamento nuovo e distinguere sempre: scritto nel codice · verificato in test · attivo in produzione.
