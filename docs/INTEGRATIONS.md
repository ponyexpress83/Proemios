# Integrazioni

Data: 12/12/2026. Per ogni servizio: cosa fa, quali variabili servono e a che livello è verificato. I dettagli operativi sono in `PROEMIOS_INTEGRAZIONI.md`, `PROEMIOS_HUBSPOT.md` e `FATTURAZIONE_E_PAGAMENTI.md`.

**Nessuna integrazione è stata provata con il servizio reale.** «Test» vuol dire test automatici con il servizio simulato. La Diagnostica dell'app (Impostazioni CRM → Diagnostica) mostra lo stato reale dell'ambiente in cui gira, senza segreti.

| Servizio | Cosa fa | Variabili | Nel codice | Test | Sandbox | Reale | Produzione |
|---|---|---|---|---|---|---|---|
| Neon (Postgres) | dati | `DATABASE_URL` | sì | sì | — | beta al 12/11 | manca il database |
| Stripe | checkout, acconto, saldo, rate, rimborsi, contestazioni | `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, facoltativa `STRIPE_PAYMENT_METHODS` | sì | sì, firma compresa | no | no | no |
| Fatture in Cloud | fattura a ogni incasso, senza doppioni | `FIC_ACCESS_TOKEN`, `FIC_COMPANY_ID`, `FIC_VAT_ID`, `FIC_VAT_ID_EXEMPT`, `FIC_PAYMENT_ACCOUNT_ID`, `FIC_SEND_TO_SDI` | sì | sì | no | no | no |
| Resend | email transazionali | `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_INTERNAL` | sì | sì | no | no | no |
| Vercel Blob | file privati | `BLOB_READ_WRITE_TOKEN` | sì | sì | no | no | no |
| Antivirus dei file | controllo completo di DOCX e PDF | `FILE_SCANNER_URL`, `FILE_SCANNER_TOKEN` | sì | sì | no | no | servizio da scegliere |
| Controllo dei contenuti attivi | rifiuta macro, script, oggetti incorporati; interno, senza servizi esterni | facoltativa `UPLOAD_ALLOW_INSPECTED` | sì | sì, su file veri | — | — | attivo sempre; da solo basta solo per scelta esplicita |
| HubSpot | contatti, trattative, righe, attività, punteggio | `HUBSPOT_ACCESS_TOKEN`, `HUBSPOT_SALES_OWNER_EMAIL`, `HUBSPOT_OPS_OWNER_EMAIL` e facoltative `HUBSPOT_DEAL_*` | sì | sì | no | no | no |
| Anthropic | analisi del manoscritto, AI editoriale | `ANTHROPIC_API_KEY`, facoltativa `ANTHROPIC_MODEL` | sì | sì | — | no | no |
| Google Docs | editor collaborativo (facoltativo) | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | sì | sì | no | no | no |
| Brevo | campagne (facoltativo) | `BREVO_*` | sì | sì | no | no | no |
| GA4 | misurazione dopo il consenso (facoltativo) | `NEXT_PUBLIC_GA4_MEASUREMENT_ID` | sì | sì | — | no | no |
| Pianificatore | lavoro ogni 10–15 minuti | `CRON_SECRET` | sì | sì | — | no | solo il giornaliero di Vercel |
| MCP per assistenti | catalogo, stima, guide | `MCP_ENABLED` | sì | sì, richieste reali del protocollo | — | no | spento |

## Stripe

- Il pagamento è confermato solo dal webhook con firma valida. Il ritorno del browser non conferma nulla.
- Un evento ripetuto non produce un secondo ordine né un secondo progetto.
- I metodi di pagamento sono quelli attivati nella Dashboard Stripe. Il sito non mostra Klarna, PayPal o rate di terzi se non sono attivi nell'account.
- Le rate concesse da Proemios sono righe del piano di pagamento nel contratto. Le rate di un finanziatore riguardano il singolo importo incassato e per la piattaforma sono un incasso unico.
- Rimborsi: li prepara una persona e li autorizza un'altra; il denaro si muove solo tramite Stripe.

**Da fare.** Account, chiavi di test sulla beta, webhook con gli eventi `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `refund.created`, `refund.updated`, `charge.dispute.created`, `charge.dispute.closed`. In produzione servono chiavi e webhook live separati.

## Fatture in Cloud

- Una fattura per ogni incasso verificato: acconto, saldo e ogni rata. Lo stesso incasso non genera due fatture.
- La fattura resta da inviare allo SdI finché `FIC_SEND_TO_SDI` non vale 1.
- Le note di credito per i rimborsi **non sono automatiche**: si emettono a mano.
- **Da validare con il commercialista** prima di incassare: regime IVA, trattamento di acconti e saldi, clienti esteri e aziende, pagamenti finanziati da terzi.

## HubSpot

- Legge il registro degli eventi (`crm_events`): nuova richiesta, contratto accettato, incasso, passaggio alla produzione.
- Trattativa con: tipo di progetto, servizi, lunghezza in parole e cartelle, tempi, totale del preventivo, punteggio, priorità, motivi, prossima azione, stato commerciale, incassi, progetto.
- Contatto con: origine, UTM, pagina di arrivo, consenso alle comunicazioni facoltative.
- Il responsabile si assegna con l'email (`HUBSPOT_SALES_OWNER_EMAIL`): nessun id scritto nel codice. Una trattativa che il commerciale ha già aperto viene collegata, non riassegnata né duplicata.
- In HubSpot non vanno manoscritti, dati di pagamento, note interne o costi AI.
- **Portale.** Il connettore di sviluppo punta al portale Acathesis, dove Edgar non esiste. Serve il portale di Proemios, o una pipeline dedicata in quello di ProntoSito, e l'email HubSpot di Edgar.

## Anthropic

- Un solo punto di chiamata, con output strutturato, limite di tempo, ritentativi, ripiego se il modello rifiuta e registro di token e costo (`ai_usage`).
- Analisi del manoscritto: modello predefinito Claude Opus 5.5, estratto fino a 8.000 parole, tetto di 1 $ per analisi, limiti giornalieri complessivi e per account.
- Costo stimato di un'analisi su 8.000 parole: circa 0,08–0,15 $. È una stima dal listino pubblico, da misurare sulle prime analisi reali.
- **Da approvare prima di attivare:** termini e trattamento dei dati di Anthropic, informativa privacy, limite di spesa della chiave.

## Email

- Dominio di invio da verificare su Resend con SPF e DKIM; consigliato un record DMARC.
- Le email di marketing non partono da qui: restano in HubSpot o Brevo, con il consenso registrato.
- Modelli presenti: verifica email, recupero accesso, invito, preventivo, contratto, conferma di pagamento, fattura, richiesta di materiali, consegna, revisioni, report dell'analisi, avvisi al team.
