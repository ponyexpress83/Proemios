# Variabili d'ambiente

Data: 12/12/2026. I valori si impostano solo su Vercel (Settings → Environment Variables), con «Sensitive» per le chiavi. Mai in chat, nei file o nel repository. `.env.example` elenca gli stessi nomi senza valori.

Beta: ambito *Preview*, ramo `release/team-demo-2026-10-14`. Produzione: ambito *Production*.

## Obbligatorie per vendere

| Variabile | A cosa serve | Note |
|---|---|---|
| `DATABASE_URL` | Postgres | database diverso tra beta e produzione; stringa con pooler |
| `BETTER_AUTH_SECRET` | firma delle sessioni | casuale, almeno 32 caratteri, diverso per ambiente |
| `APP_URL` | origine dei link nelle email | HTTPS; in produzione `https://proemios.io` |
| `NEXT_PUBLIC_SITE_URL` | dominio canonico | sempre `https://proemios.io`; un valore con un altro dominio viene ignorato |
| `PROEMIOS_OWNER_EMAIL` | primo proprietario | la tua email verificata |
| `STRIPE_SECRET_KEY` | pagamenti | `sk_test_` in beta, `sk_live_` solo in produzione |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | pagamenti | `pk_test_` / `pk_live_` |
| `STRIPE_WEBHOOK_SECRET` | firma del webhook | uno per endpoint |
| `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_INTERNAL` | email | dominio di invio verificato; `EMAIL_INTERNAL` riceve le notifiche generali (pagamenti, fatture, recesso) e fa da riserva per le altre aree |
| `RESEND_WEBHOOK_SECRET` | email | firma Svix dei webhook di Resend (`/api/webhooks/resend`): stato di consegna, rimbalzi e segnalazioni nell'outbox; senza, il webhook risponde 503 (vedi `docs/RESEND_PROEMIOS_IO.md`) |
| `EMAIL_SALES` | email | notifiche commerciali: richieste di preventivo, contatti, agenzie, proposte accettate o da definire; se assente vale `EMAIL_INTERNAL` |
| `EMAIL_OPERATIONS` | email | richieste di assistenza dalla pagina contatti (`/contatti?motivo=assistenza`, collegata da `/aiuto`); se assente vale `EMAIL_INTERNAL`. Gli eventi dentro la piattaforma (revisioni, messaggi, consegne) vanno alle persone assegnate al progetto, non a questa casella |
| `BLOB_READ_WRITE_TOKEN` | file privati | store Blob privato |
| `CRON_SECRET` | lavori pianificati | casuale; lo usa anche il pianificatore esterno |

## Necessarie per funzioni specifiche

| Variabile | Funzione | Senza |
|---|---|---|
| `FILE_SCANNER_URL`, `FILE_SCANNER_TOKEN` | antivirus per DOCX e PDF | si accettano solo TXT, salvo `UPLOAD_ALLOW_INSPECTED=1` |
| `HUBSPOT_ACCESS_TOKEN`, `HUBSPOT_PORTAL_ID`, `HUBSPOT_SALES_OWNER_EMAIL` | CRM commerciale; `HUBSPOT_PORTAL_ID` è l'unico portale su cui l'app opera (controllato con `/account-info/v3/details` prima di ogni chiamata) | i contatti restano solo in Proemios; senza `HUBSPOT_PORTAL_ID` nessuna chiamata parte |
| `FIC_ACCESS_TOKEN`, `FIC_COMPANY_ID`, `FIC_VAT_ID`, `FIC_VAT_ID_EXEMPT`, `FIC_PAYMENT_ACCOUNT_ID` | fatture automatiche | fatture a mano |
| `ANTHROPIC_API_KEY` | analisi e AI editoriale | funzioni AI spente |
| `ANALYSIS_ENABLED`, `ANALYSIS_POLICY_APPROVED`, `ANALYSIS_MAX_JOBS_PER_DAY`, `ANALYSIS_PER_USER_DAILY_LIMIT`, `MANUSCRIPT_RETENTION_DAYS` | analisi del manoscritto | l'analisi risponde «non disponibile» |
| `EDITORIAL_AI_ENABLED` | AI editoriale e assistente commerciale | spente (predefinito) |

## Facoltative

