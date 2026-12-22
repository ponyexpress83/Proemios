# Prompt 11: MCP, tracciamento, KPI e automazioni

Data: 21 dicembre 2026. Niente attivato: nessuna pubblicazione MCP, nessun pixel o Ads, nessuna campagna, nessun messaggio a clienti.

Livelli usati nel documento:
- **scritto**: nel codice;
- **verificato**: nei test;
- **attivo**: in produzione.

## 1. Audit MCP

Server in `lib/mcp/server.ts` e `app/api/mcp/route.ts`, con l'SDK ufficiale `@modelcontextprotocol/sdk`:
- trasporto Streamable HTTP, senza sessioni;
- spento finché non è impostato `MCP_ENABLED=1`;
- limite di 120 richieste all'ora per indirizzo;
- corpo della richiesta fino a 64 KB.

| Strumento | Ingresso | Uscita | Dati personali | Stato |
|---|---|---|---|---|
| `get_editorial_services` | nessuno | servizi, fasce pubblicate, link | no | scritto · verificato |
| `estimate_editorial_quote` | tipo di opera, stato del testo, parole, servizi, tempi | tre pacchetti, voci di costo, avviso «non vincolante» | no | scritto · verificato: stesso `computeQuote` del sito, controllato da un test |
| `get_publishing_guidance` | argomento (facoltativo) | guide pubblicate | no | scritto · verificato. **Dal Prompt 10 legge l'unica fonte del Magazine** (`articoliPubblicati`): le bozze non escono |

Test esistenti (`tests/mcp.test.ts`):
- spento senza variabile;
- inizializzazione ed elenco con schemi di ingresso e uscita e `readOnlyHint`;
- catalogo con link canonici;
- stima identica al sito;
- argomenti non validi e strumenti sconosciuti rifiutati senza calcolare nulla;
- guide trovate senza toccare il database.

Una sola installazione, quindi una sola azienda: la separazione tra aziende non è applicabile (ADR del Prompt 03).

**Non fatti, apposta:**
- acquisizione di contatti da MCP: servono autenticazione OAuth, consenso esplicito e la conferma dell'utente;
- analisi del testo: riceverebbe il manoscritto;
- stato del progetto: dati personali.

**BLOCKED:** la documentazione ufficiale corrente di MCP e di OpenAI (Apps SDK, Directory, revisione) non è raggiungibile dalla rete di questa sessione (host non consentiti). Non ho verificato i requisiti di pubblicazione: vanno letti prima di qualsiasi invio. Che l'endpoint risponda non equivale a un'approvazione.

**Prova privata:**
1. `MCP_ENABLED=1` su un'anteprima con dominio di staging.
2. Connettore MCP personalizzato su `https://<dominio>/api/mcp` in un client che lo supporta.
3. Domande di prova: «quali servizi offre Proemios?», «quanto costa l'editing di un romanzo di 60.000 parole?».

Dettaglio in `docs/CHATGPT_INTEGRATION.md`.

## 2. Schema di tracciamento

Tre livelli distinti, ognuno con la sua fonte autorevole.

| Livello | Dove | Chi lo scrive | Consenso | Uso |
|---|---|---|---|---|
| Interfaccia (GA4) | `lib/analytics.ts`, `trackEvent` | il browser | **solo con consenso**. Disattivato con Do Not Track; revoca con cancellazione dei cookie `_ga` | misura del sito; mai fonte economica |
| Funnel dell'interfaccia | `platform_funnel_events` con `kind: ui`, `POST /api/eventi` | il browser | anonimo: nessun cookie, IP, email o testo. Controllo dell'origine, 120 all'ora | segnale d'interfaccia |
| Funnel economico | `platform_funnel_events` con `kind: economic`, `recordFunnel` | **il server**, dopo il fatto verificato | non serve: nessun dato personale | KPI |
| Eventi CRM stabili | `crm_events`, `emitEvent` (una volta per chiave) | il server | — | webhook in uscita, HubSpot |

| Evento | Livello | Quando | Payload |
|---|---|---|---|
| `quote_started`, `estimate_viewed`, `package_chosen`, `proposal_viewed`, `checkout_opened` | interfaccia e GA4 | passaggi del preventivatore e della proposta | id del preventivo, visitatore anonimo, valori brevi senza «@» |
| `quote_saved` | economico | preventivo salvato con il contatto | stato commerciale, percorso |
| `email_verified` | economico | account verificato | nessuno |
| `review_requested`, `offer_made`, `quote_accepted` | economico | revisione chiesta, proposta offerta, accettazione con contratto | livello, autore dell'offerta |
| `checkout_started` | economico | sessione Stripe creata | tipo, sequenza |
| `payment_confirmed` | economico | **solo dal webhook Stripe firmato** | tipo, importo |
| `version_delivered`, `final_delivered` (**nuovi**) | economico | versione consegnata al cliente; la definitiva solo a saldo, se la regola lo chiede | solo il numero della versione |
| `lead.created`, `lead.assigned`, `deal.stage_changed`, `quote.updated`, `quote.accepted`, `payment.confirmed`, `project.handoff_ready`, `consent.changed`, `lead.feedback` | CRM | fatti del CRM | id e campi minimi |
| `purchase` | GA4 | pagina di conferma, solo con consenso | id dell'ordine, valore, valuta |

