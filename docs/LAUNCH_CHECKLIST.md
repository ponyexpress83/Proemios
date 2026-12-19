# Checklist di lancio

## Stato al 16/12/2026 (rilascio finale)

Esiti dettagliati e prove in `LAUNCH_REPORT.md`. Regola: una voce si spunta solo con una prova reale, mai con un simulatore o una build READY.

**Cancello A · sito commerciale (serve per aprire)**

- [x] Sito pubblico rifatto, senza listino nell'HTML, controllato da 360 a 1920 px (S)
- [x] Preventivatore collaudato su 10 scenari; riepilogo, ricarica e Indietro corretti (S)
- [x] Kalamos locale collaudato; il testo non lascia il browser (S)
- [x] Consulenze e WhatsApp senza importi né falsi «inviato» (S)
- [x] SEO tecnico e dati strutturati; indicizzazione ancora bloccata (S)
- [ ] Token Vercel con accesso al team (T)
- [ ] Record DNS di Resend e Vercel inseriti, MX di Google invariati (T)
- [ ] `RESEND_API_KEY` ed `EMAIL_FROM` su Vercel; email di prova ricevuta da Edgar (T, S)
- [ ] HubSpot di Proemios: prova reale con un contatto fittizio, trattativa assegnata a Edgar (T, S)
- [ ] Database di produzione con backup e migrazioni nella finestra autorizzata (T, S)
- [ ] Unione PR #35 → rilascio → PR #28 con il sì del titolare (T)
- [ ] `proemios.io` in HTTPS, `www` → apex, prova da finestra anonima (S)
- [ ] `PROEMIOS_PRODUCTION_READY=1` dopo il sì del titolare (T)

**Cancello B · piattaforma completa (dopo il cancello A)**

- [ ] Registrazione, verifica email, recupero password, 2FA del team (C)
- [ ] Stripe in modalità test: acconto, webhook, progetto unico (C)
- [ ] Contratto, ordine, commessa, consegna su anteprima con database di prova (C)
- [ ] Permessi provati con tre identità: cliente, Edgar, Alberto (C)

Decisioni commerciali da confermare per iscritto: sconto 10% per bonifico anticipato (non presente nel codice), maggiorazione urgenza 30% (presente), rate PayPal fino a 24 «se disponibili per il cliente» (nessuna integrazione PayPal attiva).

## Piano del 12/12/2026

Data: 12/12/2026. Obiettivo: clienti reali da lunedì 14/12, campagne da mercoledì 16/12.

Una voce si spunta solo con una prova: una voce «Verificato» nella Diagnostica dell'app, un evento ricevuto, un'email arrivata, uno screenshot. Una variabile impostata o una build riuscita non bastano.

Chi: **T** = titolare; **C** = Cowork guidato dal titolare (`PROMPT_COWORK_LANCIO_OGGI.md`); **S** = sviluppo; **L** = legale; **F** = commercialista.

## 1. Codice

- [x] Funzioni P0 nel ramo di sviluppo, 270 test su 270, typecheck, lint e build puliti (S)
- [x] Aggiornamento di sicurezza di Next.js (S)
- [ ] PR di questo ciclo unita nel ramo del rilascio (T dà il sì, S unisce)
- [ ] CI verde sulla PR #28 dopo l'unione (S)

## 2. Accessi e decisioni (bloccano tutto il resto)

- [ ] Nuovo token Vercel: quello del 12/11 è scaduto (T)
- [ ] Chiave API di Neon (T)
- [ ] Account Stripe con dati aziendali; chiavi di test (T)
- [ ] Portale HubSpot di Proemios, o pipeline dedicata in quello di ProntoSito; email HubSpot di Edgar e di Alberto (T)
- [ ] File dei clienti: antivirus scelto, oppure `UPLOAD_ALLOW_INSPECTED=1` per accettare DOCX e PDF dopo il controllo dei contenuti attivi (T) — `SECURITY_PRIVACY.md`
- [ ] Listino confermato; eventuali tariffe nuove approvate per iscritto (T) — `PRICING_RULES.md`
- [ ] Regime IVA e regole di fatturazione validati (F)
- [ ] Privacy, condizioni, cookie e clausola di approvazione tacita rivisti (L)

