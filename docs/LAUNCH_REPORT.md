# Rapporto di lancio

## Rilascio finale · 16/12/2026

Legenda degli esiti: **PASS** provato davvero · **FAIL** provato e non funziona · **BLOCKED** non provabile senza un accesso o una decisione · **NOT TESTED** non ancora provato · **DEFERRED** rimandato dopo il lancio. Un servizio esterno provato solo con un simulatore non è mai PASS.

**Esito: NO-GO per la produzione oggi.** Il codice del sito commerciale è pronto e collaudato sull'anteprima, ma `proemios.io` non è collegato, la produzione esegue ancora la versione del 06/10/2026 (con il listino pubblico), l'email non parte (dominio Resend non verificato) e HubSpot non è stato provato con il portale di Proemios. Pubblicare adesso perderebbe richieste commerciali o le registrerebbe senza avvisare nessuno.

| Voce | Dato |
|---|---|
| Ramo / PR | `claude/proemios-complete-v1-w78xtx`, PR #35 (bozza) verso `release/team-demo-2026-10-14`; produzione da `claude/kalamos-studio-phase-1-6z6xyw` tramite PR #28 |
| Commit | `0ec3be2` (codice) e `ce7cf83` (documenti); i commit successivi toccano solo il controllo `verify-deploy` e i documenti |
| Anteprima | deployment `dpl_DHpCTePo4VwAsPdXerVvRTX69df7` (commit `ce7cf83`), regione `fra1`, protetta da Vercel Authentication; `verify-deploy` 15/15 superati, preventivatore riprovato online |
| Produzione | `proemios.vercel.app`, versione del 06/10/2026, **non toccata** |

### Livello A · sito commerciale essenziale

| Controllo | Esito | Prova |
|---|---|---|
| Homepage senza prezzi nell'HTML (test A) | PASS | `tests/home-acceptance.test.ts`, `scripts/verify-deploy.mjs` sull'anteprima |
| Hero, CTA, navigazione, menu mobile, un solo skip link | PASS | screenshot 360–1920 px, nessun overflow orizzontale, nessun errore in console |
| Esempio correzione/editing leggibile e accessibile | PASS | screenshot; testo per lettori di schermo «tolto/aggiunto» |
| Preventivatore: 10 scenari, importi uguali al motore del server | PASS | collaudo Playwright + `computeQuote` |
| Riepilogo costi che torna con urgenza/sconto/minimo | PASS (dopo correzione) | `tests/quote-summary.test.ts`; prova nel browser: voci + maggiorazione = imponibile |
| Ricarica e Indietro/Avanti del browser nel preventivatore | PASS (dopo correzione) | prova Playwright in locale; nessun dato personale salvato nel browser |
| Servizio singolo non forzato nei pacchetti | PASS con nota | «Solo un servizio» dà una sola proposta; nel «Percorso completo» con un solo servizio compare l'avviso con il passaggio al servizio singolo. Il motore dei pacchetti non è stato cambiato |
| Dettatura facoltativa, senza messaggi tecnici | PASS | pulsante solo se il browser la supporta; chiusura dopo 12 s di silenzio |
| Kalamos: 29/30/100/1.000/8.000/9.500 parole, TXT, DOCX, file non valido | PASS | nessuna parola del testo nelle richieste di rete né nella memoria del browser |
| Kalamos: modulo del report manda solo numeri e contatti | PASS | corpo della richiesta controllato |
| Salvataggio di una richiesta (preventivo, contatto, report) sull'anteprima | BLOCKED | l'anteprima non ha database: risponde 503 con messaggio chiaro, nessun falso «inviato» |
| Notifica della richiesta a Edgar | BLOCKED | Resend: dominio `proemios.io` non verificato; chiave e `EMAIL_*` non impostate su Vercel |
| HubSpot (contatto, trattativa, proprietario, UTM, consensi, doppioni) | BLOCKED | il connettore disponibile è collegato a un altro portale; nessun test scritto lì. Verificato solo con il simulatore |
| Consulenze: tipo mantenuto, titolo adattato, nessun importo | PASS | `/contatti?motivo=consulenza&tipo=…` |
| WhatsApp: pulsante flottante fuori dai moduli, link discreto su preventivo/contatti/analisi | PASS | il clic non è una conversazione |
| Consenso analytics condiviso, revoca immediata | PASS | `tests/consent.integration.test.ts` e componenti |
| Privacy, termini, cookie | NOT TESTED (legale) | testi in bozza da far validare |
| SEO tecnico: canonical su `proemios.io`, sitemap senza date inventate, nessuna pagina privata, descrizioni ≤ 160 | PASS | crawl di 52 URL, tutte 200, zero 404/5xx |
| Dati strutturati: Organization, WebSite, Service (senza prezzi), BreadcrumbList, FAQPage, Article | PASS | pagine servizio aggiornate |
| Guide «in redazione» e presentazione interna non pubbliche | PASS | 404 in produzione |
| Indicizzazione | DEFERRED | resta bloccata finché `PROEMIOS_PRODUCTION_READY=1` non viene autorizzato |
| Dominio `proemios.io` su Vercel, HTTPS, www → apex | BLOCKED | il token Vercel salvato non ha accesso al team |

