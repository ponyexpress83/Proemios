# Prompt 12: SaaS B2B, white label, onboarding e ProntoSito. Roadmap

Data: 21 dicembre 2026.

**Verdetto: BLOCCATO per l'implementazione, roadmap consegnata.**

Il Prompt 12 parte da una premessa: «Il B2C deve essere stabile o il perimetro operativo autorizzato». Oggi non è così:
- il Prompt 09 dà NO-GO per il lancio completo;
- il lancio limitato attende l'autorizzazione di Valerio.

Inoltre l'ADR 003 e AGENTS.md vietano di aggiungere `tenant_id` a metà. Per questo non ho scritto codice multi-tenant, non ho creato tenant fittizi o abbonamenti Stripe, e non ho toccato DNS o domini (`proemios.studio` non è stato acquistato).

Quello che segue è il piano, con le condizioni per partire.

## 1. Punto di partenza (ADR 003)

- **Installazione:** una sola azienda, cioè un database Neon, uno spazio Blob e un insieme di credenziali. Proemios è l'unico tenant.
- **Isolamento tra persone:** c'è già, verificato lato server (`demand`/`can`, 404 su ciò che non è proprio o assegnato).
- **Codice già pronto a diventare per tenant:**
  - impostazioni versionate (`setting_versions`);
  - prefissi di storage per progetto;
  - costi AI per progetto (`ai_usage`);
  - eventi con chiave stabile.

## 2. Separazione dei tenant: cosa va coperto, tutto insieme

