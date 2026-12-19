# Redesign della homepage (dicembre 2026)

Stato: **scritto nel codice · verificato in test · verificato sull'anteprima Vercel del branch** (15/12/2026, aggiornato il 16/12/2026). La produzione non è stata toccata.

Immagini: `editor-desk.webp` ed `editorial-hero.webp` sono nel repository dal 05/10/2026 (commit 3a2f643) senza nota di provenienza. Prima del lancio pubblico il titolare conferma che sono di proprietà o con licenza d'uso commerciale.

## Cosa cambia

| Prima | Dopo |
|---|---|
| Sezione «Prezzi di partenza» con tariffe calcolate in pagina | Sezione «Ogni libro è diverso. Anche il suo preventivo.»: fattori del prezzo, pulsante «Scopri quanto costa il tuo progetto» → `/preventivo`, assistente «Descrivilo a parole». Nessun importo nell'HTML |
| Header «Preventivo» | Header «Calcola il preventivo» → `/preventivo` (anche nel menu mobile) |
| Hero: «Calcola il preventivo» + «Parla con un editor» | Hero: «Calcola il tuo preventivo» → `/preventivo` · «Analizza il tuo testo» → `/analisi-manoscritto` |
| Analisi gratuita poco visibile | Sezione Kalamos «Il tuo manoscritto è pronto per il prossimo passo?» |
| Nessuna consulenza | Sezione «Un professionista al tuo fianco.» con colloquio conoscitivo gratuito, consulenza editoriale, sessione sul manoscritto |
| Oggetti inclinati, rotazioni, gradienti sui titoli | Composizione piatta e allineata, colori pieni, nessuna rotazione decorativa |

I prezzi nel database, nel motore (`lib/pricing.ts`) e nel listino (`config/pricing.ts`) non sono cambiati. Il preventivatore li calcola come prima, lato server.

## Struttura (componenti in `components/home/home-page.tsx`)

1. **Hero** (fondo carta chiaro, dal 16/12/2026): titolo «Dai forma alla tua storia.», sottotitolo «Scrittura, editing e pubblicazione. Il tuo prossimo libro comincia qui.», due pulsanti (preventivo, analisi), foto reale del tavolo di lavoro (`public/images/editor-desk.webp`). I fogli HTML dimostrativi sono stati tolti.
2. **Percorsi**: libro finito, materiali da trasformare, singolo servizio → preventivatore con lo stato già scelto.
3. **Dimostrazione**: lo stesso paragrafo con correzione di bozze (solo errori oggettivi: accenti, concordanze, refusi) e con editing (anche lo stile). Legenda «barrato = tolto · sottolineato = aggiunto»; per i lettori di schermo le modifiche sono annunciate come «tolto/aggiunto». Nota «Testo dimostrativo».
4. **Servizi**: indice numerato dai contenuti esistenti.
5. **Kalamos** (`#analisi-gratuita`): analisi gratuita nel browser, poi report via email solo se lo chiede l'autore.
6. **Preventivo senza prezzi** (`.hp-quote`).
7. **Metodo e fiducia**: foto, fasi di lavoro, garanzie già presenti nel contratto.
8. **Portfolio**: non incluso. Non esiste materiale autentico approvato; non si inventano copertine, clienti o recensioni.
9. **Consulenze** (`#consulenze`).
10. **FAQ e CTA finale**.

## Design token (`app/design-system.css`)

Carta `#f8f5ef`, inchiostro `#202331`, corallo `#f16650` (testo su chiaro `#b23e2a` per il contrasto), bordeaux `#692f40`, salvia `#b9c9ba`, sabbia `#e5d6c1`, bianco. Titoli serif, testo sans, scala tipografica, spaziature `--ds-s1…s9`, larghezza 1240px, raggi 6/14px. Le variabili storiche del sito pubblico sono rimappate sui token, quindi anche le altre pagine pubbliche prendono la nuova palette. Le rotazioni decorative ereditate sono neutralizzate; resta solo il libro 3D funzionale (`.book-volume`). `app/home.css` contiene solo classi `.hp` e nessuna `rotate`, `skew` o `clip-path` (verificato da test).

