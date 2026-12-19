# Proemios: report per il rilascio commerciale (19 dicembre 2026)

Ramo `claude/proemios-complete-v1-w78xtx`, PR 35 (bozza). Non è stato fatto nessun merge, nessuna migrazione su dati reali, nessun pagamento, fattura o email reale.

**Verdetto: non ancora pronto per il lancio.** Il sito pubblico, il preventivatore e gli accessi funzionano sulla build di produzione in locale. Sull'anteprima Vercel, però, accessi, email, pagamenti e HubSpot restano da collegare: mancano le credenziali dell'ambiente (vedi sotto). Il percorso commerciale pubblicizzato (preventivo → proposta → acconto → progetto) non si può dichiarare funzionante finché non è provato in sandbox sull'anteprima.

Legenda: **scritto** (nel codice) · **verificato** (in un test eseguito) · **attivo** (in produzione: niente di questo report è attivo, la produzione non è stata toccata).

## 1. Cosa è cambiato

| Commit | Contenuto | Ripristino |
|---|---|---|
| `d045ba5` | Proposta D: apertura con il solo libro, pulsanti grandi, «Kalamos» con la K | `git revert d045ba5` |
| `a714ba8` | **Fasi B e C insieme** (un errore di staging le ha unite in un solo commit): D diventa la homepage su `/`; identità scura su tutte le pagine (`app/arte.css` globale, nuovo `app/pagine.css`); voce attiva nella navbar; barra fissa del telefono che non copre apertura, menu e CTA finali; CTA con il servizio e con il percorso; richiesta di promozione dedicata (`/contatti?motivo=promozione`); importi chiari (imponibile, IVA, totale, acconto, saldo); etichetta «Totale del servizio»; Kalamos non passa più la lunghezza dell'estratto al preventivo | `git revert a714ba8` torna a `d045ba5` |
| questo commit | Collaudo automatico `scripts/collaudo-sito.mjs`; soglia di Kalamos sempre visibile e contatore che avvisa sotto le 30 parole; la scelta «solo lavorazione umana» compare nella scheda del progetto per le persone assegnate (test in `tests/studio.integration.test.ts`); accessi team e partner nel footer, separati dall'area autore; questo report e le schermate in `docs/lancio/` | `git revert <commit>` |

## 2. Bug trovati e stato

| # | Bug | Stato |
|---|---|---|
| 1 | Il logo portava alla vecchia homepage chiara | Risolto: `/` è la D (F05) |
| 2 | Le CTA finali dei servizi portavano a `/preventivo` senza il servizio | Risolto (F07, `tests/prefill-links.test.ts`) |
| 3 | «Il lavoro dietro ogni pagina» nell'editing puntava a sé stesso | Risolto: va a `/come-funziona` |
| 4 | Promozione: `/preventivo?servizio=promozione` non preselezionava niente | Risolto: richiesta dedicata, anche per libri già pubblicati (F27) |
| 5 | CTA dei percorsi generiche | Risolto: portano `?percorso=` (F08) |
| 6 | Kalamos passava la lunghezza dell'estratto come lunghezza del libro | Risolto: il link chiede la lunghezza del libro completo (F23) |
| 7 | «Consigliato, IVA inclusa» anche per il servizio singolo | Risolto: «Totale del servizio, IVA inclusa» (F15) |
| 8 | Acconto da 751 € accanto al totale IVA inclusa, senza spiegazione | Risolto: imponibile, IVA, totale, acconto e saldo, con acconto + saldo = totale (F16) |
| 9 | La soglia minima di Kalamos compariva solo dopo il clic | Risolto (F22) |
| 10 | «Solo lavorazione umana» visibile al team solo sul preventivo, non sul progetto | Risolto; il blocco delle lavorazioni AI era già attivo (`HUMAN_ONLY`) |
| 11 | Accesso, registrazione, team e partner mostrano «in attivazione» sull'anteprima | **Aperto (BLOCKED)**: sull'anteprima mancano le variabili di database e di accesso (§5) |
| 12 | CLS intermittente su `/analisi-manoscritto` da telefono (0,159 in una misura su due) | Aperto, minore: dipende dall'arrivo del font |
| 13 | L'area autore usa ancora la barra laterale corallo della fase 3, non i toni notte della D | Aperto: da allineare, non bloccante |

