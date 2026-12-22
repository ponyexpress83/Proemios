# Proemios e HubSpot

Aggiornato il 22/12/2026. **HubSpot è il CRM di Valerio ed Edgar; Proemios è il motore di prezzi, proposte, incassi e produzione.** Si resta sul piano gratuito. Portale: Smart Content Srls, **149747518**. Il portale Acathesis (148973952) non si usa mai: con un id diverso da `HUBSPOT_PORTAL_ID` l'app si ferma prima di ogni altra chiamata.

## 1. Chi fa fede per ogni informazione

| Informazione | Fa fede | In HubSpot |
|---|---|---|
| Identità della trattativa (`proemios_deal_id`), permessi di contatto, stato commerciale Proemios | Proemios | sempre riscritti |
| Prezzi, pacchetti, servizi aggiuntivi, versioni delle proposte, acconti, incassi, provvigioni, attribuzione | Proemios | solo l'importo e un riepilogo nella descrizione |
| Fascicolo, file, manoscritti, lavorazioni, regole di Ernesto | Proemios | **mai** |
| «Chiusura vinta» | Proemios, solo da incasso verificato | chiusa a mano in HubSpot: segnalata, non copiata |
| Fase aperta, note, prossimo passo, titolo | HubSpot, quando li cambia una persona | Proemios li compila solo se vuoti o ancora suoi |
| Fase di chiusura, importo di una proposta vera, responsabile | il cambiamento più recente | se il più recente è quello di HubSpot **non si sovrascrive**: si segnala |
| Nome e telefono del contatto | HubSpot se già presenti | Proemios completa solo i campi vuoti |

Una trattativa è «allineata» solo quando, **rileggendola da HubSpot dopo la scrittura**, fase, importo, responsabile e id coincidono. Se anche uno solo non coincide resta «Da controllare», con avviso a chi gestisce i collegamenti e al venditore.

## 2. Proprietà: tre personalizzate

Il piano gratuito ne ammette 10 in tutto l'account, comprese quelle già create.

| Oggetto | Proprietà | A cosa serve |
|---|---|---|
| Trattativa | `proemios_deal_id` | evita i doppioni (senza, la sincronizzazione non parte) |
| Contatto | `proemios_stato_consensi` | dice chi non va contattato (senza, la sincronizzazione non parte) |
| Trattativa | `proemios_stato` | stato commerciale e di produzione, utile ma non indispensabile |

Il resto usa campi standard: importo, fase, responsabile, descrizione, prossimo passo, priorità, motivo di perdita, data di chiusura. La descrizione finisce con il collegamento `…/spazio?lead=…`, che si apre solo dopo l'accesso a Proemios.

**Inventario prima di creare.** Il primo passo del collaudo (§6) elenca le proprietà personalizzate già presenti e il limite dell'account. Nessuna proprietà esistente viene cancellata. Se non c'è posto per le due indispensabili, la sincronizzazione resta ferma con la coda intatta e lo dice in Diagnostica.

## 3. Fasi

Nessuna pipeline nuova. Id letti dal portale il 21/12/2026.

| Concetto voluto | Fase esistente | Id | Chi la imposta |
|---|---|---|---|
| Nuovo lead | Nuovi lead | `6611107035` | Proemios |
| Contatto da qualificare | In attesa di risposta | `6611107036` | Edgar |
| Cliente qualificato | Appuntamento pianificato | `appointmentscheduled` | Edgar |
| Preventivo in preparazione | Qualifica all'acquisto | `qualifiedtobuy` | Proemios |
| Preventivo inviato | Preventivo inviato | `contractsent` | Proemios (anche «accettato, in attesa di acconto»: il dettaglio è in `proemios_stato`) |
| Negoziazione | Responsabile delle decisioni coinvolto | `decisionmakerboughtin` | Edgar |
| In attesa di decisione | Preventivo inviato, o «Non risponde» | `contractsent`, `6611107037` | Edgar |
| Chiuso vinto | Chiusura vinta | `closedwon` | Proemios, solo da incasso verificato |
| Chiuso perso | Chiusura persa | `closedlost` | Proemios |

«Esito AddLance da verificare» (`6616470728`) non viene toccata.

**Conseguenze per le trattative già presenti: nessuna.** Non si spostano e non si rinominano. L'unico contatto con una trattativa esistente avviene se quella persona manda una richiesta dal sito e ha già una trattativa aperta: Proemios la collega (aggiunge id, stato e, se manca, il responsabile) e lascia fase, importo, titolo e note come sono.

**Facoltativo:** rinominare «Qualifica all'acquisto» in «Preventivo in preparazione» e «Responsabile delle decisioni coinvolto» in «Negoziazione». Cambia l'etichetta anche per le 7 trattative che oggi sono in «Qualifica all'acquisto»; gli id e le trattative restano. Lo decide il titolare in HubSpot; il codice non cambia.

## 4. Come funziona la sincronizzazione

