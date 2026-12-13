# Rilascio

Data: 12/12/2026. Procedura per portare in produzione il ramo del rilascio. Il passo per passo operativo, con le prove da raccogliere, è in `PROMPT_COWORK_LANCIO_OGGI.md`; variabili in `ENVIRONMENT_VARIABLES.md`; ritorno indietro in `ROLLBACK.md`.

**Niente di questa procedura è stato eseguito.** Produzione, migrazioni, dominio e unione nel ramo di produzione richiedono il tuo sì a ogni passo.

## Rami

| Ramo | Ruolo |
|---|---|
| `claude/kalamos-studio-phase-1-6z6xyw` | produzione (ramo predefinito). Non si cambia |
| `release/team-demo-2026-10-14` | rilascio: è ciò che si collauda sulla beta |
| `claude/proemios-complete-v1-w78xtx` | sviluppo; entra nel rilascio con una PR |
| PR #28 | rilascio → produzione |

Nessun force push. Ogni unione passa da una PR con il controllo `verify` verde.

## Prima di ogni rilascio

1. `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.
2. `npm audit --omit=dev`: nessun avviso critico.
3. Migrazioni nuove elencate: questo ciclo aggiunge `0015_lead_score_detail` e `0016_quote_request_details` (una colonna ciascuna, additive).
4. Anteprima del ramo del rilascio pronta su Vercel e CI verde.

## Beta (ambito *Preview*, ramo del rilascio)

1. Ramo Neon di backup del database della beta e lettura di prova.
2. Variabili obbligatorie impostate (vedi `ENVIRONMENT_VARIABLES.md`), con chiavi Stripe di test.
3. Migrazioni: `RUN_MIGRATIONS_ON_PREVIEW=1`, un redeploy, controllo nei log, poi rimozione della variabile.
4. Diagnostica: database e migrazioni «Verificato», fino alla `0016`.
5. Webhook Stripe di test verso la beta. Le anteprime richiedono l'accesso a Vercel: serve il segreto «Protection Bypass for Automation» nell'indirizzo del webhook, oppure un dominio di staging.
6. Prova generale: `PROMPT_COWORK_LANCIO_OGGI.md`, passo 5.

## Produzione

Nell'ordine, ciascuno con il tuo sì:

1. **Database.** Database o progetto Neon separato, in UE. Ramo di backup.
2. **Migrazioni.** Mai in automatico. Due strade: a mano con `npm run db:migrate` e il `DATABASE_URL` di produzione, oppure durante una build di produzione dentro una finestra dichiarata dal titolare: `PRODUCTION_MIGRATION_UNTIL` con data e ora ISO, al massimo due ore avanti. Scaduta la finestra le build non migrano più, anche se la variabile resta. Se il database contiene già dati la build si ferma finché `PRODUCTION_MIGRATION_BACKUP` non indica la copia di sicurezza verificata. Mai `db:push`. Mai `RUN_MIGRATIONS_ON_PREVIEW` in produzione: blocca la build.
3. **Variabili *Production*.** Chiavi live, segreti nuovi, `APP_URL=https://proemios.it`, `EDITORIAL_AI_ENABLED=0`, `FIC_SEND_TO_SDI=0`.
4. **Dominio.** `proemios.it` e `www` nel progetto Vercel; record DNS mostrati e approvati prima di salvarli.
5. **Unione della PR #28**, dopo aver controllato che contenga il commit collaudato sulla beta.
6. **Controlli dopo la pubblicazione:**
   - sito raggiungibile in HTTPS da una finestra anonima;
   - Diagnostica senza errori;
   - regole approvate in produzione (non si copiano dalla beta);
   - un acquisto reale di importo minimo, con rimborso, se lo decidi;
   - contatto, trattativa e attività presenti in HubSpot dopo la prima richiesta.
7. **Pianificatore.** Chiamata ogni 10–15 minuti a `/api/cron/frequent` con `Authorization: Bearer <CRON_SECRET>`. Dopo 30 minuti la Diagnostica mostra «Manutenzione frequente: in regola».
8. **Indicizzazione.** `PROEMIOS_PRODUCTION_READY=1` solo a checklist completata; poi verifica di `robots.txt`, sitemap, canonical e assenza del banner DEMO.

## Dopo il rilascio

- Controllo quotidiano della Diagnostica e delle code (email, fatture, HubSpot) nella prima settimana.
- Prima fattura controllata dal commercialista prima di accendere l'invio allo SdI.
- Prima analisi reale: confronto del costo registrato con la stima.