Caso di riferimento verificato nel browser: 80.000 parole, solo editing, prioritaria = **1.877,00 € imponibile, 2.289,94 € IVA inclusa**, acconto 916,22 €, saldo 1.373,72 €. Le tariffe e `DEPOSIT_RATE` non sono state toccate.

## 3. Collaudo automatico (Playwright, build di produzione in locale)

`COLLAUDO_URL=http://127.0.0.1:3211 COLLAUDO_MAIL_DIR=… node scripts/collaudo-sito.mjs`: il server è `next start` con database Postgres locale di prova, posta di prova su cartella, identità `@example.test`. Risultati in `docs/lancio/collaudo-sito-risultati.json`.

**34 PASS · 0 FAIL · 0 BLOCKED · 2 NOT TESTED**

| ID | Flusso | Esito |
|---|---|---|
| F01 | Homepage D su `/`, due pulsanti grandi, nessun prezzo nell'HTML | PASS |
| F02 | Nessun link a `/varianti` nelle pagine pubbliche | PASS |
| F03 | Tutti i link di navbar e footer rispondono 200 (26) | PASS |
| F04 | Tutti i link interni raccolti rispondono senza errori (38) | PASS |
| F05 | Il logo da una pagina interna torna alla homepage D | PASS |
| F06 | Indietro del browser; voce attiva nella navbar | PASS |
| F07 | CTA finali dei 7 servizi con il servizio (promozione → richiesta dedicata) | PASS |
| F08 | CTA dei 5 percorsi con il percorso | PASS |
| F09 | FAQ: apri e chiudi | PASS |
| F10 | Comparatore della correzione: schede con le frecce, il fuoco segue | PASS |
| F11 | Cursore prima/dopo dell'editing da tastiera | PASS |
| F12 | Area autore dimostrativa: schede da tastiera, dati di prova dichiarati | PASS |
| F13 | Menu del telefono: apre, Esc chiude, il fuoco torna al pulsante, la barra fissa non lo copre | PASS |
| F14 | Barra fissa del telefono: nascosta sull'apertura, visibile più in basso, nessuno scorrimento orizzontale | PASS |
| F15 | Caso di riferimento 1.877 € / 2.289,94 € | PASS |
| F16 | Importi: imponibile, IVA, totale, acconto, saldo che tornano | PASS |
| F17 | Modifica di una risposta già data, il totale si aggiorna | PASS |
| F18 | Scarica la stima (testo, senza dati personali) | PASS |
| F19 | Preventivo da percorso: pacchetti con acconto e saldo | PASS |
| F20 | Preventivo personalizzato con più servizi | PASS |
| F21 | Salvataggio del preventivo; consenso promozionale non preselezionato; totale salvato = stima | PASS |
| F22 | Kalamos: soglia visibile prima del clic, avviso sotto soglia | PASS |
| F23 | Kalamos: testo incollato, calcolo nel browser senza invii, avvertenza prudente | PASS |
| F24 | Kalamos: file TXT | PASS |
| F25 | Kalamos: file DOCX | PASS |
| F26 | Modulo contatti: invio e conferma | PASS |
| F27 | Richiesta di promozione per un libro già pubblicato | PASS |
| F28 | Pagine riservate senza accesso: rinvio all'accesso, `/api/platform/me` 401 | PASS |
| F29 | Accesso team e partner separati, senza registrazione pubblica | PASS |
| F30 | Registrazione con verifica dell'email (posta di prova) | PASS |
| F31 | Accesso con password e uscita; la sessione non resta attiva | PASS |
| F32 | Recupero della password e nuovo accesso | PASS |
| F33 | La registrazione pubblica dà solo il ruolo autore; niente area team né CRM | PASS |
| F34 | Nessun errore JavaScript nelle pagine visitate | PASS |
| F35 | Pagamento di prova, ordine, progetto, notifica ad Alberto, fattura, niente doppioni | NOT TESTED nel browser: coperto da test di integrazione con Stripe e Fatture in Cloud **simulati** (§4) |
| F36 | Sincronizzazione HubSpot | NOT TESTED nel browser: coperta da `tests/hubspot-sync.test.ts` con HubSpot **simulato** |