### Aggiornamento 16/12/2026, mattina

- **Vendita assistita**: finché accessi ed email non sono attivi (`authConfigured()` e `mailConfigured()`), la pagina finale del preventivo non propone «Crea l'account» né il pagamento online. Registra il pacchetto scelto e dice che il consulente commerciale ricontatta il cliente. Test: `tests/assisted-sale.test.ts`. Anche il footer nasconde «Accedi all'area autori».
- FAQ: tolta la promessa «i pagamenti passano da Stripe» (checkout non collaudato); aggiunte risposte dirette su editing/correzione bozze, ghostwriting, cartelle, pubblicazione, uso dell'AI e protezione dei manoscritti. Le pagine editing, correzione bozze e ghostwriting hanno FAQ specifiche, anche in FAQPage, e title più descrittivi.
- Testi: «Preventivo basato sulle tariffe configurate» sostituito con un testo per il cliente; la nota sulla dettatura dice solo ciò che serve per la privacy.
- Audit dei fogli di stile e piano di consolidamento: `CSS_AUDIT.md`.
- Da confermare dal titolare prima di pubblicizzarli: acconto 40% (`DEPOSIT_RATE`), urgenza +30% (`RUSH_SURCHARGE`). PayPal non è integrato e non compare nel sito pubblico.

### Livello B · piattaforma completa

| Controllo | Esito | Motivo |
|---|---|---|
| Registrazione, verifica email, recupero password | BLOCKED | servono Resend e le variabili di autenticazione su Vercel |
| Area autore e cruscotti di Edgar e Alberto | BLOCKED | dipendono dagli account; il link «Area autori» resta nascosto finché accessi ed email non sono configurati |
| Pagamenti Stripe (sandbox), webhook, acconto, progetto | NOT TESTED | nessuna chiave di test disponibile in questa sessione |
| PayPal | NOT TESTED | non dichiarato operativo |
| Contratto, ordine, commessa, documenti, consegne | NOT TESTED su anteprima | verificati in test automatici (PGlite) |
| Automazioni e sequenze di recupero | DEFERRED | spente finché non provate |

### Lighthouse (anteprima del 15/12, commit 12346d3)

| Pagina | Mobile perf / a11y | Desktop perf / a11y | LCP mobile |
|---|---|---|---|
| `/` | 86 / 96 | 100 / 96 | 2,9 s |
| `/servizi/editing` | 85 / 94 | 100 / 94 | 2,9 s |
| `/preventivo` | 88 / 100 | 93 / 100 | 3,2 s |
| `/analisi-manoscritto` | 84 / 100 | 100 / 100 | 2,8 s |

Best Practices 93 per lo script della barra di Vercel bloccato dalla CSP (solo anteprima). SEO basso sull'anteprima per scelta (`noindex`). Contrasti e ordine dei titoli segnalati sono stati corretti in `0ec3be2`; i punteggi vanno rimisurati sull'anteprima nuova.

### DNS di `proemios.io` (nessun record modificato)

