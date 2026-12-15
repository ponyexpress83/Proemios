# Mappa dei dati personali (bozza tecnica)

> **Bozza da validare con un professionista privacy.** Descrive cosa fa il codice; non è una dichiarazione di conformità. Le basi giuridiche sono proposte: vanno confermate prima del lancio. Aggiornata il 15/12/2026.

Legenda dello stato: **scritto** nel codice · **verificato** in test (PGlite, dati fittizi) · **attivo** in produzione. Alla data di questo documento la produzione (`proemios.vercel.app`) esegue ancora la demo del 06/10/2026: **nulla di quanto descritto qui è attivo in produzione**.

## Finalità e basi giuridiche proposte

| Fin. | Cosa | Dati | Base giuridica proposta | Dove nel codice |
|---|---|---|---|---|
| A | Rispondere a richieste, preparare preventivi e proposte (misure precontrattuali) | nome, email, telefono facoltativo, canale preferito, tipo di progetto, servizi, lunghezza, stato del testo, add-on, budget e tempi facoltativi, note | art. 6.1.b GDPR (richiesta dell'interessato). **Non** un consenso: nei moduli c'è una nota informativa, nessuna casella obbligatoria | `lib/platform/public-forms.ts`, `lib/validation.ts`, `components/moduli/scelte-contatto.tsx` |
| B | Erogare i servizi acquistati, area autore, messaggi, consegne | dati dell'account, file, messaggi, revisioni | art. 6.1.b (contratto) | `lib/platform/projects.ts`, `lib/platform/documents/*` |
| C | Obblighi amministrativi e fiscali (fatture, pagamenti, contratti) | dati di fatturazione, ordini, contratti | art. 6.1.c (obbligo di legge) | `lib/platform/payments.ts`, `invoices.ts`, `contracts.ts` |
| D | Comunicazioni promozionali (novità, guide, offerte) | email; telefono solo per WhatsApp promozionale | art. 6.1.a + art. 130 Codice Privacy: **consenso separato per canale**, mai preselezionato, revocabile | `lib/platform/consent.ts` |
| E | Profilazione | — | non attiva (P2). Il punteggio dei contatti ordina il lavoro interno, non decide nulla verso la persona e non usa dati irrilevanti (`lib/crm-core/lead-score.ts`): da valutare se rientra nel legittimo interesse con bilanciamento documentato | — |
| F | Statistiche del sito (GA4) | eventi senza email né testi, IP anonimizzato | art. 122 Codice Privacy + consenso dal banner; script caricato solo dopo «Accetto» | `components/marketing/analytics.tsx`, `lib/analytics.ts` |
| G | Analisi del manoscritto con AI | estratto ≤ 8.000 parole | art. 6.1.b su richiesta espressa dell'analisi (casella specifica, non un consenso generico) | `lib/platform/analysis.ts`, `lib/ai.ts` |

Pubblicità (Google Ads, Meta Pixel/CAPI, OpenAI Ads): **non presenti nel codice**. Prima di aggiungerli servono: consenso specifico nel banner (categoria «pubblicità»), blocco preventivo, nessun manoscritto/estratto/titolo/nota editoriale/conversazione verso le piattaforme, email e telefono con hash considerati **dati personali** (non anonimi), liste HubSpot verso le piattaforme solo dopo verifica dei consensi.

## Flussi

1. **Preventivatore** (`/preventivo`): la stima si vede prima di lasciare dati; poi nome ed email (telefono facoltativo). Scelte facoltative: canale preferito (email · telefonata · WhatsApp, questi ultimi solo con un numero), promozioni via email, promozioni su WhatsApp (solo con un numero), budget e tempi. Salvati: `leads`, `quotes`, registro consensi. Email al cliente (con link alle preferenze) e a Edgar (area commerciale).
2. **Contatti** (`/contatti`): stesse scelte; «assistenza» va ad Alberto (area operativa).
3. **Agenzie**, **lista d'attesa**: nota informativa, nessuna casella obbligatoria, nessuna promozione.
4. **Statistiche gratuite** (Calamo AI, `components/analisi/statistiche-locali.tsx`): il testo resta nel browser, nessuna registrazione, nessuna chiamata di rete (verificato in test).
5. **Analisi con AI**: richiede l'account; l'estratto va al fornitore AI solo per il report.
6. **CRM interno → HubSpot**: dagli eventi `crm_events` (`lead.created`, `quote.accepted`, `payment.confirmed`, `project.handoff_ready`, `consent.changed`, `lead.feedback`). In HubSpot vanno nome, email, telefono, origine, UTM, dati commerciali del preventivo, stato dei permessi. **Mai** il manoscritto, l'estratto o il testo delle note.
7. **Brevo** (predisposto, non attivo): solo contatti con consenso promozionale email, nome e origine.

## Fornitori (da completare con DPA e trasferimenti)

| Fornitore | Ruolo | Dati | Note da verificare |
|---|---|---|---|
| Vercel | hosting | tutti i dati in transito, log | DPA, sede USA: SCC / Data Privacy Framework |
| Neon (Frankfurt, aws-eu-central-1) | database | tutti i dati salvati | il database in UE **non basta da solo**: verificare DPA, sub-responsabili, accessi di supporto, backup |
| Resend | email transazionali | destinatario, contenuto email | sede USA; dominio `proemios.io` da verificare |
| Stripe | pagamenti | dati di pagamento | titolare autonomo per alcuni trattamenti |
| PayPal | pagamenti (se attivato) | — | non presente nel codice |
| HubSpot | CRM commerciale | contatto, trattativa, permessi | **manca nell'elenco dei responsabili della privacy page** (`config/legal.ts`) |
| Brevo | campagne (predisposto) | email, nome, origine | **manca nell'elenco dei responsabili** |
| Google (GA4) | statistiche | eventi, IP anonimizzato | **manca nell'elenco dei responsabili** |
| Anthropic | analisi AI | estratto del testo | in elenco |
| Meta, OpenAI | pubblicità | — | non presenti nel codice |
| Fatture in Cloud, Vercel Blob | fatture, file | dati fiscali, file | da aggiungere all'elenco |

## Problemi aperti

- La privacy page (`app/privacy/page.tsx`) non elenca HubSpot, Brevo, Google, Fatture in Cloud, Vercel Blob: aggiornamento da preparare come bozza e far approvare.
- Gli indirizzi nel codice (`BRAND.email`) sono su `proemios.it`, le caselle reali su `proemios.io`: allineare prima del lancio (testi legali → bozza).
- Il periodo di conservazione delle richieste non convertite nella privacy page è 24 mesi; la regola proposta qui è 6 mesi (vedi `DATA_RETENTION_POLICY.md`): scegliere e allineare.
- Valutare una DPIA per il trattamento dei manoscritti con AI e per il punteggio dei contatti.
