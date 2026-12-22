# Lancio limitato «richieste e preventivi»: GO/NO-GO

> **Aggiornamento del 22 dicembre 2026 (`docs/REPORT_UNICO_2026-12-22.md`). Verdetto: NO-GO al lancio, GO sul codice.** I difetti di HubSpot del 21/12 sono corretti e provati sul simulatore. Restano le prove con i servizi veri e l'approvazione legale dell'informativa. **Questo aggiornamento prevale su tutto il testo sotto**, compresa l'ipotesi di partire senza HubSpot.

> **Aggiornamento del 21 dicembre 2026, sera (`docs/lancio/COLLAUDO_FINALE_2026-12-21.md`). Verdetto: NO-GO.** Il sito regge e il codice resta GO CON LIMITI, ma HubSpot dal primo giorno non è pronto: il piano gratuito ammette 10 proprietà e il codice ne crea 40, con perdite e riassegnazioni non trasmesse e possibili doppioni. Restano aperti anche l'informativa senza HubSpot, il webhook di Resend, le variabili di produzione e le prove che richiedono l'accesso del titolare (diagnostica, Edgar sull'anteprima, Neon). Dove il testo sotto dice altro, vale questo aggiornamento.

Aggiornato il 21 dicembre 2026, pomeriggio (consolidamento pre-lancio). Ramo `claude/proemios-complete-v1-w78xtx`, PR 35 in bozza. Nessun merge, nessun deploy, nessuna scrittura su dati reali.

**Verdetto: GO CON LIMITI sul codice; messa in linea NO-GO finché non passano tre verifiche esterne.**
1. Collaudo dell'anteprima con i commit di oggi.
2. Edgar invitato in produzione.
3. La tua decisione su HubSpot dal primo giorno.

Resend è verificato e l'email funziona. HubSpot può arrivare dopo: la sincronizzazione parte dagli eventi registrati, quindi nessun lead va perso.

| Esito | Condizione |
|---|---|
| **NO-GO** (oggi) | In produzione non esiste ancora l'account di Edgar e i commit di oggi non sono stati collaudati sull'anteprima (non raggiungibile da qui). Il dominio Resend è **verificato** dal 21/12 |
| **GO CON LIMITI** | Dominio Resend verificato · Edgar invitato, con la verifica in due passaggi · collaudo della sezione 4 superato sull'anteprima. Si accettano: HubSpot non ancora collegato, vendite confermate dal team, Ernesto senza AI |
| **GO** | Informativa privacy aggiornata con HubSpot e approvata (`docs/legale/FASCICOLO_REVISIONE_LEGALE.md`, §3). Anche HubSpot sul portale Proemios, con `HUBSPOT_PORTAL_ID`, Edgar collegato al suo responsabile e la sezione 4, punto 3 superata |

## 1. Cosa è attivo nel lancio limitato (deciso dal server, non dall'interfaccia)

In produzione ogni funzione critica ha il suo interruttore. Senza la variabile a `1` resta spenta (`lib/platform/launch.ts`, `docs/ENVIRONMENT_VARIABLES.md`).

| Funzione | Variabile | Nel lancio limitato |
|---|---|---|
| Pagamento online | `CHECKOUT_ENABLED` | spento: il preventivatore e le proposte dicono «conferma con il team» |
| Caricamento dei manoscritti e analisi automatica | `MANUSCRIPT_UPLOADS_ENABLED` | spento: anche con le chiavi configurate; `POST /api/analisi` risponde 403 |
| Accettazione online delle proposte | `CONTRACT_ACCEPTANCE_ENABLED` | spento: le condizioni di vendita non sono ancora approvate dal legale |
| AI editoriale | `EDITORIAL_AI_ENABLED` + regole `ai-rules` | spenta |
| Dettatura vocale | `NEXT_PUBLIC_DETTATURA` | spenta (vuoto) |
| Ernesto con AI (bozze, domande libere) | `ERNESTO_ENABLED` + `salesAssistant` e tetto (`salesMonthlyCapEur`, pilota proposto 50 €, e `salesUserMonthlyCapEur` a persona) | spento. Senza AI Ernesto funziona: segnali, priorità, azioni da confermare |

Attivi:
- homepage e servizi;
- preventivatore, con i prezzi calcolati dal server;
- richieste e contatti, compresi i progetti su misura (archivio, genealogia, autobiografia, impresa, comunicazione, ufficio stampa, Studio) senza prezzo automatico;
- pagina «Crediti e licenze» e pagina «Proemios Studio — in arrivo» (solo richieste di informazioni);
- Kalamos;
- email;
- area di Edgar con Ernesto senza AI.

HubSpot è attivo solo se collegato.

## 2. Collaudo eseguito oggi

**Pomeriggio, dopo il consolidamento.** Build di oggi con i flag di produzione, in locale:
- **collaudo del sito:** F01–F36 34 PASS · 0 FAIL · 2 NOT TESTED;
- **vitest:** 378/378;
- **axe WCAG 2.1 AA:** 0 violazioni su 10 pagine × 2 larghezze;
- **Kalamos:** nessuna richiesta di rete con il testo;
- **funzioni spente:** 403 all'accesso diretto;
- **dieci clienti sintetici:** tutti PASS (tabella in `docs/REPORT_UNICO_2026-12-21.md` §15);
- **Resend:** dominio verificato e due email di prova «delivered». Lo stato dice solo che il server le ha accettate, non che non siano finite nello spam.

Il mattino:

| Area | Come | Esito |
|---|---|---|
| Percorso del sito nel browser, F01–F36 | `scripts/collaudo-sito.mjs` sulla build di oggi **con i flag di produzione** (`VERCEL_ENV=production`, interruttori spenti), database nuovo, email in cartella | **34 PASS · 0 FAIL · 2 NOT TESTED** (F35 pagamento, F36 HubSpot reale) |
| Edgar, dall'invito alla trattativa | `scripts/collaudo-venditore.mjs`: invito dal titolare, verifica in due passaggi obbligatoria, lead dal preventivatore, assegnazione, «Le mie vendite», Ernesto senza AI, conferme monouso, permessi, schermate | **18/18 PASS** (`docs/lancio/COLLAUDO_VENDITORE.md`) |
| Difetti trovati dal collaudo di Edgar | 1. le richieste dal preventivatore non comparivano tra i «Nuovi contatti»; 2. in modalità HubSpot la trattativa non si apriva | **corretti**, con test |
| HubSpot | Guardia del portale: con un id diverso da `HUBSPOT_PORTAL_ID` non parte nessuna chiamata e non si consuma nessun evento. Assegnazioni e fasi arrivano sulla trattativa | PASS con HubSpot **simulato**; mai provato con il portale vero |
| Email | Notifiche a Edgar e al cliente; webhook di consegna e rimbalzo, firmato | PASS in cartella e con firma simulata; nessuna email reale inviata |
| Test automatici | vitest | **376/376 PASS** (41 file); typecheck, lint e build OK |
| Backup | `scripts/backup-db.sh` su dati sintetici: dump cifrato, ripristino in un database vuoto, righe identiche. Rifiuta la produzione, un database non vuoto e un file alterato | PASS in locale; mai eseguito su Neon |
| Accessibilità e sicurezza | axe sulle pagine commerciali e prove di sicurezza (rifatte stamattina sul commit `11b0b32`) | 0 violazioni; prove superate |

## 3. Cosa serve da Valerio

| # | Cosa | Perché | Guida |
|---|---|---|---|
| 1 | ~~Record DNS di Resend~~: **fatto**, dominio verificato. Resta da decidere il DMARC (casella per i rapporti) e da controllare a vista che le email non finiscano nello spam | Consegna affidabile | `docs/RESEND_PROEMIOS_IO.md`; posta delle persone: `docs/GOOGLE_WORKSPACE_MIGRAZIONE.md` (MX invariati) |
| 2 | **Invitare Edgar** dallo spazio del team (modello «Venditore»); Edgar attiva la verifica in due passaggi. Poi orari e capacità in Configurazione guidata → Assegnazione | Senza un venditore attivo le richieste vanno in coda al titolare | `docs/ERNESTO.md`, «Account di Edgar» |
| 3 | Su Vercel: `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_SALES` (Edgar), `EMAIL_OPERATIONS` (Alberto), `RESEND_WEBHOOK_SECRET`, `CRON_SECRET` | Email e moduli in produzione | `docs/ENVIRONMENT_VARIABLES.md` |
| 4 | Per il GO pieno: `HUBSPOT_PORTAL_ID=149747518` (Smart Content Srls, mai Acathesis 148973952) accanto alla chiave del servizio già impostata in anteprima; verifica in sola lettura e collegamento di Edgar al suo responsabile | Lead e trattative in HubSpot | `docs/PROEMIOS_HUBSPOT.md`, «Verifica sull'anteprima» |
| 5 | Prima della migrazione: ramo Neon `backup-pre-lancio-AAAAMMGG` e chiave `age` per la copia esterna | Ripristino verificato prima di toccare la produzione | `docs/BACKUP_RIPRISTINO.md` |
| 6 | Un nuovo token Vercel nelle impostazioni dell'ambiente di Claude (mai in chat) e l'host dell'anteprima consentito dalla rete, oppure Valerio esegue il collaudo della sezione 4 | Il token salvato risponde 403 e da qui non raggiungo l'anteprima | — |
| 7 | Una chiave Neon che veda il database di collaudo `proemios-pr35-collaudo` (facoltativa) | Quella attuale vede solo la produzione | `docs/BACKUP_RIPRISTINO.md` |

## 4. Collaudo da ripetere sull'anteprima con i servizi veri

Con identità sintetiche (una casella di prova di Proemios, mai clienti):

1. La diagnostica mostra l'email «configurata» e i cinque interruttori spenti.
2. Una richiesta dal preventivatore: l'email al cliente arriva alla casella di prova, la notifica arriva a Edgar, il webhook segna «consegnata».
3. (GO pieno) La richiesta arriva in HubSpot come contatto e trattativa assegnati a Edgar, senza doppioni se ripetuta. Una riassegnazione e una perdita si vedono sulla trattativa.
4. Edgar accede con la verifica in due passaggi, trova la richiesta in «Le mie vendite», la apre, usa Ernesto e imposta la prossima azione.
5. `scripts/collaudo-sito.mjs` sull'anteprima: F01–F34 PASS.
6. Si cancellano i record di prova.

Se passa: chiedo l'autorizzazione definitiva al merge e alla pubblicazione.

## 5. Criticità residue accettate

- Vendite confermate dal team: la proposta va per email o telefono e il pagamento avviene fuori dal sito, finché pagamento e contratti restano spenti.
- Ernesto senza AI: segnala e propone azioni, non scrive bozze.
- Telefono: LCP 4,4–4,9 s su rete lenta simulata. Accettabile, da migliorare.
- Il cron frequente non ha un pianificatore. HubSpot si aggiorna subito dopo ogni richiesta e una volta al giorno; i promemoria di scadenza partono con il lavoro giornaliero.
- «Apri la scheda del cliente» nel dettaglio della trattativa porta a una scheda nascosta in modalità HubSpot: il cliente si consulta in HubSpot.
- Il banner dei consensi non ha un test automatico (verificato a mano nel collaudo F).

## 6. Rilascio e rollback

**Rami.** PR 35 entra in `release/team-demo-2026-10-14`. La pubblicazione è una seconda PR verso il ramo di produzione `claude/kalamos-studio-phase-1-6z6xyw` (fermo a `16fe696`), che non cambio.

**Passi, solo con la tua autorizzazione:**
1. annotare il deployment di produzione attuale;
2. creare il ramo Neon di backup e verificarlo;
3. impostare su Vercel le variabili della sezione 3, lasciando spenti i cinque interruttori, con `PRODUCTION_MIGRATION_UNTIL` al massimo due ore avanti;
4. merge → build con le migrazioni additive (0019 compresa) → smoke test (`scripts/verify-deploy.mjs` e la sezione 4 sul dominio);
5. `PROEMIOS_PRODUCTION_READY=1` solo dopo lo smoke test, con il tuo sì.

**Rollback, dal più leggero:**

| Problema | Azione | Tempo |
|---|---|---|
| Una funzione dà problemi | rimettere a vuoto il suo interruttore (`CHECKOUT_ENABLED`, `ERNESTO_ENABLED`, …) | redeploy, minuti |
| HubSpot riceve dati sbagliati | togliere `HUBSPOT_ACCESS_TOKEN`: gli eventi restano e ripartono dopo | minuti |
| Email sbagliate | Cabina di regia → sospendere la manutenzione frequente | minuti |
| Il sito non va indicizzato | `PROEMIOS_PRODUCTION_READY=0` | redeploy |
| Errore del codice | Vercel → Instant Rollback al deployment precedente (le migrazioni sono additive), poi PR di revert, senza force push | minuti |
| Dati danneggiati | ripristino dal ramo Neon di backup; si perde ciò che è stato scritto dopo, quindi decide Valerio | < 1 ora |

Dettagli in `docs/ROLLBACK.md`.
