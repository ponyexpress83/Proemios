# Checklist di rilascio definitiva: lancio limitato «richieste e preventivi»

Aggiornata il 21 dicembre 2026 (PR 35, ramo `claude/proemios-complete-v1-w78xtx`). Decisione del titolare: **HubSpot funzionante dal primo giorno**, un solo sistema commerciale per Edgar.

Al lancio il sito deve: presentare i servizi, raccogliere le richieste, dare preventivi indicativi, far gestire a Edgar le trattative. Niente checkout, niente conclusione automatica dei contratti, niente caricamento dei manoscritti, niente lavorazioni AI senza autorizzazione specifica.

Legenda: ✅ fatto e verificato · 🟡 scritto, da verificare con il servizio vero · ⬜ da fare.

## A. Disponibile al lancio

| Funzione | Dove | Stato |
|---|---|---|
| Homepage «The Art of Publishing», nessun prezzo pubblico | `/` | ✅ test A, collaudo F01–F36 |
| Sette aree del catalogo, servizi a listino e su misura | `/servizi`, `serviceAreas` | ✅ |
| Percorsi, compresi archivio di famiglia e comunicazione professionale | `/percorsi/*` | ✅ |
| Preventivatore con stima calcolata dal server | `/preventivo` | ✅ F01–F36 |
| Progetti su misura: 13 tipi più Studio «in arrivo», volume indicativo, nessun prezzo, valutazione commerciale e operativa prima del preventivo definitivo, avvertenze su ciò che non si garantisce | `/contatti?motivo=progetto&tipo=…`, `lib/custom-projects.ts` | ✅ in test e in locale; 🟡 sull'anteprima |
| Consulenze senza importi | `/contatti?motivo=consulenza` | ✅ |
| Kalamos, statistiche nel browser senza registrazione | `/analisi-manoscritto` | ✅ 0 richieste di rete |
| Crediti e licenze delle immagini | `/crediti` | ✅ |
| Richieste instradate a Edgar, notifiche al cliente e al team | Resend, `EMAIL_SALES` | ✅ in cartella; 🟡 consegna reale e spam |
| HubSpot: contatti e trattative dal registro eventi, guardia del portale 149747518 | `lib/platform/hubspot*.ts` | ✅ simulato; 🟡 portale vero |
| Edgar: richieste, trattative, qualificazione, preventivi assistiti, follow-up, prossime azioni, passaggio ad Alberto | spazio del team, «Il mio lavoro» | ✅ collaudo locale 18/18; 🟡 anteprima |
| Ernesto senza AI: segnali, priorità, trattative ferme, proposte di prossima azione, azioni con conferma monouso | `lib/platform/ernesto/*` | ✅ |
| Consensi per finalità e canale, pagina preferenze | `/preferenze` | ✅ |
| WhatsApp con il numero confermato | `BRAND.whatsapp` | ✅ |

## B. Solo in collaudo (anteprima, dati sintetici)

| Verifica | Chi | Stato |
|---|---|---|
| Accesso all'anteprima protetta con un token Vercel nelle impostazioni dell'ambiente, senza togliere la protezione | Valerio / Cowork | ⬜ |
| HubSpot in sola lettura: portale, pipeline, proprietà, utenti e automazioni letti; restano autenticazione e permessi della chiave e collegamento di Edgar | Valerio (accesso alla diagnostica) | 🟡 **limite di 10 proprietà da risolvere** |
| HubSpot, scrittura controllata: un contatto e una trattativa sintetici, dopo aver controllato i workflow attivi; doppioni, errori, ripresa delle sincronizzazioni fallite; poi archiviazione | Cowork, con il sì di Valerio | ⬜ |
| Edgar da capo a fondo sull'anteprima, con verifica in due passaggi | Valerio ed Edgar (accesso) | ⬜ (locale ✅ 18/18) |
| Consegna delle email: preventivo al cliente in Posta in arrivo, SPF e DKIM pass ✅; notifica a Edgar consegnata, casella da controllare; webhook di rimbalzo non creato | Edgar, Valerio | 🟡 |
| Lighthouse su homepage, preventivatore, contatti (telefono e desktop) | locale ✅ · anteprima ⬜ | 🟡 |
| Ripristino Neon sul progetto di collaudo, isolato | Valerio (accesso a Neon) | ⬜ |
| Ufficio stampa e gli altri 13 tipi ✅ in locale; percorsi nuovi, CTA, crediti, Studio ✅ sull'anteprima; invio dei moduli sull'anteprima da fare dopo aver confermato `HUBSPOT_SYNC_PREVIEW` spenta | Valerio | 🟡 |
| Funzioni spente: checkout 403, analisi 403, accettazione 503, caricamento nascosto e rifiutato | locale ✅ · anteprima ⬜ | |

Prompt operativo: `docs/PROMPT_COWORK_COLLAUDO_FINALE.md`.

## C. Più avanti