Regole verificate nei test:
- nessun testo del manoscritto, estratto, file o email negli eventi;
- idempotenza con `eventKey` e `onConflictDoNothing` per gli eventi CRM;
- il pagamento si conferma solo dal webhook;
- l'attribuzione è un'istantanea all'accettazione;
- UTM e attribuzione di sessione senza dati personali negli URL (`lib/attribution.ts`).

Il nuovo evento di consegna è verificato in `tests/studio.integration.test.ts`: un evento economico per consegna, payload senza testo.

## 3. KPI e cruscotti

Cabina di regia (`lib/platform/admin-dashboard.ts`, `/spazio?tab=control`):
- sezioni per permesso;
- un indicatore senza dati dice «non disponibile» con il motivo, non mostra uno zero inventato;
- nessun dato sintetico nei cruscotti reali.

| KPI richiesto | Indicatore | Fonte |
|---|---|---|
| Contatti al giorno rispetto all'obiettivo 5–10 (**nuovo**) | `leads_per_day` | nuovi contatti diviso i giorni del periodo |
| Contatti, trattative, preventivi, contratti | `new_leads`, `open_deals`, `quotes_sent`, `contracts` | CRM |
| Conversione | `conversion` | acquisti diviso contatti nello stesso periodo. È indicativa: non segue la singola persona |
| Valore medio d'ordine (**nuovo**) | `average_ticket` | imponibile medio delle schede d'ordine accettate. «Non disponibile» senza contratti |
| Incassi reali rispetto al valore degli ordini | `collected`, `refunded`, `pipeline_value`, `installments_due` | registro dei movimenti contro le proposte |
| Fonti e campagne | sezione marketing | `lib/platform/marketing.ts`, con la spesa registrata |
| Progetti in ritardo, capacità | `late`, `operator_load`, `to_assign` | produzione |
| Costi AI e margini | `ai_month`, `crm/admin/margins` | `ai_usage`; il margine solo con il cambio approvato |

Viste per persona, già presenti:
- Edgar e Nikita: «Il mio lavoro» e «Le mie vendite» (contatti assegnati);
- Alberto: Produzione (Prompt 08);
- Valerio: la cabina di regia.

**Da fare:**
- il report settimanale. Oggi va letto dal cruscotto con il periodo di 7 giorni (`?giorni=7`); un riepilogo via email serve solo dopo la prova di Resend;
- «qualificati» e «call» come indicatori a sé: oggi stanno nelle fasi della pipeline e nelle attività.

HubSpot resta il CRM commerciale (modalità `hubspot`). Il cruscotto non lo duplica: mostra i fatti economici e operativi della piattaforma.

## 4. Automazioni

| Flusso | Attivazione | Sistema autorevole | Destinatario | Ripetizioni e doppioni | Stato |
|---|---|---|---|---|---|
| Preventivo inviato e non accettato | `runReminders`, lavoro giornaliero | piattaforma | cliente | chiave evento, una volta per passo; pausa manuale | scritto · verificato |
| Recupero dei preventivi abbandonati | `runRecovery` | piattaforma | contatto con consenso promozionale (`promotionalAllowed` riletto) | chiave evento; revoca dal link | scritto · verificato, regola da approvare |
| Checkout in attesa | promemoria del pagamento | piattaforma, con lo stato da Stripe | cliente | chiave evento | scritto · verificato con Stripe simulato |
| Richieste senza risposta | SLA ed escalation (`crm-routing.ts`) | piattaforma | responsabile | una escalation per richiesta | scritto · verificato |
| Materiali mancanti, scadenze, ritardi | cruscotto di Produzione | piattaforma | Alberto | — | scritto · verificato |
| Errori AI | problemi del cruscotto, coda | motore AI | Alberto | — | scritto · verificato con il trasporto simulato |
| Revisione e consegna | `notifyClient`, `notifyProject` (testo neutro) | piattaforma | cliente | chiave evento | scritto · verificato |

Tutti i lavori passano da `runJob` (blocco e registro).

**Nessun cron frequente attivo** finché un pianificatore non lo chiama: la diagnostica lo mostra.

Le email reali partono solo dopo la verifica di Resend. Nei test la posta va in cartelle temporanee.

## 5. Matrice delle integrazioni

| Servizio | Scritto | Verificato in test | Prova con il servizio reale |
|---|---|---|---|
| GA4 | sì, con consenso | sì | **da fare**: serve `NEXT_PUBLIC_GA4_MEASUREMENT_ID` e l'approvazione |
| HubSpot | sì | simulato | **BLOCKED**: manca il token |
| Brevo | predisposto | webhook | non collegato |
| Stripe | sì | simulato, webhook firmato | **BLOCKED**: mancano le chiavi di test |
| Resend | outbox | cartelle temporanee | **BLOCKED**: manca il dominio verificato |
| MCP | sì | sì | prova privata da fare; documentazione di pubblicazione non letta (BLOCKED) |
| Google, Meta, ChatGPT Ads | no | — | non valutati: nessuna documentazione verificata qui, nessun pixel |

## 6. Azioni da approvare

1. GA4: approvare l'attivazione con il banner dei consensi già presente; inserire l'ID su Vercel.
2. MCP: autorizzare la prova privata su staging. Per la pubblicazione: lettura dei requisiti ufficiali, informativa aggiornata, OAuth prima di qualsiasi strumento che scrive.
3. Report settimanale via email: dopo la prova di Resend.
4. Regole di recupero e promemoria: approvare i testi e i tempi.
5. Ads e pixel: nessuno finché non ci sono una decisione e il consenso.
