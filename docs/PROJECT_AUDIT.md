# Proemios: audit del progetto per il lancio commerciale

Data: 12/12/2026. Obiettivo: versione utilizzabile con clienti reali entro lunedì 14/12 e campagne entro mercoledì 16/12.

**In sintesi.** Il codice delle funzioni bloccanti (P0) c'è ed è coperto da test. Ciò che impedisce di vendere è la configurazione esterna, ferma dal 12 novembre: la produzione mostra ancora la demo del 6 ottobre, non esiste un database di produzione e Stripe, email, archivio dei file e HubSpot non sono collegati in nessun ambiente.

Ogni voce distingue quattro livelli: scritto nel codice, verificato nei test (servizi simulati), verificato con il servizio reale, attivo in produzione.

## 1. Stato attuale

| Cosa | Stato verificato il 12/12 |
|---|---|
| Repository | `ponyexpress83/Proemios`, Next.js 15 (App Router), React 19, TypeScript, npm con lockfile |
| Database | Postgres su Neon con Drizzle; 15 migrazioni versionate (`drizzle/0000`–`0014`), tutte additive |
| Ramo di produzione | `claude/kalamos-studio-phase-1-6z6xyw`, commit `16fe696` del 6 ottobre: demo con banner, senza indicizzazione |
| Ramo del rilascio | `release/team-demo-2026-10-14`, commit `1338bd6` (PR #30 unita oggi) |
| PR di rilascio | #28 (release → produzione), in bozza |
| Test | 238 su 238 (17 file) sul ramo del rilascio; typecheck e lint puliti |
| Deployment | solo anteprime; l'ultima è del ramo del rilascio (12/12). Nessun deployment di produzione dal 6 ottobre |
| Vercel | il token usato il 12/11 è scaduto: oggi lo stato di variabili e domini **non è verificabile da qui**. Al 12/11: 11 variabili solo *Preview* sul ramo del rilascio, nessuna *Production*, dominio `proemios.it` non collegato |
| HubSpot | il connettore di questa sessione punta al portale **Acathesis** (148973952), da non usare per Proemios. Unico proprietario presente: Alberto Giusti. **Edgar non è in quel portale** |
| Kalamos AI | repository pubblico `ponyexpress83/Kalamos-AI`: candidatura PLAI e prototipo cliccabile senza inferenza reale (vedi §5) |

## 2. Funzioni esistenti

| Area | Dove | Livello |
|---|---|---|
| Sito pubblico: home, servizi (13 pagine), percorsi, come funziona, chi siamo, agenzie, guide (3 pubblicate; altre 12 scritte ma ancora in redazione, non indicizzate), contatti, legali | `app/`, `config/services.ts`, `lib/editorial-content.ts`, `content/blog` | nel codice; in produzione solo la versione demo |
| Preventivatore con prezzo calcolato sul server, tre pacchetti, servizio singolo | `components/preventivo`, `lib/pricing.ts`, `config/pricing.ts` | test |
| Raccolta dei contatti con provenienza (UTM, landing, referrer), consensi, anti-doppione | `lib/platform/public-forms.ts`, `lib/attribution.ts` | test |
| CRM interno: assegnazione, scadenze, proposte, eccezioni, provvigioni | `lib/platform/crm-*.ts` | test |
| HubSpot: contatto, trattativa, righe, attività dagli eventi; nessun doppione; ritentativi | `lib/platform/hubspot*.ts` | test con HubSpot simulato |
| Analisi del manoscritto (estratto, report, fascia di costo) | `lib/ai.ts`, `lib/platform/analysis.ts`, `app/analisi-manoscritto` | test con AI simulata; spenta finché non sono approvati fornitore e limiti |
| Contratto prima del pagamento, recesso, condizioni versionate | `lib/platform/contracts.ts` | test |
| Stripe: checkout, acconto 40%, saldo, rate, rimborsi a quattro occhi, contestazioni; conferma solo da webhook firmato e idempotente | `lib/platform/payments.ts` | test con eventi simulati |
| Fatture in Cloud: fattura a ogni incasso, senza doppioni, invio allo SdI spento per impostazione | `lib/platform/fic.ts`, `invoices.ts` | test con API simulata |
| Email transazionali con coda e ritentativi | `lib/platform/mail.ts`, `lib/email.ts` | test con trasporto su cartella |
| Area cliente: progetti, file, versioni, approvazioni, pagamenti, fatture, messaggi, revisioni | `components/author`, `lib/platform/projects.ts` | test |
| Produzione: passaggio, assegnazioni, Studio, AI editoriale, consegne, Definitiva dopo il saldo | `lib/platform/documents/*` | test |
| Ruoli e permessi lato server, codice a due passaggi per il team | `lib/platform/permissions.ts`, `access.ts` | test |
| File privati, scanner, caricamento diretto fino a 40 MB | `lib/platform/storage.ts`, `direct-upload.ts` | test con archivio su cartella |
| SEO: sitemap, robots, canonical, Open Graph, JSON-LD (Organization, Service, FAQ, Article, Breadcrumb), noindex sulle aree private | `lib/seo.tsx`, `app/sitemap.ts`, `app/robots.ts` | nel codice |
| Sicurezza: CSP, intestazioni, limiti di frequenza, registro di audit, diagnostica senza segreti | `next.config.mjs`, `lib/platform/*` | test |

## 3. Funzioni mancanti o parziali

| # | Mancanza | Priorità | Stima | Nota |
|---|---|---|---|---|
| 1 | Cartelle editoriali (1.800 battute): oggi si contano solo le parole | P0 | 0,5 g | fatto in questo ciclo |
| 2 | Punteggio dei contatti configurabile, con motivazione | P0 | 0,5 g | fatto in questo ciclo; prima era fisso e senza motivi |
| 3 | HubSpot: proprietà commerciali (punteggio, servizi, lunghezza, totale, provenienza, consenso) | P0 | 0,5 g | fatto in questo ciclo |
| 4 | Analisi: output strutturato, criticità con evidenza, gravità e confidenza, limite di parole configurabile, registro di token e costo | P0 | 1 g | fatto in questo ciclo |
| 5 | Crawler AI: ricerca distinta dall'addestramento; `llms.txt`; JSON-LD `WebSite` | P0 | 0,25 g | fatto in questo ciclo |
| 6 | Catalogo dei servizi modificabile dall'amministrazione come fonte unica dei prezzi | P1 | 3–4 g | oggi i prezzi sono in `config/pricing.ts`; spostarli nel database a due giorni dal lancio è un rischio non giustificato |
| 7 | Nuove tariffe a cartella e 20 servizi nuovi (traduzione, ufficio stampa, social, siti…) | **bloccato** | — | servono tariffe approvate e la conferma che il servizio è erogabile: vedi `PRICING_RULES.md` |
| 8 | Report dell'analisi in PDF | P1 | 0,5 g | |
| 9 | Publisher Match, Amazon Intelligence | P1 | 5+ g ciascuno | servono fonti verificate; nessun dato inventato |
| 10 | ChatGPT: server MCP con strumenti informativi | P1 | 1 g | primo passo fatto in questo ciclo, spento per impostazione |
| 11 | Meta Pixel e Conversions API, conversioni Google Ads | P1 | 1 g | GA4 con consenso c'è; servono gli account e l'aggiornamento della cookie policy |
| 12 | Programma referral per i clienti | P1 | 2 g | esiste l'affiliazione per i partner |
| 13 | Marketplace, toolkit, internazionale, abbonamenti, assistenti vocali | P2 | — | |

## 4. Problemi tecnici trovati

| Problema | Gravità | Stato |
|---|---|---|
| L'analisi chiedeva JSON a parole e lo isolava dal testo della risposta: fragile | media | sostituita dall'output strutturato |
| Punteggio dei contatti con pesi fissi nel codice, senza motivi né fasce | media | sostituito |
| `Kalamos-AI` è un repository **pubblico** e contiene documenti riservati (finanza, contatti) | alta, fuori da questo repository | da decidere: vedi §8 |
| CSP con `connect-src 'self'`: GA4 e pixel non funzionano finché non si aggiungono i loro domini | bassa | da fare quando si attivano |

## 5. Kalamos AI: cosa si può riusare

- Il repository `Kalamos-AI` contiene la candidatura PLAI (Gruppo Mondadori) e un prototipo dimostrativo con dati di esempio. Il README dichiara che **non fa inferenza in tempo reale**: non c'è un motore da integrare.
- Riusabile come riferimento: la struttura della scheda di lettura e le due schede di esempio su opere di pubblico dominio.
- Il motore di analisi di Proemios è già proprio (`lib/ai.ts`, `lib/metrics.ts`) e non importa codice da quel repository.
- **Da confermare dal titolare:** che il nome «Kalamos AI» e i materiali non siano vincolati dalla candidatura o ceduti a terzi. Da qui non è verificabile. Finché non è confermato, il sito chiama la funzione «Analisi del manoscritto».

## 6. Dipendenze esterne

| Servizio | Serve per | Variabili | Stato reale |
|---|---|---|---|
| Neon | database | `DATABASE_URL` | beta: presente al 12/11; produzione: **manca il database** |
| Vercel | hosting, cron giornaliero | — | produzione: nessuna variabile al 12/11 |
| Stripe | pagamenti | `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` | **non collegato**; account in creazione al 12/11 |
| Resend | email | `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_INTERNAL` | **non collegato**; dominio da verificare |
| Vercel Blob | file privati | `BLOB_READ_WRITE_TOKEN` | **non collegato** |
| Scanner dei file | DOCX e PDF | `FILE_SCANNER_URL`, `FILE_SCANNER_TOKEN` | **non scelto**: senza, solo TXT |
| HubSpot | CRM commerciale | `HUBSPOT_ACCESS_TOKEN`, `HUBSPOT_SALES_OWNER_EMAIL`, `HUBSPOT_OPS_OWNER_EMAIL` | **non collegato**; portale da indicare |
| Fatture in Cloud | fatture | `FIC_*` | non collegato; regole fiscali da validare con il commercialista |
| Anthropic | analisi e AI editoriale | `ANTHROPIC_API_KEY` | non collegato; termini e limiti di spesa da approvare |
| Pianificatore | lavoro ogni 10–15 minuti | `CRON_SECRET` | non attivo |

## 7. Rischi e blocchi

1. **Il 14/12 non è raggiungibile senza le credenziali.** Servono, nell'ordine: token Vercel, chiave Neon, chiavi Stripe, dominio Resend, portale e token HubSpot. Sono gli stessi blocchi del 12 novembre.
2. **Nessuna prova generale è mai stata eseguita su un ambiente con i servizi reali.** I test usano servizi simulati.
3. **Scanner dei file.** Senza, i clienti non possono caricare DOCX o PDF.
4. **Fisco.** Regime IVA e condizioni di fatturazione vanno validati dal commercialista prima di incassare.
5. **Testi legali.** Privacy (fornitori AI, HubSpot, scanner), condizioni e clausola di approvazione tacita vanno rivisti da un legale.
6. **Tariffe.** Le ipotesi a cartella differiscono molto dal listino attivo: vedi `PRICING_RULES.md`.

## 8. Decisioni che spettano al titolare

| Decisione | Perché serve |
|---|---|
| Nuovo token Vercel e chiave Neon | per configurare beta e produzione |
| Account Stripe e chiavi | pagamenti |
| Portale HubSpot di Proemios ed email HubSpot di Edgar e Alberto | il responsabile si assegna per email, non per id inventati |
| Scanner dei file o lancio con caricamento via email | file dei clienti |
| Listino: confermare quello attivo o approvare le tariffe a cartella | nessuna tariffa nuova va al checkout senza approvazione |
| Visibilità del repository `Kalamos-AI` | contiene documenti riservati ed è pubblico |
| Uso del nome «Kalamos AI» | da verificare rispetto alla candidatura PLAI |
| Crawler di addestramento AI: ammessi o bloccati | oggi ammessi; `ROBOTS_BLOCK_AI_TRAINING=1` li blocca |

## 9. Piano

| Quando | Cosa | Chi |
|---|---|---|
| 12/12 | Audit, miglioramenti P0 nel codice, documentazione | sviluppo (questo ciclo) |
| 13/12 | Credenziali, beta completa, migrazioni, prova generale con Stripe in modalità test | titolare con Cowork (`PROMPT_COWORK_LANCIO_OGGI.md`) |
| 14/12 | Database e variabili di produzione, dominio, unione della PR #28, controlli | titolare, con conferma a ogni passo |
| 15/12 | Primo acquisto reale di importo minimo, HubSpot verificato, pianificatore attivo | titolare |
| 16/12 | Indicizzazione e campagne | titolare |
| Dopo | P1: catalogo amministrabile, PDF del report, MCP pubblicato, pixel, referral | sviluppo |
