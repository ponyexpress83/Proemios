# Collaudo del venditore (Edgar) in locale

Data: 21/12/2026 · script `scripts/collaudo-venditore.mjs` · risultato **18 PASS su 18**.

**Ambiente.** Server locale con la build del ramo, database nuovo e vuoto, «produzione» simulata (`VERCEL_ENV=production`, `PROEMIOS_PRODUCTION_READY=1`) con pagamento, accettazione dei contratti, manoscritti, Ernesto AI e AI editoriale **spenti**, HubSpot non collegato, email scritte in una cartella locale. Solo identità sintetiche `@collaudo.test`. Niente di questo è stato provato su un'anteprima o in produzione.

**Cosa prova.** Il percorso reale, senza scorciatoie nel database:
1. il titolare si registra, riceve il ruolo dal bootstrap controllato (`PROEMIOS_OWNER_EMAIL`) e attiva la verifica in due passaggi;
2. invita Edgar con il modello «Venditore» dall'API del team;
3. Edgar apre il link dell'email, crea il suo account, accetta l'invito: senza la verifica in due passaggi l'area venditore risponde 428; dopo l'attivazione ha il ruolo venditore;
4. una persona chiede un preventivo dal preventivatore: nasce la richiesta con la trattativa, arriva l'email commerciale, l'instradamento la assegna;
5. Edgar la vede in «Le mie vendite» e in «Ernesto · da guardare oggi», la apre e usa il pannello di Ernesto.

## Risultati

| Id | Prova | Esito | Nota |
|---|---|---|---|
| E01 | Titolare: accesso, ruolo dal bootstrap controllato e verifica in due passaggi | PASS |  |
| E02 | La registrazione pubblica non dà ruoli del team | PASS | area venditore: 404 |
| E03 | L'amministratore invita Edgar con il modello «Venditore» | PASS |  |
| E04 | Edgar accetta con il suo account, la verifica in due passaggi è obbligatoria | PASS | nuovo accesso 200; prima della MFA l'area venditore risponde 428 |
| E05 | Il token d'invito non si riusa | PASS | 403 |
| E06 | Richiesta dal preventivatore → lead e trattativa, notifica commerciale a Edgar | PASS | email interna: «Nuova richiesta di preventivo · Proemios»; stato estimate |
| E07 | Il titolare assegna il lead a Edgar | PASS | stato prima: assigned |
| E08 | Area di Edgar: il lead e la trattativa compaiono, Ernesto è indicato come spento | PASS |  |
| E09 | Ernesto senza AI: panoramica di oggi e analisi deterministica della trattativa | PASS | segnali: estimate_only; attribuzione "none" |
| E10 | Chat di Ernesto rifiutata finché AI non è approvata | PASS | 409 ERNESTO_OFF |
| E11 | Azione proposta: si esegue solo con conferma e token monouso | PASS | altra persona: 409; riuso: 409 |
| E12 | Permessi di Edgar: niente collegamenti HubSpot, configurazione o trattative altrui | PASS | 403, 403, 403, 403 |
| E13 | Collegamento HubSpot di Edgar: bloccato senza portale autorizzato (nessuna chiamata) | PASS | 409 HUBSPOT_NOT_CONFIGURED |
| U00 | Prima schermata di Edgar dopo l'accesso | PASS |  |
| U01 | «Le mie vendite» di Edgar con Ernesto «oggi» | PASS |  |
| U02 | Home di Edgar su telefono | PASS |  |
| U03 | Trattativa con il pannello di Ernesto | PASS |  |
| U04 | Titolare: persone del team e collegamento HubSpot | PASS | pannello HubSpot presente |

## Difetti trovati e corretti in questo collaudo

1. **Le richieste dal preventivatore non comparivano tra i «Nuovi contatti».** Con la sola stima automatica la fase è «preventivo in compilazione» e il gruppo contava solo «ricevuta»: la fonte principale dei lead del lancio restava fuori da ogni gruppo. Corretto in `lib/platform/crm-seller.ts`, con un test (fallisce senza la correzione).
2. **In modalità HubSpot (quella di produzione) la trattativa non si apriva.** I link di «Le mie vendite» e di Ernesto portavano alla scheda «Trattative», nascosta in modalità HubSpot. Ora la trattativa, con il pannello di Ernesto, si apre dentro «Le mie vendite» (`components/platform/seller-views.tsx`).

## Da sapere

- «Apri la scheda del cliente» nel dettaglio della trattativa porta alla scheda «Clienti», anch'essa nascosta in modalità HubSpot: il cliente si consulta in HubSpot. Non corretto.
- Un token di conferma sbagliato annulla quella proposta di Ernesto (chiusura in sicurezza): Edgar la richiede.
- Il collegamento di Edgar al suo responsabile HubSpot risponde «HubSpot non configurato» finché non ci sono token e id del portale Proemios: è il comportamento voluto (nessuna chiamata al portale sbagliato).

## Schermate

`docs/lancio/venditore/`: `edgar-oggi.png` (prima schermata), `edgar-vendite.png` e `edgar-vendite-390.png` (Le mie vendite, computer e telefono), `edgar-trattativa.png` (trattativa con Ernesto), `titolare-team.png` (persone del team e collegamento HubSpot).

## Ripetere

Database vuoto con le migrazioni, server con `PROEMIOS_TEST_RUN=1`, `PROEMIOS_TEST_MAIL_DIR`, `PROEMIOS_OWNER_EMAIL=valerio@collaudo.test`, `CRON_SECRET` qualsiasi e, per simulare la produzione, `VERCEL_ENV=production PROEMIOS_PRODUCTION_READY=1`; poi:

```bash
COLLAUDO_URL=http://127.0.0.1:3212 COLLAUDO_MAIL_DIR=<cartella email> COLLAUDO_OUT=docs/lancio/venditore \
COLLAUDO_DATABASE_URL=<database di collaudo> node scripts/collaudo-venditore.mjs
```
