# Report unico · 21 dicembre 2026

Ramo `claude/proemios-complete-v1-w78xtx` (PR 35, in bozza), ultimo commit `68b01de`. Nessun merge, nessun deploy, nessuna scrittura su dati reali, nessuna email a clienti, nessuna modifica al portale HubSpot di Acathesis.

Legenda: **scritto** = nel codice · **verificato** = in test o in collaudo locale · **attivo** = in produzione. Oggi nulla di nuovo è attivo in produzione.

## 1. Stato dei prompt

Dettaglio per requisito in `docs/AUDIT_ROADMAP_2026-12-21.md`: 166 requisiti, 93 completati e verificati alla mattina. In giornata sono state chiuse 7 delle 10 lacune risolvibili senza configurazioni esterne.

| Prompt | Stato |
|---|---|
| 01 Homepage e percorsi | completato e verificato (F01–F14) |
| 02 Sicurezza | completato e verificato |
| 03 Architettura e permessi | completato per un'azienda per installazione; multi-tenant non implementato (scelta) |
| 04 Vault e Kalamos | Kalamos verificato; antivirus e Blob bloccati da configurazioni esterne |
| 05 Preventivatore, lead, HubSpot | verificato in locale; HubSpot **bloccato**: manca il portale Proemios |
| 06 Area autore, Stripe, fatture | scritto e verificato in test; **spento** in produzione (pagamento) |
| 06B Contratti e fascicolo | parziale: registro legale e accettazioni separate verificati; testi legali in bozza, non pubblicati |
| 07 Motore AI | scritto e verificato con trasporto simulato; **spento** in produzione |
| 08 Studio e Alberto | scritto e verificato in test; lavorazioni reali spente |
| 09 Collaudo e launch gates | verificato in locale (F01–F36 con i flag di produzione); sull'anteprima **bloccato** (token Vercel scaduto) |
| 10 Magazine e SEO | verificato |
| 11 MCP, tracciamento, KPI | parziale |
| 12 SaaS B2B e white label | non implementato, per scelta: non ritarda il B2C |
| Ernesto | scritto e verificato in test e nel collaudo di Edgar; parte AI spenta finché non approvi regole e tetto |

## 2. Funzionalità realizzate oggi

- **Interruttori separati** per pagamento, manoscritti, contratti, Ernesto e AI editoriale, ciascuno con tetto e registro propri.
- **HubSpot:**
  - guardia del portale: l'app opera solo sull'id `HUBSPOT_PORTAL_ID` e non parte nessuna chiamata altrove;
  - collegamento verificato venditore ↔ responsabile;
  - lead inviati subito dopo ogni richiesta;
  - riassegnazioni e cambi di fase portati sulla trattativa.
- **Ernesto:** analisi senza AI (segnali, priorità, casi A–F), azioni eseguite solo con conferma e token monouso, ciclo con strumenti che usano i permessi del venditore, pannello nella trattativa e panoramica di oggi.
- **Lancio limitato nell'interfaccia:** senza pagamento e contratti compare «conferma con il team», non «acquista».
- **Resend:** id del messaggio salvato; webhook firmato per consegne, rimbalzi e segnalazioni; procedura del dominio con i record reali.
- **Avvisi agli autori:** niente email doppie ai ritentativi.
- **Backup** cifrato con prova di ripristino isolata.
- **Due correzioni dal collaudo di Edgar:** «Nuovi contatti» e apertura della trattativa in modalità HubSpot.

## 3. Funzionalità verificate

- vitest **376/376**, typecheck, lint e build;
- collaudo del sito **34 PASS · 0 FAIL · 2 non provabili qui**, con i flag di produzione;
- collaudo di Edgar **18/18**;
- backup e ripristino su dati sintetici.

I servizi esterni (HubSpot, Resend, Stripe, Anthropic) sono **simulati** in tutte le prove.

## 4. Funzionalità incomplete

- HubSpot reale e Resend reale (configurazioni esterne).
- Testi legali definitivi; accettazione online delle proposte.
- Pagamento in produzione.
- Ernesto con AI (servono le tue regole e il tetto di spesa).
- Banner dei consensi senza test automatico.
- LCP al telefono 4,4–4,9 s.
- Origine dei lead in HubSpot più leggibile.
- White label (Prompt 12).

## 5. Test