| Tipo | Nome | Valore | Finalità | Stato | Conflitto |
|---|---|---|---|---|---|
| MX | `@` | quelli attuali di Google Workspace | posta | da lasciare invariati | nessuno: Resend usa il sottodominio `send` |
| A | `@` | valore indicato da Vercel nel pannello Domini (di solito `76.76.21.21`) | sito | BLOCKED | da controllare se esiste già un A su `@` |
| CNAME | `www` | valore indicato da Vercel (di solito `cname.vercel-dns.com`) | sito | BLOCKED | da controllare |
| TXT | `resend._domainkey` | chiave DKIM fornita da Resend (`p=MIGfMA0GCSq…`) | firma email | da inserire | nessuno |
| MX | `send` | `feedback-smtp.eu-west-1.amazonses.com`, priorità 10 | ritorni di Resend | da inserire | nessuno con gli MX di `@` |
| TXT | `send` | `v=spf1 include:amazonses.com ~all` | SPF di Resend | da inserire | nessuno: l'SPF di Google su `@` resta com'è |
| TXT | `_dmarc` | da decidere (proposta: `v=DMARC1; p=none; rua=mailto:info@proemios.io`) | DMARC | da decidere | se esiste già, non duplicarlo |

### Tre azioni per Valerio

1. **Vercel**: salvare un token con accesso al team (Impostazioni dell'ambiente → segreti), così collego `proemios.io` e imposto le variabili; inserire tu `RESEND_API_KEY` ed `EMAIL_FROM` su Vercel.
2. **DNS**: aggiungere i tre record Resend e i due di Vercel della tabella sopra, senza toccare gli MX di Google Workspace.
3. **HubSpot e decisioni commerciali**: darmi accesso al portale HubSpot di Proemios (con Edgar invitato come venditore, non amministratore) e confermare per iscritto lo sconto del 10% per bonifico anticipato e la maggiorazione urgenza del 30% (oggi il listino applica +30% per la consegna prioritaria; lo sconto bonifico non esiste nel codice e non è stato aggiunto).

Quando questi tre punti sono fatti: unione PR #35 → rilascio → PR #28 (con il tuo sì), migrazioni dentro la finestra `PRODUCTION_MIGRATION_UNTIL`, prova reale di una richiesta fino a Edgar e HubSpot, poi `PROEMIOS_PRODUCTION_READY=1`.

## Storico · 15/12/2026: lead, recuperi, CRM e privacy

Aggiornato il 15/12/2026. Legenda: **scritto** nel codice · **verificato** in test (PGlite, dati fittizi, nessun invio reale) · **attivo** in produzione.

## In sintesi

- Produzione (`proemios.vercel.app`): esegue ancora la demo del 06/10/2026. **Nulla di questo lavoro è attivo in produzione.** Il passaggio richiede l'unione delle PR verso il ramo di produzione con la finestra di migrazione (`PRODUCTION_MIGRATION_UNTIL`) e l'email configurata.
- Database di produzione (Neon «Proemios», Frankfurt): collegato su Vercel (`DATABASE_URL`), ancora vuoto; le migrazioni 0000–0017 si applicano alla prima build di produzione autorizzata.
- Email (Resend, dominio `proemios.io`): dominio aggiunto, **non verificato** (record DNS da inserire); chiave e variabili `EMAIL_*` non ancora su Vercel (token Vercel senza accesso al team).
- HubSpot: sincronizzazione scritta e verificata con un HubSpot simulato; **non provata** con l'account reale (manca il token della app privata). Edgar non risulta tra gli utenti HubSpot (c'è solo Alberto).

## P0 — stato

| Voce | Scritto | Verificato | Attivo |
|---|---|---|---|
| Moduli senza consenso privacy obbligatorio, nota informativa, scelte separate (email/WhatsApp promozionali, canale preferito) | sì | sì (test 1-6) | no |
| Registro dei consensi con versione dell'informativa e del testo, provenienza, revoche, opposizioni | sì (migrazione 0017) | sì | no |
| Revoca per persona su tutte le richieste, pagina preferenze con link firmato e scadenza | sì | sì | no |
| Blocco tecnico delle promozioni non autorizzate (automazioni e attività manuali) | sì | sì (test 3, 6, 7-8, 15-17) | no |
| Permessi riletti prima di ogni invio | sì | sì | no |
| HubSpot: stato dei permessi dal registro, revoca non sovrascritta, budget e tempi, motivo indicato | sì | sì (simulato) | no |
| Dashboard di Edgar: permessi e canali, valore potenziale, giorni dall'ultima attività, storico scelte | sì | tipi e lint; nessun test d'interfaccia | no |
| Instradamento email: commerciale → Edgar, assistenza → Alberto, resto → info | sì | sì | no (manca Resend) |

