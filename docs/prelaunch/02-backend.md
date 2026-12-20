# 02 · Backend

## Prove eseguite sul server locale (build di produzione)

| Prova | Esito |
|---|---|
| `POST /api/contatto` con `Origin` estranea | 403 `INVALID_ORIGIN` |
| JSON non valido | 400 `INVALID_BODY`, nessun dettaglio interno |
| Campi vuoti | 422 con i campi da correggere, in italiano |
| Corpo da 3 MB su `/api/preventivo` | 413 `TOO_LARGE` |
| `/api/checkout`, `/api/platform/me`, `/api/platform/crm/*` senza sessione | 401 |
| `/api/cron` senza segreto o con segreto sbagliato | 403 |
| `/api/webhooks/stripe` senza configurazione | 503, nessuna elaborazione |
| `/api/v1/*` senza chiave, `/api/mcp` spento | 404 |
| Pagine riservate senza sessione | 307 verso l'accesso giusto (autore, team, partner) |
| Header | CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`; `no-store` e `noindex` sulle aree riservate |
| Segreti nel bundle del browser | nessun valore; compaiono solo i *nomi* delle variabili (schema di `lib/env.ts` e getter di Better Auth) |
| Segreti negli ultimi 200 commit | nessuno; solo stringhe d'esempio `user:password@ep-xxx` |

## Coperto dai test di integrazione (servizi esterni simulati)

Già presenti e verdi: firma del webhook Stripe e un solo evento elaborato; pagamenti doppi o fuori ordine con un solo progetto; rimborsi fuori ordine; modalità, importo e account incoerenti rifiutati; prezzi dal browser rifiutati; isolamento di progetti, messaggi, file, venditori e proposte (IDOR); MFA dello staff; inviti scaduti o revocati; sessione invalidata alla revoca; fattura emessa solo dopo la chiamata riuscita e PDF solo al proprietario; consensi e revoche. **Simulati non vuol dire verificati**: Stripe, Resend, Blob, HubSpot e Fatture in Cloud reali non sono mai stati chiamati.

## Corretto

| ID | Sev. | Problema | Correzione | Prova |
|---|---|---|---|---|
| B1 | P0 | La CSP aveva `connect-src 'self'`: il caricamento diretto dei manoscritti oltre 4 MB (`@vercel/blob/client`, verso `https://vercel.com/api/blob/`) sarebbe stato bloccato dal browser in produzione | `connect-src` include `https://vercel.com/api/blob/` | `tests/csp.test.ts`, header letto da `curl` |
| B2 | P1 | Con `NEXT_PUBLIC_GA4_MEASUREMENT_ID` impostato, la CSP bloccava gtag anche dopo il consenso: niente misure delle campagne | domini Google aggiunti solo se l'ID è configurato | `tests/csp.test.ts` |

## Aperto

- **Nessuna prova reale dei servizi esterni** (P0 per il lancio commerciale, non per il codice): pagamento Stripe test → webhook → ordine → progetto, email Resend, upload su Blob, HubSpot. Richiede le variabili dell'anteprima (`00-mappa.md`).
- `/api/eventi` usa `keepalive`: non è un errore, ma gli strumenti di misura lo vedono come richiesta pendente.
- Rate limit dei moduli: 429 dopo molti invii dallo stesso indirizzo (voluto, già documentato).
