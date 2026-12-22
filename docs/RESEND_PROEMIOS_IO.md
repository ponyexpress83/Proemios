# Resend: verifica di proemios.io e notifiche di consegna

Data: 21/12/2026. Valori letti dall'API di Resend per il dominio `proemios.io` (regione `eu-west-1`, creato il 15/12/2026). Stato al 21/12 pomeriggio (letto dall'API di Resend): **verified**, invio abilitato. Le ultime due email di prova (preventivo al cliente e notifica a Edgar, da `noreply@proemios.io` a caselle `proemios.io`) risultano `delivered`. «Delivered» significa accettata dal server di destinazione, non arrivata in Posta in arrivo invece che nello spam: va controllato a vista nella casella. I valori sotto sono pubblici (la chiave DKIM è una chiave pubblica): nessun segreto.

## 1. Record da aggiungere

Nel pannello DNS dove è gestito `proemios.io` (se i nameserver sono quelli di Vercel: Vercel → Domains → proemios.io → DNS Records). Nome relativo al dominio; TTL automatico o 3600.

| # | Tipo | Nome | Valore | Priorità | Stato alla creazione (oggi: verificati) |
|---|---|---|---|---|---|
| 1 | TXT | `resend._domainkey` | `p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC8jY6KsEIFqkB+ebvwuu/dq/jlxYMWUpws1I/k1CPUaOVhTo4dnQGqdXxUqOUyEOJd3r4te4iZr7y1q7rFc5j2pFJcgw97/Q6d+E933rXLtyBUiKJIuVFqd6IJG7mXgoHaPoxkYYI8b+MH3QMepPMq6QxLVwPwhiCE6fCcvm0WAQIDAQAB` | — | failed |
| 2 | MX | `send` | `feedback-smtp.eu-west-1.amazonses.com` | 10 | failed |
| 3 | TXT | `send` | `v=spf1 include:amazonses.com ~all` | — | failed |
| 4 | CNAME | `rsend` | `send.forge.rmta.net` | — | non ancora controllato |

Poi in Resend → Domains → proemios.io → **Verify DNS records**. La propagazione richiede da pochi minuti ad alcune ore.

**Cosa non toccare.** I record MX della radice (`proemios.io`; oggi Namecheap Private Email, in futuro Google Workspace, vedi `docs/GOOGLE_WORKSPACE_MIGRAZIONE.md`) e l'SPF della radice restano come sono: Resend usa il sottodominio `send` per il percorso di ritorno, quindi non serve aggiungere `include:amazonses.com` all'SPF principale. Non creare un secondo record SPF sulla radice.

## 2. DMARC: predisposto, non attivo

Al 21/12/2026 `_dmarc.proemios.io` non esiste (intestazioni: DMARC none). Il record da aggiungere, **solo osservazione**:

| Tipo | Nome | Valore |
|---|---|---|
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:dmarc@proemios.io; adkim=r; aspf=r` |

Ordine obbligato:
1. creare `dmarc@proemios.io` (casella o alias) nella posta attuale;
2. inviarle un'email da fuori e verificare che arrivi;
3. solo allora aggiungere il record.

`p=none` non blocca e non sposta nessuna email. Prima di una regola più severa (`quarantine`) servono 2–4 settimane di rapporti in cui **tutte** le fonti autorizzate risultano allineate: Resend (sito), Namecheap Private Email (caselle di oggi), Google Workspace e HubSpot se e quando invieranno da `@proemios.io`, Fatture in Cloud se usa il dominio. I DNS li cambia Valerio; MX e record di Resend non si toccano.

## 3. Identità del mittente

| Voce | Valore | Dove |
|---|---|---|
| Mittente transazionale | `Proemios <noreply@proemios.io>` | `EMAIL_FROM` su Vercel |
| Risposte | indirizzo del commerciale o del team per area (`EMAIL_SALES`, `EMAIL_OPERATIONS`, `EMAIL_INTERNAL`) | già nel codice: `replyTo` per area |
| Tracciamento aperture e clic | spento (stato attuale in Resend) | da lasciare spento: niente dati personali nei link tracciati |

**Sottodominio dedicato.** Valutato: separare le transazionali su un sottodominio (es. `notifiche.proemios.io`) isola la reputazione, ma richiede un nuovo dominio in Resend e altri record. Oggi i record di `proemios.io` sono già generati e le transazionali sono poche: si parte da `proemios.io`. Le email promozionali **non** passano da Resend (sono predisposte su Brevo, con consenso per canale): se e quando partiranno, useranno un sottodominio proprio, così un problema di reputazione promozionale non tocca accessi, contratti e ricevute.

## 4. Rimbalzi, spam e consegne

`POST /api/webhooks/resend` (`lib/platform/resend-webhook.ts`), scritto e verificato in `tests/resend-webhook.test.ts` con firme sintetiche; **non ancora collegato a Resend**.

| Requisito | Come |
|---|---|
| Firma | Svix con `RESEND_WEBHOOK_SECRET`; firma sbagliata o assente → 401, nessuna modifica |
| Ripetizione malevola | richieste oltre 5 minuti rifiutate |
| Doppioni | ogni `svix-id` si applica una volta (`platform_webhook_events`) |
| Consegna e ritardo | `delivered`, `delayed`; l'ordine di arrivo non conta |
| Rimbalzo, invio fallito, indirizzo bloccato | `bounced` con il motivo; nota sulla richiesta del cliente; avviso al titolare e al venditore |
| Segnalazione di spam | `complained`; avviso; **revoca di tutte le promozioni** nel registro dei consensi |
| Notifica arrivata prima della registrazione dell'invio | risposta 503 per il primo minuto: Resend la ripete |
| Email sconosciuta | annotata come `unmatched`, nessun effetto |

Un avviso che rimbalza non ne genera altri. Non c'è un blocco interno verso gli indirizzi rimbalzati: lo fa già Resend.

**Collegamento in produzione** (Valerio, 5 minuti, dopo la pubblicazione): Resend → Webhooks → Add endpoint → `https://proemios.io/api/webhooks/resend`, eventi `email.delivered`, `email.delivery_delayed`, `email.bounced`, `email.failed`, `email.suppressed`, `email.complained`. Copiare il signing secret in Vercel → `RESEND_WEBHOOK_SECRET` (Production, Sensitive).

**Collegamento sull'anteprima protetta**, senza togliere la protezione:
1. Vercel → progetto → Settings → Deployment Protection → **Protection Bypass for Automation** → generare un segreto. L'anteprima resta chiusa a chi non lo ha.
2. In Resend creare un **secondo** endpoint con l'indirizzo dell'anteprima del ramo più `/api/webhooks/resend?x-vercel-protection-bypass=<segreto>`.
3. Il suo signing secret, diverso da quello di produzione, va in `RESEND_WEBHOOK_SECRET` nell'ambiente Preview; poi una nuova distribuzione.
4. Prova: un'email agli indirizzi di prova di Resend `delivered@resend.dev`, `bounced@resend.dev`, `complained@resend.dev`; mai a clienti.
5. A prova finita eliminare l'endpoint dell'anteprima e revocare il segreto. L'indirizzo con il segreto non va in chat, nei file o nelle schermate.

L'account Resend è uno solo: finché esistono due endpoint, entrambi ricevono tutte le notifiche. Quelle dell'altro ambiente risultano `unmatched` e non cambiano nulla.

## 5. Prova dopo la verifica

1. Diagnostica → «Email (Resend)»: deve risultare configurata.
2. Un invio di prova solo a una casella del team (mai a clienti): invito a un account di prova o richiesta dal sito con la propria email.
3. Controllare in Resend → Emails che il messaggio risulti `delivered` e, dopo il webhook, che l'outbox mostri lo stesso stato.