| Suite | Esito |
|---|---|
| vitest (41 file) | 376/376 PASS |
| `scripts/collaudo-sito.mjs` F01–F36, «produzione» simulata in locale | 34 PASS, 0 FAIL, 2 NOT TESTED (pagamento, HubSpot reale) |
| `scripts/collaudo-venditore.mjs` | 18/18 PASS, con schermate in `docs/lancio/venditore/` |
| `scripts/backup-db.sh` | ripristino con righe identiche (84 tabelle); 3 rifiuti di sicurezza PASS |
| axe, accessibilità | 0 violazioni sulle pagine commerciali (mattina) |
| Sicurezza: autorizzazioni, origine, prezzi dal browser, intestazioni | PASS (mattina); permessi di Edgar 403 sulle azioni riservate (oggi) |

Non eseguiti: collaudo sull'anteprima Vercel; prove con i servizi veri; Lighthouse ripetuto.

## 6. Commit e PR

PR 35, in bozza: https://github.com/ponyexpress83/Proemios/pull/35. 17 commit oggi, da `d19f1e8` a `68b01de`, ognuno reversibile da solo.

## 7. Problemi risolti

- L'interfaccia proponeva l'acquisto anche quando il server lo rifiutava.
- HubSpot non riceveva i lead senza un pianificatore.
- Le fasi e le assegnazioni non arrivavano in HubSpot.
- Lo stato delle email si fermava ad «accettato».
- Gli avvisi agli autori potevano partire due volte.
- Le richieste dal preventivatore restavano fuori dai «Nuovi contatti» di Edgar.
- In modalità HubSpot la trattativa non si apriva.
- Una sola variabile accendeva tutto: ora c'è un interruttore per funzione.

## 8. Criticità residue

- Email ferme: dominio Resend «failed».
- Il portale HubSpot collegato a Claude è quello di Acathesis e non va usato. Manca quello di Proemios.
- Neon conserva la cronologia per sole 6 ore e non ha un ramo di backup.
- Il cron frequente non ha un pianificatore (attenuato: HubSpot si aggiorna subito e ogni giorno).
- «Apri la scheda del cliente» porta a una scheda nascosta in modalità HubSpot.
- Il token Vercel è scaduto: non posso verificare l'anteprima.

## 9. Configurazioni esterne

Sono quelle della sezione 3 di `docs/GO_NO_GO_LANCIO_LIMITATO.md`:
- record DNS di Resend e variabili email;
- invito di Edgar;
- portale HubSpot di Proemios, con token e id;
- ramo Neon di backup e chiave `age`;
- nuovo token Vercel.

## 10. Decisioni per Valerio

1. Portale HubSpot di Proemios: nuovo portale gratuito o esistente? Serve un posto Sales per Edgar?
2. DMARC: casella per i rapporti.
3. Ernesto con AI: approvare le regole `ai-rules.salesAssistant` e il tetto mensile `salesMonthlyCapUsd`, oppure lasciarlo senza AI al lancio.
4. Testi legali: revisione e pubblicazione (condizioni di vendita, recesso).
5. Lancio GO CON LIMITI, senza HubSpot all'inizio, sì o no.
6. Dove conservare le copie cifrate del database.

## 11. Stima dei costi

Indicativa; i prezzi vanno controllati sui listini attuali.

| Voce | Lancio limitato |
|---|---|
| Vercel, Neon | piani attuali; il ramo di backup occupa solo i dati che cambiano |
| Resend | il piano gratuito copre i volumi iniziali (un dominio) |
| HubSpot | CRM gratuito; eventuali posti Sales a pagamento solo se servono, da decidere |
| Anthropic (Ernesto) | zero finché è spento; poi non oltre il tetto mensile che fissi tu |
| `age`, `pg_dump` | gratuiti |

## 12. Piano di lancio

1. Tu: DNS di Resend, invito di Edgar, variabili su Vercel.
2. Collaudo sull'anteprima (sezione 4 del GO/NO-GO).
3. Esito GO CON LIMITI → la tua autorizzazione → ramo Neon di backup → merge → smoke test → `PROEMIOS_PRODUCTION_READY=1`.
4. Poi HubSpot (GO pieno), Ernesto con AI, testi legali e pagamento, una funzione alla volta con il suo interruttore.

## 13. Rollback

Dal più leggero: spegnere l'interruttore della funzione → togliere il token HubSpot → sospendere la manutenzione → Instant Rollback di Vercel → ripristino dal ramo Neon. Tabella completa in `docs/GO_NO_GO_LANCIO_LIMITATO.md` §6 e in `docs/ROLLBACK.md`.

## 14. Prossime attività

Senza bisogno di te:
- test del banner dei consensi;
- LCP al telefono;
- origine dei lead in HubSpot;
- scheda cliente in modalità HubSpot.

Con te:
- collaudo sull'anteprima;
- HubSpot;
- regole di Ernesto;
- testi legali.