## P1 — stato

| Voce | Stato |
|---|---|
| Recupero dei pagamenti abbandonati (regola versionata, fermi, limite settimanale) | scritto e verificato; già presente, ora legato al registro |
| Sequenze T+5/10/30 giorni | non aggiunte: si configurano come passi della regola `recovery-rules` con scopo promozionale (partono solo con consenso) |
| Motivo del mancato acquisto, volontario | scritto e verificato |
| Assistente commerciale (solo bozze) | già presente, spento finché `ai-rules` non lo abilita |
| Report avanzati (scontrino medio, tasso di recupero, revoche) | **non fatto** |

## P2

Non avviato, come previsto: punteggio avanzato, profilazione, retargeting, analisi predittiva.

## I 20 test del §49

File `tests/consent.integration.test.ts` (14 casi che coprono i 20 punti) e `tests/hubspot-sync.test.ts` (revoca verso HubSpot). Suite completa: **306 test superati**, typecheck e lint puliti.

| # | Controllo | Esito |
|---|---|---|
| 1 | Preventivo senza consenso promozionale | superato |
| 2 | Preventivo ricevuto (email in coda con link alle preferenze) | superato |
| 3 | Nessuna promozione senza autorizzazione | superato |
| 4 | Ricontatto solo se chiesto | superato |
| 5 | Email sì, WhatsApp no | superato |
| 6 | WhatsApp promozionale bloccato anche a mano | superato |
| 7 | Revoca prima di un invio programmato | superato |
| 8 | Invio annullato | superato |
| 9 | Statistiche Kalamos senza registrazione | superato |
| 10 | Il testo non lascia il browser (nessuna chiamata di rete) | superato |
| 11 | Report personalizzato: richiesta esplicita | superato (verifica dello schema; il flusso completo con AI ha i suoi test) |
| 12 | Lead salvato senza doppioni, eventi per HubSpot | superato |
| 13 | Rifiuto dei tracciamenti | superato |
| 14 | Tracciamenti restano bloccati | superato |
| 15 | Preventivo abbandonato | superato |
| 16 | Permessi verificati prima del follow-up | superato |
| 17 | L'acquisto esclude dal recupero | superato |
| 18 | Richiesta di cancellazione | superato |
| 19 | Gestita nei sistemi interessati (revoca → HubSpot/Brevo; passaggi manuali indicati) | superato per la parte automatica; cancellazione in HubSpot **manuale** |
| 20 | Nessun manoscritto verso sistemi pubblicitari | superato (gli eventi scartano email e testi lunghi; non ci sono pixel pubblicitari) |

## Controlli di sicurezza e accountability (§47)

| Voce | Stato |
|---|---|
| Permessi server-side per ruolo (Edgar venditore, Alberto operativo, Finance separato) | nel codice (`permissions.ts`); assegnazione reale dei ruoli da fare all'invito |
| Cancellazione dati | solo titolare con 2FA recente, con audit |
| Credenziali | solo variabili d'ambiente; nessun segreto nel repository |
| Neon | in UE; da verificare DPA, accessi di supporto, backup e loro durata |
| Fornitori e DPA | elenco in `PRIVACY_DATA_MAP.md`; HubSpot, Brevo, Google, Fatture in Cloud, Vercel Blob mancano dall'informativa |
| Trasferimenti extra-SEE | Vercel, Resend, Anthropic, HubSpot: verificare SCC/DPF |
| DPIA | da valutare (manoscritti con AI, punteggio dei contatti) |
| Incidenti | procedura non documentata in questo lavoro |

## Problemi aperti (da decidere)

1. Testi delle scelte e informativa: validazione professionale (`config/consent-texts.ts`, `app/privacy/page.tsx`). Il codice non dichiara la conformità.
2. Periodo di conservazione: informativa 24 mesi, proposta 6 mesi. La regola parte spenta.
3. Dominio allineato il 15/12/2026: sito ed email su `proemios.io`; resta da collegare il dominio a Vercel.
4. Cancellazione in HubSpot e Brevo: manuale.
5. WhatsApp Business, landing, guide, download: non presenti.
6. Report avanzati per il titolare: non fatti.
7. Registro pubblico delle opposizioni per le telefonate promozionali: procedura manuale da definire.