Nota: una prima esecuzione ha incontrato il limite anti-spam dei moduli (429 dopo molti invii dallo stesso indirizzo). È il comportamento voluto e l'utente vede il messaggio. Il contatore è stato azzerato solo nel database locale di prova.

## 4. Test automatici e verifiche

- `npm run typecheck`, `npm run lint`: puliti. `npx vitest run`: **334/334**, compresi i test di integrazione su PGlite. `npm run build`: riuscita.
- Test di integrazione già presenti (servizi esterni simulati, quindi **non** verifiche dei servizi reali): firma del webhook Stripe e evento elaborato una volta; doppioni di pagamento elaborati una volta e un solo progetto; rimborsi; fattura in coda con il pagamento ed emessa dopo la chiamata esterna; registrazione senza ruoli dello staff; inviti; MFA dello staff; isolamento di progetti, messaggi, file e venditori; dati degli affiliati separati; consensi e revoche.
- axe (axe-core sulle pagine renderizzate): nessuna violazione su `/` (1440 e 390), `/servizi`, `/servizi/editing`, `/servizi/promozione`, `/percorsi/memoir`, `/come-funziona`, `/preventivo` (1440 e 390), `/analisi-manoscritto` (390), `/contatti?motivo=promozione`, `/accedi`, `/accesso-team`. Un controllo automatico non dimostra la conformità WCAG: restano da fare una prova con lettore di schermo e una revisione manuale.
- Lighthouse 13.9.1 (build locale, telefono simulato / desktop):

| Pagina | Prestazioni | Accessibilità | Buone pratiche | SEO |
|---|---|---|---|---|
| `/` | 94 / 100 | 100 / 100 | 100 / 100 | 69* |
| `/preventivo` | 99 / 100 | 100 / 100 | 100 / 100 | 66* |
| `/servizi/editing` | 98 / 100 | 100 / 100 | 100 / 100 | 66* |
| `/analisi-manoscritto` | 92–98 / 100 | 100 / 100 | 100 / 100 | 66* |

\* L'unico controllo SEO non superato è «pagina bloccata all'indicizzazione»: è voluto finché `PROEMIOS_PRODUCTION_READY` non è attivo. Finché l'indicizzazione è bloccata la sitemap è vuota (verificato in locale); quando è attiva include i 7 servizi e i percorsi (`app/sitemap.ts`, `tests/seo.test.ts`). Canonical e metadata vengono da `lib/seo.tsx`.

## 5. Integrazioni

| Servizio | Codice | Test | Anteprima | Stato |
|---|---|---|---|---|
| Neon (database) | scritto | verificato su Postgres locale e PGlite | il comportamento dell'anteprima («in attivazione») indica che `DATABASE_URL` e/o `BETTER_AUTH_SECRET` mancano per l'anteprima | BLOCKED |
| Better Auth (accessi) | scritto | verificato in locale (F28–F33) | come sopra | BLOCKED |
| Resend (email) | scritto | verificato solo sulla cartella di prova | `RESEND_API_KEY`, `EMAIL_FROM` da impostare; dominio `proemios.io` da verificare in Resend senza toccare i record MX di Google Workspace | BLOCKED |
| Stripe (acconto, webhook) | scritto | verificato con eventi firmati simulati | servono chiavi **test** e il segreto del webhook dell'anteprima | BLOCKED |
| PayPal | non c'è un'integrazione diretta | — | eventualmente come metodo dentro Stripe (`STRIPE_PAYMENT_METHODS`), non provato | NOT TESTED, da non pubblicizzare |
| HubSpot | scritto (`lib/platform/hubspot*.ts`) | verificato con HubSpot simulato | `HUBSPOT_ACCESS_TOKEN` assente su Vercel; da provare su un account o un portale di prova, non sul CRM di produzione | BLOCKED |
| Fatture in Cloud | scritto | verificato con chiamate simulate, senza documenti reali | `FIC_*` da impostare solo dopo l'approvazione dell'invio allo SDI | BLOCKED |
| Vercel Blob (file) | scritto | verificato su cartella locale | `BLOB_READ_WRITE_TOKEN` da collegare | BLOCKED |
| Anthropic (analisi AI e motore editoriale) | scritto, spento per default | verificato con trasporto simulato | resta spento: `ANALYSIS_ENABLED`, `EDITORIAL_AI_ENABLED` | NOT TESTED (voluto) |

