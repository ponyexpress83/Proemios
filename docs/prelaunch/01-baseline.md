# 01 · Baseline tecnica

Eseguito il 20 dicembre 2026 su una copia pulita (`npm ci`, Node 22), prima e dopo le correzioni.

| Comando | Prima (8111c92) | Dopo (prelaunch/qa) |
|---|---|---|
| `npm ci` | ok | ok |
| `npm run typecheck` | 0 errori | 0 errori |
| `npm run lint` | 0 errori, 4 avvisi | 0 errori, 0 avvisi |
| `npx vitest run` | 334/334 | 338/338 (4 test nuovi più asserzioni in `tests/seo.test.ts`) |
| `npm run build` | riuscita | riuscita, nessun avviso |
| Build con `VERCEL_ENV=production PROEMIOS_PRODUCTION_READY=1` | — | riuscita: `index, follow`, sitemap piena, `/varianti` e `/presentazione` 404, nessuna fascia «Anteprima» |

## Dipendenze (`npm audit --omit=dev`)

6 avvisi, nessuno sfruttabile dal sito così com'è oggi:

| Pacchetto | Gravità | Perché non blocca | Cosa fare |
|---|---|---|---|
| `zod` 3.25.76 | alta (GHSA-mrhx-c7xc-m3w5, memoria su collezioni enormi) | i corpi delle richieste hanno un tetto (413 oltre la soglia, verificato con 3 MB) | passare a zod 4 dopo il lancio: cambio maggiore, tocca tutti gli schemi |
| `@vercel/blob`, `@vercel/oidc`, `@vercel/cli-config` | alta | stessa vulnerabilità di zod, annidata | `@vercel/blob` 3 insieme a zod 4 |
| `postcss` (dentro `next`) | alta | gira solo al build, su CSS nostro | arriva con un aggiornamento di Next |
| `next` | moderata | solo tramite postcss | `next` 15.5.31 è disponibile come patch; non applicato a ridosso del lancio |

## Ambiente del collaudo locale

Postgres 16 locale con le 18 migrazioni, `next start` della build di produzione, posta su cartella (`PROEMIOS_TEST_RUN=1`), identità `@example.test`. Stripe, Resend, HubSpot, Blob e Anthropic **non** sono raggiungibili da qui.