| Variabile | Predefinito | Effetto |
|---|---|---|
| `ANTHROPIC_MODEL` | `claude-opus-5-5` | modello dell'analisi; deve essere nel listino interno, altrimenti l'analisi non parte |
| `ANALYSIS_EXCERPT_WORDS` | 8000 | parole dell'estratto, tra 1.000 e 8.000 |
| `ANALYSIS_MAX_COST_USD` | 1 | tetto di spesa per singola analisi |
| `UPLOAD_DIRECT_MAX_MB` | 40 | dimensione massima dei file, fino a 100 |
| `UPLOAD_ALLOW_INSPECTED` | 0 | 1 accetta, senza antivirus, DOCX e PDF che superano il controllo dei contenuti attivi. Scelta esplicita: vedi `SECURITY_PRIVACY.md` |
| `STRIPE_PAYMENT_METHODS` | vuoto | vuoto = metodi attivi nella Dashboard |
| `FIC_SEND_TO_SDI` | 0 | 1 invia subito allo SdI |
| `HUBSPOT_DEAL_PIPELINE`, `HUBSPOT_DEAL_STAGE_LEAD`, `_READY`, `_SENT`, `_ACCEPTED`, `_WON`, `_LOST` | fasi vere del portale 149747518 | solo se cambiano gli id delle fasi |
| `HUBSPOT_WORK_HOURS` | `10-17` | orario per le scadenze delle attività |
| `HUBSPOT_SYNC_FROM` | adesso | da quando sincronizzare al primo avvio |
| `HUBSPOT_SYNC_PREVIEW` | 0 | 1 accende la sincronizzazione in anteprima, solo con un portale di prova |
| `NEXT_PUBLIC_CRM_MODE` | `hubspot` | `platform` riporta il CRM interno completo |
| `MCP_ENABLED` | 0 | 1 accende `/api/mcp` |
| `ROBOTS_BLOCK_AI_TRAINING` | 0 | 1 esclude i crawler di addestramento AI |
| `PROEMIOS_PRODUCTION_READY` | 0 | 1 apre l'indicizzazione: solo a checklist completata |
| `CHECKOUT_ENABLED` | (vuota) | Solo in produzione: 1 accende il pagamento online. Senza, checkout rifiutato dal server anche con le chiavi Stripe |
| `MANUSCRIPT_UPLOADS_ENABLED` | (vuota) | Solo in produzione: 1 accetta il caricamento dei manoscritti nei progetti |
| `CONTRACT_ACCEPTANCE_ENABLED` | (vuota) | Solo in produzione: 1 permette di accettare le proposte (contratto); solo dopo l'approvazione legale delle condizioni di vendita |
| `ERNESTO_ENABLED` | (vuota) | 1 accende la parte AI di Ernesto (bozze, domande libere), in ogni ambiente; serve anche `salesAssistant: true` e `salesMonthlyCapUsd` nelle regole dell'AI. Analisi, follow-up e approvazioni funzionano anche senza. Indipendente da `EDITORIAL_AI_ENABLED` |
| `NEXT_PUBLIC_GA4_MEASUREMENT_ID` | vuoto | GA4 dopo il consenso; prima va aggiornata la pagina cookie |
| `NEXT_PUBLIC_CALENDAR_URL` | vuoto | link per prenotare una chiamata |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | vuoto | sostituisce il numero WhatsApp Business confermato in `config/brand.ts` (solo cifre con prefisso); `off` spegne il pulsante. Il clic non crea contatti |
| `NEXT_PUBLIC_DETTATURA` | vuoto (spenta) | dettatura vocale nel preventivatore e nell'assistente: `locale` la mostra solo se il browser riconosce l'italiano sul dispositivo (l'audio non lascia il computer); `1` usa anche il servizio vocale del browser (in Chrome l'audio va a Google), da attivare dopo l'informativa. Il testo non parte mai da solo |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | vuoto | Google Docs |
| `BREVO_API_KEY`, `BREVO_LIST_ID`, `BREVO_WEBHOOK_SECRET` | vuoto | campagne |

## Solo temporanee

| Variabile | Uso |
|---|---|
| `RUN_MIGRATIONS_ON_PREVIEW=1` | applica le migrazioni durante una build di anteprima; si rimuove subito dopo. In produzione blocca la build |
| `PRODUCTION_MIGRATION_UNTIL` | data e ora ISO (al massimo due ore avanti): fino a quell'istante una build di produzione applica le migrazioni. Dopo non ha più effetto; si rimuove comunque |
| `PRODUCTION_MIGRATION_BACKUP` | nome della copia di sicurezza verificata: obbligatoria se il database di produzione contiene già dati, altrimenti la build si ferma |

## Da non impostare in produzione

`DEMO_MODE`, `PROEMIOS_STAGING_PASSWORD_ONLY`, `HUBSPOT_SYNC_PREVIEW`, chiavi `sk_test_`.

## Regola

Una variabile presente non prova che il servizio funzioni. Vale la Diagnostica dell'app, oppure un fatto: un evento firmato ricevuto, un'email consegnata, una chiamata riuscita.