1. Ogni fatto commerciale (`crm_events`) entra nella coda persistente `hubspot_sync_jobs`, una volta sola.
2. Per ogni trattativa si confrontano lo **stato attuale** di Proemios, l'ultimo valore inviato e lo stato attuale di HubSpot. Non si «ripetono» eventi: rifare un giro non cambia nulla.
3. Si scrive solo ciò che è diverso, si rilegge, si confronta.
4. Gli id di contatto e trattativa restano in `hubspot_links`, per portale. Se si perdono, la trattativa si ritrova tra quelle del contatto o per `proemios_deal_id`.

| Situazione | Comportamento |
|---|---|
| HubSpot fermo, limite di chiamate | tutto resta in coda senza consumare tentativi; avviso dopo un'ora, al massimo uno al giorno |
| Chiave senza permessi, portale o fasi sbagliati | ferma, coda intatta, avviso subito |
| Errore su una trattativa | attesa crescente, fino a 8 tentativi, poi «serve una persona» con avviso |
| Risposta persa dopo una creazione | al tentativo seguente la trattativa si ritrova: nessun doppione |
| Risposta parziale | non si decide: si riprova |
| Record eliminato in HubSpot | non si ricrea da solo; «Riprova» nel pannello lo ricrea |
| Contatto cancellato in Proemios (privacy) | non torna in HubSpot; un avviso indica quale contatto eliminare a mano |

**Controllo giornaliero.** Il lavoro giornaliero ricontrolla ogni trattativa collegata, aperta o chiusa da poco, e riprova quelle fallite.
**Pannello.** Impostazioni CRM → Diagnostica → «Allineamento con HubSpot»: esiti, differenze, «Usa il valore di Proemios», «Riprova», «Controlla tutte adesso». Serve `integrations.manage`.

## 5. Persone e responsabilità

HubSpot è per Valerio ed Edgar. **Alberto non ha un account HubSpot**: riceve la notifica e il passaggio in Proemios quando contratto, ordine e incasso sono verificati, senza accesso a clienti, trattative o importi (`lib/platform/crm-handoff.ts`).

Ogni venditore si collega al suo responsabile HubSpot dal Team; vale solo dopo la conferma dell'API Owners sul portale autorizzato. Un responsabile non collegato rende la trattativa «Da controllare». Senza venditore vale `HUBSPOT_SALES_OWNER_EMAIL`.

## 6. Configurazione e collaudo sul portale vero

**Chiave del servizio** (HubSpot → Impostazioni → Integrazioni o Sviluppo). Permessi:
`crm.objects.contacts.read/write`, `crm.objects.deals.read/write`, `crm.objects.owners.read`, `crm.schemas.contacts.read/write`, `crm.schemas.deals.read/write` e lettura/scrittura delle attività («tasks»), se il portale le mostra. Non servono righe d'ordine, marketing, automazioni, file, ticket o impostazioni.

**Variabili** (Vercel, Production): `HUBSPOT_ACCESS_TOKEN` (Sensitive), `HUBSPOT_PORTAL_ID=149747518`, `HUBSPOT_SALES_OWNER_EMAIL`. Le fasi hanno già i valori giusti: si cambiano solo con `HUBSPOT_DEAL_STAGE_LEAD`, `_READY`, `_SENT`, `_ACCEPTED`, `_WON`, `_LOST`. In anteprima la sincronizzazione parte solo con `HUBSPOT_SYNC_PREVIEW=1`: vuoto o `0` la tengono spenta.

**Copione** (`tests/hubspot-collaudo.test.ts`): usa il motore dell'app con un database in memoria, quindi niente resta acceso.

1. `HUBSPOT_COLLAUDO=lettura`: portale, proprietà già presenti, limite, fasi, permessi. Nessuna scrittura.
2. Se c'è posto per tre proprietà: `HUBSPOT_COLLAUDO=scrittura`. Un contatto `collaudo-proemios-…@example.com` e una trattativa «COLLAUDO … (da eliminare)»: creazione, aggiornamento, ripetizione senza doppioni, modifica concorrente, chiusura come persa. Stampa gli id.
3. Il titolare elimina i due record. Le tre proprietà restano: sono quelle definitive.

## 7. Stato delle verifiche

| Scenario | Simulatore (`tests/hubspot-sync.test.ts`) | Portale vero |
|---|---|---|
| 1 contatto · 2 trattativa · 3 nuova richiesta dello stesso contatto | PASS locale | NON ESEGUITO |
| 4 modifica del preventivo · 5 riassegnazione · 6 cambio fase | PASS locale | NON ESEGUITO |
| 7 vinta · 8 persa | PASS locale | NON ESEGUITO |
| 9 HubSpot fermo · 10 ripresa dopo un errore · 11 richiesta ripetuta | PASS locale | NON ESEGUITO |
| 12 modifica concorrente | PASS locale | NON ESEGUITO |
| Portale, fasi, utenti, automazioni attive (nessuna) | — | letti da Cowork il 21/12/2026 |
| Permessi della chiave, limite e inventario delle proprietà | PASS locale | BLOCCATO: serve la chiave |

Non fatto: codice di tracciamento HubSpot, moduli HubSpot, Inbox. Richiederebbero nuovo consenso e aggiornamento dell'informativa.
