# Resend: verifica di proemios.io e notifiche di consegna

Data: 21/12/2026. Valori letti dall'API di Resend per il dominio `proemios.io` (regione `eu-west-1`, creato il 15/12/2026). Stato al 21/12 pomeriggio (letto dall'API di Resend): **verified**, invio abilitato. Le ultime due email di prova (preventivo al cliente e notifica a Edgar, da `noreply@proemios.io` a caselle `proemios.io`) risultano `delivered`. «Delivered» significa accettata dal server di destinazione, non arrivata in Posta in arrivo invece che nello spam: va controllato a vista nella casella. I valori sotto sono pubblici (la chiave DKIM è una chiave pubblica): nessun segreto.

## 1. Record da aggiungere

Nel pannello DNS dove è gestito `proemios.io` (se i nameserver sono quelli di Vercel: Vercel → Domains → proemios.io → DNS Records). Nome relativo al dominio; TTL automatico o 3600.

| # | Tipo | Nome | Valore | Priorità | Stato in Resend |
|---|---|---|---|---|---|
| 1 | TXT | `resend._domainkey` | `p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC8jY6KsEIFqkB+ebvwuu/dq/jlxYMWUpws1I/k1CPUaOVhTo4dnQGqdXxUqOUyEOJd3r4te4iZr7y1q7rFc5j2pFJcgw97/Q6d+E933rXLtyBUiKJIuVFqd6IJG7mXgoHaPoxkYYI8b+MH3QMepPMq6QxLVwPwhiCE6fCcvm0WAQIDAQAB` | — | failed |
| 2 | MX | `send` | `feedback-smtp.eu-west-1.amazonses.com` | 10 | failed |
| 3 | TXT | `send` | `v=spf1 include:amazonses.com ~all` | — | failed |
| 4 | CNAME | `rsend` | `send.forge.rmta.net` | — | non ancora controllato |

Poi in Resend → Domains → proemios.io → **Verify DNS records**. La propagazione richiede da pochi minuti ad alcune ore.

**Cosa non toccare.** I record MX della radice (`proemios.io`; oggi Namecheap Private Email, in futuro Google Workspace, vedi `docs/GOOGLE_WORKSPACE_MIGRAZIONE.md`) e l'SPF della radice restano come sono: Resend usa il sottodominio `send` per il percorso di ritorno, quindi non serve aggiungere `include:amazonses.com` all'SPF principale. Non creare un secondo record SPF sulla radice.

## 2. DMARC

Se `_dmarc.proemios.io` non esiste ancora, partire in osservazione:

| Tipo | Nome | Valore |
|---|---|---|
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:<casella dei rapporti>; adkim=r; aspf=r` |

La casella dei rapporti la sceglie Valerio (una casella esistente di Google Workspace). Dopo 2–4 settimane di rapporti puliti (Google e Resend allineati) si passa a `p=quarantine`. Se esiste già un DMARC per Google Workspace, si lascia quello: DKIM di Resend è allineato al dominio e basta.

## 3. Identità del mittente

| Voce | Valore | Dove |
|---|---|---|
| Mittente transazionale | `Proemios <noreply@proemios.io>` | `EMAIL_FROM` su Vercel |
| Risposte | indirizzo del commerciale o del team per area (`EMAIL_SALES`, `EMAIL_OPERATIONS`, `EMAIL_INTERNAL`) | già nel codice: `replyTo` per area |
| Tracciamento aperture e clic | spento (stato attuale in Resend) | da lasciare spento: niente dati personali nei link tracciati |

**Sottodominio dedicato.** Valutato: separare le transazionali su un sottodominio (es. `notifiche.proemios.io`) isola la reputazione, ma richiede un nuovo dominio in Resend e altri record. Oggi i record di `proemios.io` sono già generati e le transazionali sono poche: si parte da `proemios.io`. Le email promozionali **non** passano da Resend (sono predisposte su Brevo, con consenso per canale): se e quando partiranno, useranno un sottodominio proprio, così un problema di reputazione promozionale non tocca accessi, contratti e ricevute.

## 4. Rimbalzi, spam e consegne

Scritto nel codice e verificato nei test (firma):
- l'outbox salva l'id del messaggio restituito da Resend;
- `POST /api/webhooks/resend` verifica la firma Svix (`RESEND_WEBHOOK_SECRET`, richieste oltre 5 minuti rifiutate) e aggiorna lo stato: `delivered`, `bounced` (con il motivo), `complained`, `delayed`. Un rimbalzo o una segnalazione non vengono sovrascritti da notifiche successive.

Da configurare (Valerio): Resend → Webhooks → Add endpoint → `https://proemios.io/api/webhooks/resend`, eventi `email.delivered`, `email.bounced`, `email.complained`, `email.delivery_delayed`. Copiare il signing secret in Vercel come `RESEND_WEBHOOK_SECRET` (Production, Sensitive). Mai in chat né nei file.

Già presenti: ritentativi con attesa crescente fino a 5 tentativi, poi «failed» visibile in Diagnostica; chiave di idempotenza per ogni email (`proemios-mail-<id>`), quindi un ritentativo non duplica l'invio.

Non fatto: blocco automatico dei futuri invii a un indirizzo rimbalzato. Con i volumi del lancio limitato basta vederlo nell'outbox; da aggiungere se i rimbalzi diventano frequenti.

## 5. Prova dopo la verifica

1. Diagnostica → «Email (Resend)»: deve risultare configurata.
2. Un invio di prova solo a una casella del team (mai a clienti): invito a un account di prova o richiesta dal sito con la propria email.
3. Controllare in Resend → Emails che il messaggio risulti `delivered` e, dopo il webhook, che l'outbox mostri lo stesso stato.