| Strato | Come | Test negativo richiesto |
|---|---|---|
| Database | `tenant_id` su tutte le tabelle del tenant (classificazione nell'ADR 003), filtro nelle query, **Row Level Security** con un ruolo di runtime non amministrativo | stesse richieste con l'id del tenant B devono dare 404, anche con un id indovinato |
| API e router | tenant dalla sessione e dal dominio verificato lato server, mai dal browser | header o parametro del tenant manomesso: rifiutato |
| File | prefisso per tenant, URL firmati brevi | chiave di storage di B usata da A: rifiutata |
| Code e lavori AI | tenant nella chiave del lavoro e nel lease, budget per tenant | il lavoro di A non legge documenti di B; costo contato una sola volta |
| Cache | tenant nella chiave | nessun risultato condiviso |
| Log, analytics, eventi | tenant nel record, nessun dato personale | export di A senza righe di B |
| Webhook e notifiche | firma e destinazioni per tenant | evento di A mai inviato a B |
| Domini | mappatura univoca dominio → tenant, verifica TXT della proprietà, HTTPS, revoca, protezione dal domain takeover | dominio non verificato: nessun contenuto |
| Supporto Proemios | accesso solo per progetto, a tempo, registrato, revocabile | supporto revocato: 404 |
| Marketing | i contatti di un cliente SaaS non entrano nel CRM o nelle liste di Proemios | test sul registro dei consensi per tenant |

## 3. Onboarding pilota (manuale)

Si crea un tenant di prova, poi l'admin e gli inviti. Seguono:
- servizi e listino;
- ruoli e flussi;
- branding con token dinamici (logo, colori, caratteri, favicon, recapiti, footer, email), senza personalizzazioni scritte nel codice;
- lingua e dominio;
- regole AI e di conservazione;
- funzioni del piano e integrazioni.

L'automazione arriva solo dopo che il mercato ha confermato l'interesse.

Uscita del cliente: export completo (portabilità), offboarding e cancellazione secondo contratto, con verifica.

## 4. Tre modelli di servizio

1. **SaaS autogestito.** Gli editor del tenant fanno la revisione. Il risultato non si presenta come «revisionato da Proemios».
2. **SaaS con servizi aggiuntivi.** La casa editrice acquista lavorazioni dal team Proemios. L'assegnazione è esplicita e limitata al progetto, con condizioni e registro.
3. **White label in outsourcing.** Proemios lavora per conto dell'organizzazione. Ruoli privacy (responsabile o sub-responsabile), subfornitori, trasferimenti e trasparenza AI vanno definiti nel contratto. Nessun accesso generalizzato ai dati del tenant.

**Enterprise:** database, storage, chiavi o istanza dedicati dove serve; SSO; conservazione e SLA da definire. Una sola base di codice, nessun fork permanente. Nessun SLA o certificazione promessi finché non esistono.

## 5. Funzioni, crediti e prezzi (**ipotesi da validare, non da pubblicare né attivare**)

| Piano (ipotesi) | Canone | Operatori | Contenuto | Avvio |
|---|---|---|---|---|
| Essential | 99 €/mese + IVA | 3 | clienti, progetti, Vault, flussi, Kalamos | 290 € |
| Professional | 249 €/mese + IVA | 10 | più preventivatore, area autori, motore AI, revisione, report, automazioni | 790 € |
| White Label | 499 €/mese + IVA | 25 | più dominio, branding, area autore, integrazioni, supporto | 1.490–2.990 € |
| Enterprise | da 999 €/mese + IVA | su preventivo | configurazione e assistenza dedicate | su preventivo |

Prezzi pilota ipotetici: 79, 199 e 399 €. Tutto da approvare.

**Crediti AI:**
- unità comprensibili: parole, cartelle, passaggi;
- conteggio dei token separato (`ai_usage` esiste già);
- registro idempotente, budget, limiti e avvisi;
- **niente illimitato**.

**Benchmark:** l'ipotesi di 15–35 € per l'elaborazione standard di un romanzo medio va verificata con il benchmark reale. Il benchmark del Prompt 07 è BLOCKED (nessuna chiave, nessun budget).

**Modello economico:** il business case deve contare API, ore degli editor, storage, supporto, acquisizione e abbandono. I ricavi non sono profitto.

**Stripe:** nessun prodotto o abbonamento creato, nemmeno in test.

## 6. Proemios Studio e satelliti

- **Presentazione:** B2B separata dal B2C, anche senza dominio dedicato all'inizio. Tema: operazioni, sicurezza, qualità, flusso AI con revisione umana, portale autori, personalizzazione. Le funzioni incompiute non si mostrano come pronte.
- **Moduli:**
  - Kalamos come modulo incorporabile;
  - Secure Vault come infrastruttura riservata;
  - motore AI;
  - Magazine per l'acquisizione.
- **ProntoSito:** si integra con API, widget o link autenticato, con confini di privacy chiari. Niente iframe improvvisati né dipendenze incrociate.

## 7. Condizioni go/no-go per il secondo tenant reale

1. B2C in produzione con i gate del Prompt 09 superati per il perimetro lanciato.
2. Tutti gli strati della sezione 2 implementati insieme, con test negativi A/B verdi e revisione della sicurezza.
3. Contratto SaaS, DPA, eventuali SCC, condizioni AI, SLA e modello di assistenza validati dal legale.
4. Benchmark reale dei costi AI e listino approvato da Valerio.
5. Onboarding provato su due tenant fittizi brandizzati: login, configurazione, dominio, listino, ruoli, crediti, lavorazione, revisione del cliente o di Proemios, export e offboarding.
6. Autorizzazione esplicita di Valerio all'attivazione.

## 8. Fasi proposte

| Fase | Contenuto | Uscita |
|---|---|---|
| 0 | B2C stabile (Prompt 09) | gate superati |
| 1 | ADR 004: tenant e RLS, schema di migrazione additivo, ruolo di runtime | ADR approvato |
| 2 | Strati della sezione 2 su un ramo, con due tenant fittizi | test negativi A/B verdi |
| 3 | Branding con token, mappatura dei domini (senza DNS reale), funzioni del piano e crediti | demo interna |
| 4 | Pilota con un editore, onboarding manuale, contratto firmato | feedback e business case |
| 5 | Listino, abbonamenti Stripe in test, poi live con autorizzazione | primo ricavo ricorrente |

## Checklist dei contratti

- [ ] Contratto SaaS
- [ ] DPA
- [ ] Elenco dei subfornitori
- [ ] SCC, se ci sono trasferimenti
- [ ] Clausole sull'AI (fornitore, conservazione, revisione umana)
- [ ] SLA e assistenza
- [ ] Uscita del cliente e portabilità
- [ ] Riservatezza dei manoscritti dei clienti degli editori