## Kalamos (analisi gratuita)

- Le statistiche si calcolano nel browser; il testo non lascia il dispositivo.
- «Ricevi il report via email» chiede nome ed email solo in quel momento e invia al server **soltanto i numeri** (`statistiche` con schema `strict`: un campo `testo` viene rifiutato con 422).
- Il consenso promozionale resta separato e non preselezionato; il report non lo implica.
- L'analisi avanzata con AI resta spenta.

## Consulenze

- Catalogo versionato `consultation-catalog` (`lib/consultations.ts`), modificabile da Impostazioni CRM con anteprima e approvazione come le altre regole.
- Predefinito: `published: false`, nessun prezzo. Il colloquio conoscitivo è gratuito; le altre due mostrano «Costo e durata indicati prima di confermare».
- Gli importi compaiono solo con `published: true` approvato.
- Non esiste un sistema di prenotazione: i pulsanti dicono «Richiedi…» e portano a `/contatti?motivo=consulenza&tipo=…`. La richiesta crea contatto e richiesta, emette `lead.created` (quindi va a HubSpot quando è collegato) ed è instradata al commerciale.

## WhatsApp Business

Numero confermato dal titolare il 15/12/2026 (+39 320 536 1486), salvato in `config/brand.ts`; `NEXT_PUBLIC_WHATSAPP_NUMBER` lo sostituisce e `off` spegne il pulsante. Il pulsante: messaggio legato alla pagina, nascosto su preventivatore, contatti, analisi e aree riservate per non coprire i moduli. Il clic non è registrato come conversazione né come contatto.

## Test (A–L)

| Test | Dove | Esito |
|---|---|---|
| A nessuna griglia prezzi, nessun «€» in homepage | `tests/home-acceptance.test.ts`, `scripts/verify-deploy.mjs` | superato in locale |
| B header «Calcola il preventivo» | idem | superato |
| C hero «Calcola il tuo preventivo» | idem | superato |
| D hero «Analizza il tuo testo» | idem | superato |
| E secondario → `/analisi-manoscritto` | idem | superato |
| F «Parla con un editor» non è il secondario dell'hero | idem | superato |
| G sezione Kalamos | idem | superato |
| H percorso consulenza fino al modulo | idem + browser locale | superato |
| I preventivatore salva con i prezzi del motore | `tests/home-leads.integration.test.ts` | superato |
| J richiesta salvata con evento `lead.created` | idem (HubSpot simulato: l'evento è quello che la sincronizzazione legge) | superato in test; HubSpot reale non verificato |
| K consensi e preferenze rispettati (revoca → invio promozionale bloccato) | idem | superato |
| L il deployment pubblicato contiene le modifiche | `VERCEL_SHARE_TOKEN=… node scripts/verify-deploy.mjs <url> --preview` + browser | superato il 15/12/2026 su `dpl_2JAouoN67j46rjjLofaoz1sg3pb3` (commit `e304c96`), alias del branch: 14/14 controlli, 13/13 prove dei pulsanti, nessun overflow a 390/768/1440 |

## Problemi trovati e non risolti qui

- **/accedi «area autore in attivazione» sulle anteprime**: `authConfigured()` richiede `DATABASE_URL`, `BETTER_AUTH_SECRET` e `APP_URL`; su Vercel sono impostate solo per Production. Serve aggiungerle all'ambiente Preview (decisione del proprietario: l'anteprima userebbe lo stesso database).
- **Regione**: dal 15/12/2026, su autorizzazione del titolare, `vercel.json` fissa le funzioni a `fra1` (Francoforte), vicino al database Neon. Vale per le anteprime da subito e per la produzione al prossimo rilascio.
- **Dominio**: deciso il 15/12/2026, `proemios.io` per sito ed email (`config/brand.ts`). Il dominio non è ancora collegato al progetto Vercel: richiede i record DNS, da approvare.