Nessuna credenziale è stata letta, stampata o salvata nel repository. La presenza di una variabile non prova il funzionamento: per ciascun servizio serve la prova in sandbox qui sotto.

### Configurazione esterna da fare (in ordine)

1. **Ambiente di prova separato.** Su Neon, un branch `staging` (non la produzione) e la sua stringa in `DATABASE_URL` per l'ambiente *Preview* di Vercel. Poi `BETTER_AUTH_SECRET` (almeno 32 caratteri, diverso da quello di produzione), `APP_URL` e `BETTER_AUTH_URL` sull'indirizzo dell'anteprima. Le migrazioni in anteprima girano solo con `RUN_MIGRATIONS_ON_PREVIEW=1`.
2. **Resend.** Verifica del dominio con i soli record SPF/DKIM indicati da Resend (aggiungere, non sostituire; MX di Google Workspace invariati). Poi `RESEND_API_KEY` ed `EMAIL_FROM` per *Preview*. Prima prova: destinatari `@example.test` o caselle interne.
3. **Stripe in modalità test.** `STRIPE_SECRET_KEY` (sk_test), `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (pk_test), un endpoint webhook verso `/api/webhooks/stripe` dell'anteprima e il suo `STRIPE_WEBHOOK_SECRET`.
4. **HubSpot.** Una private app con gli scope di contatti e trattative, `HUBSPOT_ACCESS_TOKEN` solo per *Preview*, `HUBSPOT_SYNC_PREVIEW=1` per vedere prima cosa verrebbe inviato. Niente sincronizzazione dei dati vecchi o di prova nel CRM di produzione senza autorizzazione.
5. **Collaudo sull'anteprima.** `COLLAUDO_URL=<anteprima> node scripts/collaudo-sito.mjs` (F01–F29; per F30–F33 serve una casella di prova), poi `scripts/collaudo-crm.mjs` per proposta, acconto di prova, ordine, progetto e notifica (`docs/CRM_COLLAUDO.md`).

## 6. Checklist di rilascio

- [x] Homepage D su `/`, varianti solo in anteprima (`noindex`, 404 in produzione)
- [x] CTA e parametri provati (F07, F08, `tests/prefill-links.test.ts`)
- [x] Preventivatore: caso di riferimento e importi coerenti
- [x] Accessi, verifica dell'email, recupero e permessi provati in locale
- [ ] Variabili dell'anteprima collegate a un ambiente di prova (§5.1–5.4)
- [ ] Collaudo ripetuto sull'anteprima: F01–F34 PASS
- [ ] Pagamento di prova Stripe → webhook → ordine → progetto → notifica ad Alberto → area autore, senza doppioni
- [ ] HubSpot di prova: contatto, preventivo, consulenza, promozione, proposta accettata, pagamento; nessun doppione
- [ ] Fattura di prova (o invio allo SDI spento) approvata dal titolare
- [ ] Prova con lettore di schermo e su telefono reale
- [ ] Autorizzazione al rilascio, poi `PROEMIOS_PRODUCTION_READY=1` in produzione
- [ ] Merge della PR 35 (solo dopo un sì esplicito)

## 7. Piano di ripristino

Vedi anche `docs/ROLLBACK.md`. Il lavoro di questa fase non ha migrazioni nuove: tornare indietro è solo codice.

- Su Vercel: «Promote» del deployment di produzione precedente (immediato, nessun dato toccato).
- Nel codice: `git revert` dei commit della §1, dal più recente; `git revert a714ba8` riporta la homepage alla proposta D in anteprima e la vecchia homepage chiara su `/`.
- Dati: nessuna scrittura su dati reali in questa fase. Le richieste salvate dal collaudo stanno solo nel database locale di prova.

## 8. Ancora da fare (non bloccanti per l'anteprima)

Elemento distintivo per ciascuna delle 7 pagine servizio; struttura «a chi serve, cosa include, cosa ricevi, come lavoriamo, esclusioni, come chiedere il preventivo» su tutte; menu Servizi per tipo di attività; homepage da telefono ancora lunga (circa 15.000 px a 390); anteprima del report Kalamos come esempio del software; area autore e area team nei toni della D; distinzione commerciale A/B/C di Kalamos (statistiche gratuite, valutazione professionale, analisi assistita).
