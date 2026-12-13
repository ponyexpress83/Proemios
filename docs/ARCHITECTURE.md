# Architettura

Data: 12/12/2026. Mappa breve: il dettaglio per modulo è in `AGENTS.md` (tabella «Mappa») e in `PROEMIOS_ARCHITETTURA_FINALE.md`.

## Stack

| Livello | Scelta |
|---|---|
| Applicazione | Next.js 15.5 (App Router), React 19, TypeScript; pagine pubbliche renderizzate sul server |
| Dati | Postgres su Neon, Drizzle; 17 migrazioni versionate e additive (`drizzle/0000`–`0016`) |
| Accesso | Better Auth: email verificata, sessioni su database, codice a due passaggi per il team |
| Pagamenti | Stripe Checkout; conferma solo da webhook firmato |
| Fatture | Fatture in Cloud |
| Email | Resend, tramite coda cifrata con ritentativi |
| File | Vercel Blob privato, scanner esterno, caricamento diretto fino a 40 MB |
| AI | Anthropic, SDK ufficiale, un solo client (`lib/platform/ai-client.ts`) |
| CRM commerciale | HubSpot, alimentato dagli eventi della piattaforma |
| Hosting | Vercel; cron giornaliero di Vercel più un pianificatore esterno ogni 10–15 minuti |

## Confini

```
Sito pubblico ──► /api/preventivo, /api/contatto, /api/analisi
                      │  validazione, limiti di frequenza, consensi
                      ▼
               Postgres (fonte di verità)
   richieste · preventivi · contratti · ordini · progetti · documenti · registro
                      │
        crm_events (registro degli eventi stabili) + coda email + coda fatture
                      │  lavoro frequente (/api/cron/frequent)
        ┌─────────────┼──────────────┬───────────────┐
        ▼             ▼              ▼               ▼
     HubSpot       Resend     Fatture in Cloud   webhook in uscita
Stripe ──► /api/webhooks/stripe (firma verificata, idempotente) ──► ordini, progetto, provvigioni
```

- **Il database è la fonte di verità.** I servizi esterni ricevono copie: se uno non risponde, l'evento resta in coda e si riprova. Un contatto si acquisisce anche con HubSpot fermo.
- **Scritture esterne fuori dal percorso del cliente.** Pagamento, registrazione e contratto non aspettano HubSpot, email o fatture.
- **Idempotenza.** Ogni evento ha una chiave (`eventKey`); ordini, fatture, trattative e attività non si duplicano ai ritentativi.
- **Permessi sul server.** Ogni risorsa si controlla con `demand` / `can`; nascondere un pulsante non autorizza niente.
- **Regole versionate.** Prezzi d'acquisto, provvigioni, assegnazione, AI, revisioni e punteggio si salvano da un'anteprima, con versione e storico.

## Separazione dell'AI

| Passo | Dove | Usa un modello? |
|---|---|---|
| Estrazione del testo | `lib/extract.ts` | no |
| Metriche (parole, leggibilità, periodare) | `lib/metrics.ts` | no |
| Giudizio editoriale | `lib/ai.ts` → `ai-client.ts` | sì, output strutturato |
| Validazione dell'output | schema zod in `lib/ai.ts` | no |
| Fascia di costo e prezzi | `lib/pricing.ts` | no: il modello non vede né decide prezzi |
| Registro di token e costo | tabella `ai_usage` | no |
| Lavorazioni lunghe | coda `ai_jobs` con porzioni, budget e ripresa | sì |

Il testo dell'autore entra solo come dato nel messaggio utente; il prompt di sistema dichiara che le istruzioni contenute nel manoscritto vanno ignorate. Il modello non ha strumenti.

## Interruttori

| Variabile | Effetto |
|---|---|
| `PROEMIOS_PRODUCTION_READY` | apre l'indicizzazione |
| `ANALYSIS_ENABLED` + `ANALYSIS_POLICY_APPROVED` | analisi del manoscritto |
| `EDITORIAL_AI_ENABLED` | AI editoriale e assistente commerciale |
| `HUBSPOT_ACCESS_TOKEN` | sincronizzazione verso HubSpot |
| `NEXT_PUBLIC_CRM_MODE` | `hubspot` o `platform` |
| `MCP_ENABLED` | strumenti per gli assistenti (`/api/mcp`) |
| `ROBOTS_BLOCK_AI_TRAINING` | esclude i crawler di addestramento |
| `FIC_SEND_TO_SDI` | invio automatico delle fatture allo SdI |

Una funzione spenta risponde «non disponibile» o 404: non mostra pulsanti che non funzionano.