## 3. Beta

- [ ] Ramo Neon di backup e lettura di prova (C)
- [ ] Variabili obbligatorie sul ramo del rilascio (C) — `ENVIRONMENT_VARIABLES.md`
- [ ] Migrazioni applicate fino alla `0016`; Diagnostica: database e migrazioni «Verificato» (C)
- [ ] Dominio di invio verificato su Resend; email di registrazione ricevuta (C)
- [ ] Webhook Stripe di test consegnato con risposta 200 (C)
- [ ] Archivio privato collegato; file caricato e scaricato solo dal suo proprietario (C)
- [ ] Pianificatore attivo: «Manutenzione frequente: in regola» (C)

## 4. Prova generale in beta

- [ ] Richiesta dal preventivatore, con parole e cartelle mostrate (C)
- [ ] Registrazione e verifica dell'email (C)
- [ ] Proposta, contratto, quattro accettazioni, PDF via email (C)
- [ ] Acconto con carta di test: un solo progetto, anche con il webhook ripetuto (C)
- [ ] Pagamento fallito e pagamento abbandonato visibili al commerciale (C)
- [ ] Caricamento del file; passaggio alla produzione accettato da Alberto (C)
- [ ] Consegna V1, richiesta di revisione, V2 (C)
- [ ] Definitiva rifiutata prima del saldo, consegnata dopo (C)
- [ ] Un cliente non vede i dati di un altro; un venditore non vede i manoscritti (C)
- [ ] Sito controllato su telefono e da tastiera (C)

## 5. Produzione (ogni voce con il sì del titolare)

- [ ] Database di produzione separato, con backup (T, C)
- [ ] Migrazioni applicate a mano (T)
- [ ] Variabili *Production* con chiavi live e segreti nuovi (T, C)
- [ ] `proemios.io` collegato, HTTPS, sito raggiungibile da una finestra anonima (T, C)
- [ ] PR #28 unita (T dà il sì)
- [ ] Diagnostica di produzione senza errori (C)
- [ ] Regole approvate in produzione: acquisto, IVA, provvigioni, assegnazione, punteggio (T)
- [ ] Account reali del team con il ruolo giusto e codice a due passaggi attivo (T)
- [ ] Primo acquisto reale di importo minimo, con rimborso (T)
- [ ] HubSpot: contatto, trattativa assegnata a Edgar e attività dopo la prima richiesta reale (T)
- [ ] Prima fattura controllata dal commercialista (F)
- [ ] Pianificatore puntato alla produzione (C)

## 6. Apertura

- [ ] `PROEMIOS_PRODUCTION_READY=1`; `robots.txt`, sitemap e canonical corretti; banner DEMO assente (T, C)
- [ ] Search Console collegata e sitemap inviata (T)
- [ ] Guide in redazione rilette e pubblicate, almeno le prime (T) — `SEO_GEO_AEO.md`
- [ ] Campagne: link con UTM, pagina di arrivo controllata, consenso ai cookie prima dei pixel (T)

## 7. Facoltativi, non bloccano

- [ ] Analisi del manoscritto attiva, dopo termini Anthropic e limiti di spesa (T)
- [ ] AI editoriale attiva, dopo l'approvazione delle regole (T)
- [ ] Invio automatico delle fatture allo SdI (F, T)
- [ ] Strumenti per assistenti (`MCP_ENABLED=1`) (T)
- [ ] Google Docs, Brevo, GA4 (T)

## Ritorno indietro pronto

- [ ] Deployment di produzione precedente annotato
- [ ] Ramo Neon di backup annotato con l'ora
- [ ] Record DNS precedenti annotati

Procedura: `ROLLBACK.md`.