- Pagamento online (`CHECKOUT_ENABLED`) e accettazione delle proposte (`CONTRACT_ACCEPTANCE_ENABLED`), dopo il legale.
- Caricamento dei manoscritti nell'area autore (`MANUSCRIPT_UPLOADS_ENABLED`), con antivirus o decisione esplicita su `UPLOAD_ALLOW_INSPECTED`.
- AI editoriale (`EDITORIAL_AI_ENABLED` e regole `ai-rules`).
- Ernesto con AI: pilota proposto di **50 € al mese**, tetto per persona, consumo nel pannello e nella cabina di regia, blocco al tetto anche a metà conversazione (`salesMonthlyCapEur`, `salesUserMonthlyCapEur`, `usdPerEur` nelle regole `ai-rules`). Si accende solo con `ERNESTO_ENABLED=1` e le regole approvate dal titolare; le azioni e le comunicazioni restano da confermare da Edgar.
- Dettatura vocale (`NEXT_PUBLIC_DETTATURA`).
- Proemios Studio white label: resta «in arrivo».
- Brevo e invii promozionali.

## D. Serve Valerio

| # | Cosa | Guida |
|---|---|---|
| 1 | Token Vercel (team, 7 giorni) e chiave HubSpot salvati nelle impostazioni dell'ambiente, mai in chat | `docs/PROMPT_COWORK_COLLAUDO_FINALE.md`, Parte A |
| 2 | Sì alla scrittura di prova in HubSpot, dopo la verifica dei workflow | `docs/PROEMIOS_HUBSPOT.md` |
| 3 | Invito di Edgar in produzione dopo l'autorizzazione al rilascio e prima dell'apertura al pubblico; Edgar attiva la verifica in due passaggi | `docs/ERNESTO.md` |
| 4 | Variabili di produzione: `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_SALES`, `EMAIL_OPERATIONS`, `RESEND_WEBHOOK_SECRET`, `CRON_SECRET`, `HUBSPOT_ACCESS_TOKEN`, `HUBSPOT_PORTAL_ID=149747518` | `docs/ENVIRONMENT_VARIABLES.md` |
| 5 | Posta: migrazione a Workspace, casella di Edgar, `info@` condivisa (facoltativa), `dmarc@` come alias, DMARC in sola osservazione. I DNS li cambia Valerio | `docs/GOOGLE_WORKSPACE_MIGRAZIONE.md`, `docs/RESEND_PROEMIOS_IO.md` |
| 6 | Ramo Neon di backup prima della migrazione di produzione, chiave `age` | `docs/BACKUP_RIPRISTINO.md` |
| 7 | Approvazione delle regole `ai-rules` per Ernesto, solo quando si decide di accenderlo | sopra, C |
| 8 | Autorizzazione al merge e alla pubblicazione, dopo il report GO/NO-GO finale | `docs/GO_NO_GO_LANCIO_LIMITATO.md` |
| 9 | HubSpot: restare sul piano gratuito riducendo le proprietà a 10, oppure passare a un piano a pagamento; fasi `HUBSPOT_DEAL_STAGE_LEAD=6611107035` e `HUBSPOT_DEAL_STAGE_ACCEPTED` | `docs/lancio/COLLAUDO_FINALE_2026-12-21.md` |
| 10 | Webhook di Resend e `RESEND_WEBHOOK_SECRET` | `docs/RESEND_PROEMIOS_IO.md` |

## E. Serve il legale

Fascicolo: `docs/legale/FASCICOLO_REVISIONE_LEGALE.md`.

| # | Cosa | Blocca |
|---|---|---|
| 1 | **Informativa privacy da allineare ai trattamenti reali: manca HubSpot** (e Google Workspace quando parte); punteggio dei contatti; analisi AI dichiarata ma spenta | **il lancio con HubSpot** |
| 2 | Testi di consenso e cookie policy (GA4 con consenso) | il lancio |
| 3 | Condizioni generali di vendita e allegati per categoria di servizio | accettazione e checkout |
| 4 | Recesso, termini di utilizzo, riservatezza dei manoscritti, metodologia e AI | le rispettive funzioni |
| 5 | Domande aperte: genealogia e dati di terzi, diritti sui testi del ghostwriter, persone riconoscibili nei romanzi da storie vere, servizi senza risultato garantito | allegati e proposte |

## F. Ritorno indietro

| Problema | Azione | Tempo |
|---|---|---|
| Una funzione dà problemi | rimettere a vuoto il suo interruttore e ridistribuire | minuti |
| HubSpot riceve dati sbagliati | togliere `HUBSPOT_ACCESS_TOKEN`: gli eventi restano in coda e ripartono dopo | minuti |
| Email sbagliate | Cabina di regia → sospendere la manutenzione frequente | minuti |
| Il sito non va indicizzato | `PROEMIOS_PRODUCTION_READY=0` | ridistribuzione |
| Errore del codice | Vercel → Instant Rollback al deployment precedente (migrazioni additive), poi PR di revert, senza force push | minuti |
| Dati danneggiati | ripristino dal ramo Neon di backup; decide Valerio cosa si perde | meno di un'ora |
| Dominio | gli instradamenti del dominio non si cambiano senza Valerio | — |

Dettagli: `docs/ROLLBACK.md`.

## Verdetto oggi

**Codice: GO CON LIMITI. Lancio: NO-GO** finché non sono chiusi la sezione B (anteprima, HubSpot vero, Edgar, email, Lighthouse, Neon) e il punto E1 (informativa con HubSpot). Il report finale arriva quando il collaudo di Cowork è concluso; solo allora chiederò l'autorizzazione alla pubblicazione.
