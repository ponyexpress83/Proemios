# Proemios

Piattaforma editoriale per autori: sito pubblico, preventivo online, contratto, pagamenti, area del cliente, produzione con editor e AI, revisioni. Next.js 15, React 19, TypeScript, Postgres (Neon, Drizzle), Better Auth, Stripe, Resend, Fatture in Cloud, HubSpot.

**Stato al 12/12/2026.** Il codice per vendere è pronto e verificato nei test con servizi simulati. Non è in produzione: l'indirizzo pubblico mostra ancora una demo e nessun servizio esterno è stato collegato o provato. Stato, blocchi e prossimi passi: [docs/RELEASE_STATUS.md](docs/RELEASE_STATUS.md).

## Avvio

```bash
npm ci
npm run dev
```

Copia `.env.example` in un file locale protetto e configura solo i servizi autorizzati. Senza `DATABASE_URL` le funzioni che dipendono dal database rispondono «non disponibile»: non si attiva nessuna demo.

## Verifica

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

I test usano un Postgres isolato (PGlite) con le migrazioni reali e servizi esterni simulati: nessuna email, pagamento, fattura o chiamata AI reale.

## Migrazioni

Modifica lo schema in `db/`, poi `DATABASE_URL=postgresql://x@localhost/x npx drizzle-kit generate --name <nome>`. Le migrazioni sono additive. Su dati reali: prima un backup, poi `npm run db:migrate`. Mai `db:push`.

## Documenti

| Per | Documento |
|---|---|
| Stato e blocchi | [RELEASE_STATUS](docs/RELEASE_STATUS.md), [PROJECT_AUDIT](docs/PROJECT_AUDIT.md) |
| Lanciare | [LAUNCH_CHECKLIST](docs/LAUNCH_CHECKLIST.md), [DEPLOYMENT](docs/DEPLOYMENT.md), [ROLLBACK](docs/ROLLBACK.md), [prompt per Cowork](docs/PROMPT_COWORK_LANCIO_OGGI.md) |
| Configurare | [ENVIRONMENT_VARIABLES](docs/ENVIRONMENT_VARIABLES.md), [INTEGRATIONS](docs/INTEGRATIONS.md) |
| Prezzi | [PRICING_RULES](docs/PRICING_RULES.md) |
| Vendite e HubSpot | [SALES_WORKFLOW](docs/SALES_WORKFLOW.md), [PROEMIOS_HUBSPOT](docs/PROEMIOS_HUBSPOT.md) |
| Sicurezza e test | [SECURITY_PRIVACY](docs/SECURITY_PRIVACY.md), [TEST_REPORT](docs/TEST_REPORT.md) |
| Ricerca e assistenti | [SEO_GEO_AEO](docs/SEO_GEO_AEO.md), [CHATGPT_INTEGRATION](docs/CHATGPT_INTEGRATION.md) |
| Codice | [ARCHITECTURE](docs/ARCHITECTURE.md), [AGENTS.md](AGENTS.md) |

## Regole che non si cambiano senza autorizzazione

Prezzi e acconto; conferma dei pagamenti solo da webhook firmato; permessi sempre sul server; nessuna chiave nel repository; nessun testo legale pubblicato senza revisione. L'elenco completo è in [AGENTS.md](AGENTS.md).
