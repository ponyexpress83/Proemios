# 00 · Mappa del sistema (20 dicembre 2026)

Ramo `prelaunch/qa`, partito da `8111c92`: è il commit dell'anteprima `proemios-r39lf1ih6-valerio-gestri-s-projects.vercel.app` (ramo `claude/proemios-complete-v1-w78xtx`). La mappa completa per area è in `AGENTS.md`; qui c'è solo ciò che serve al collaudo.

## Stack verificato sul repository

Next.js 15.5.29 (App Router, React 19), TypeScript, Tailwind 4, Postgres con Drizzle e driver `pg` (Neon in produzione), Better Auth, Stripe Checkout con webhook, Resend con coda in uscita, Vercel Blob, Fatture in Cloud, HubSpot, Anthropic (spento di default). Funzioni a Francoforte (`fra1`), un cron giornaliero (`/api/cron`, 05:00 UTC).

## Superficie

| Cosa | Quante | Note |
|---|---|---|
| Pagine (`page.tsx`) | 44 | 71 URL distinti raggiunti dal crawler partendo da `/` |
| API route | 23 | più il router `/api/platform/[...path]` (CRM, studio, progetti) e `/api/v1/[...path]` (API a chiavi) |
| Migrazioni SQL | 18 | applicate da zero su Postgres 16 locale senza errori |
| Variabili d'ambiente lette dal codice | 87 | quelle non in `.env.example` sono interne o documentate in `docs/ENVIRONMENT_VARIABLES.md` (`RUN_MIGRATIONS_ON_PREVIEW`, `PRODUCTION_MIGRATION_*`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `BLOB_STORE_ID`, `VERIFY_ORIGIN`, `PROEMIOS_STAGING_PASSWORD_ONLY`, `ADMIN_*`, `BRAND_NAME`) |

Pagine pubbliche: `/`, `/servizi` e 13 schede servizio, `/percorsi` e 5 percorsi, `/preventivo`, `/analisi-manoscritto`, `/come-funziona`, `/chi-siamo`, `/contatti` (con i motivi consulenza, promozione, agenzia, assistenza), `/per-agenzie`, `/blog` e 3 articoli, `/privacy`, `/termini`, `/cookie`. Pagine vecchie ancora raggiungibili ma non collegate dal menu: `/dal-diario-al-libro`, `/libro-per-professionisti`, `/strumenti-ai`, 6 schede servizio del vecchio catalogo (vedi `05-seo.md`).

Pagine riservate (rinvio all'accesso senza sessione): `/spazio`, `/area-autore`, `/area-team`, `/partner`, `/admin`, `/sicurezza`. Solo in anteprima, 404 in produzione: `/varianti`, `/presentazione`.

## Flussi critici (la «spec» del collaudo)

1. Visita → servizio o percorso → preventivatore → stima con imponibile, IVA, acconto e saldo → salvataggio del preventivo con contatto.
2. Analisi gratuita Kalamos: testo incollato o file TXT/DOCX, calcolo nel browser senza invii.
3. Contatti, consulenza, promozione, agenzie: invio, conferma, email interna.
4. Registrazione autore → verifica email → accesso → area autore; recupero password.
5. Proposta → contratto → acconto Stripe → webhook firmato → ordine, progetto, fattura in coda → area autore. (Il pagamento è confermato solo dal webhook.)
6. Team: accesso separato con MFA, CRM, studio, permessi per ruolo.

## Variabili mancanti sull'anteprima

Non posso leggere le variabili di Vercel da qui: la CLI non è autenticata e l'anteprima è dietro la protezione di Vercel. Il report del 19 dicembre (`docs/RELEASE_REPORT_LANCIO.md` §5) indica come mancanti per *Preview*: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `APP_URL`/`BETTER_AUTH_URL`, `RESEND_API_KEY`/`EMAIL_FROM`, chiavi Stripe **test** e `STRIPE_WEBHOOK_SECRET`, `BLOB_READ_WRITE_TOKEN`, `HUBSPOT_ACCESS_TOKEN`. Da confermare con `vercel env ls`.
