# 08 · Checklist di lancio (cose che fai tu)

In ordine. Ogni passo ha la prova che dice se è fatto. La versione estesa è `docs/LAUNCH_CHECKLIST.md`.

## A. Anteprima collegata a servizi di prova

- [ ] Neon: un branch `staging` separato; la sua stringa in `DATABASE_URL` solo per *Preview*. Poi `RUN_MIGRATIONS_ON_PREVIEW=1`. Prova: le pagine di accesso non dicono più «in attivazione».
- [ ] `BETTER_AUTH_SECRET` (32+ caratteri, diverso dalla produzione), `APP_URL` e `BETTER_AUTH_URL` sull'indirizzo dell'anteprima.
- [ ] Resend: dominio `proemios.io` verificato aggiungendo **solo** i record SPF/DKIM che indica Resend, senza toccare gli MX della posta attiva (Namecheap Private Email o Google Workspace); `RESEND_API_KEY`, `EMAIL_FROM`.
- [ ] Stripe in modalità **test**: `STRIPE_SECRET_KEY` (sk_test), `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (pk_test), endpoint webhook verso `/api/webhooks/stripe` dell'anteprima e il suo `STRIPE_WEBHOOK_SECRET`.
- [ ] `BLOB_READ_WRITE_TOKEN`; poi carica un DOCX da più di 4 MB dall'area autore (è il percorso corretto oggi in CSP).
- [ ] HubSpot: private app con token solo per *Preview* e `HUBSPOT_SYNC_PREVIEW=1`.
- [ ] Link di condivisione dell'anteprima, poi `COLLAUDO_URL=<link> node scripts/collaudo-sito.mjs` e `scripts/collaudo-crm.mjs`: F01–F34 PASS, più pagamento test → webhook → ordine → progetto → fattura in coda, senza doppioni.

## B. Prima della produzione

- [ ] Approva o correggi i testi legali di `06-legale.md` (fornitori, ODR) e la data di aggiornamento.
- [ ] Decidi il destino del vecchio catalogo (`05-seo.md`).
- [ ] Visura aggiornata e revisione dei documenti legali da un professionista.
- [ ] Merge della PR di questo ramo dopo la revisione.

## C. Produzione

- [ ] Variabili di *Production*: Neon di produzione, segreto di accesso proprio, chiavi Stripe **live** ed endpoint webhook live con il suo segreto, Resend, Blob, `CRON_SECRET`, `FIC_*` (con `FIC_SEND_TO_SDI` spento finché non hai visto una fattura vera), HubSpot.
- [ ] Migrazioni in produzione solo dentro la finestra `PRODUCTION_MIGRATION_UNTIL`, con il backup indicato in `PRODUCTION_MIGRATION_BACKUP` se il database ha già dati.
- [ ] `PROEMIOS_PRODUCTION_READY=1` **e poi un nuovo deploy**: homepage, sitemap e fascia «Anteprima» sono generate al build.
- [ ] Dominio: `proemios.io` e `www` su Vercel, un solo reindirizzamento verso la forma scelta, HTTPS attivo.
- [ ] Email: SPF unico (unisci in un solo record gli `include` del provider di posta e di Resend), DKIM di entrambi, DMARC almeno `p=none` con un indirizzo per i rapporti.
- [ ] Monitoraggio: avvisi Vercel sugli errori delle funzioni; un controllo esterno su `/` e `/api/platform/me` (401 atteso).
- [ ] Backup: point-in-time restore di Neon attivo e una prova di ripristino su un branch.
- [ ] Analisi: se attivi GA4, imposta `NEXT_PUBLIC_GA4_MEASUREMENT_ID`, aggiorna `/cookie` e la privacy (Google), ridistribuisci e verifica che senza consenso non parta nessuna richiesta a Google.
- [ ] Search Console e Bing Webmaster sul dominio, invio della sitemap.
- [ ] Primo pagamento reale piccolo (un servizio a basso importo), poi rimborso: prova completa con soldi veri.

## Ripristino

«Promote» su Vercel del deployment precedente (immediato). Nel codice, `git revert` dei commit di questo ramo, dal più recente: nessuno tocca il database. Dettagli in `docs/ROLLBACK.md`.
