# Proemios — audit della fase 2 (27 dicembre 2026)

## Perimetro e risultato
Controllo HTTP di 15 URL della precedente anteprima: 11 pagine pubbliche (home, preventivo, analisi, servizi, come funziona, contatti, privacy, cookie, termini, registrazione, accesso), due aree riservate rimandano all'accesso, robots e sitemap escludono l'anteprima dall'indicizzazione. Non è un test visuale/interattivo completo. Nessun accesso o invio di dati reali.
Il render dichiara leadCaptureReady/accountsReady/purchaseReady/analysisReady false e conversioni disabilitate. Il controllo completo di persistenza, autenticazione, outbox mail, HubSpot, pagamento e progetto richiede ambiente di collaudo isolato funzionante.

## Listino
Risolti i salti di fascia e di sconto: il totale non diminuisce al crescere delle parole. Le tariffe nominali non sono state modificate; nei dintorni delle soglie di tariffa alcuni preventivi futuri aumentano; prima delle soglie di sconto si anticipa il beneficio per conservare i valori commerciali approvati alla soglia (80.000 parole, editing prioritario = 1.877 EUR imponibili). I preventivi storici non sono migrati. Test locale indipendente Node: 4.776.024 confronti monotoni su 1.000–200.000 parole, tre pacchetti, standard/urgente, revisione singola e doppia. Test di regressione Vitest aggiunti per CI.
Esempi su 60.000 parole: bozze 540, editing 1.140, solo scrittura 8.160–11.520 EUR imponibili. Il ghostwriting risulta elevato rispetto alla fascia commerciale ipotizzata 4.500–5.000 EUR; mantenere il listino, distinguere stesura assistita e ghostwriting e concordare prezzi in base ai costi operativi prima del cambio. IVA predefinita 22%, effettiva da policy server.
Gli extra a forfait entrano nel totale, quelli senza prezzo restano esclusi e su preventivo; nessun addebito e nessuna nuova tariffa inventata.

## Buyer journey
- Scelta esplicita di percorso prima del contatto; solo stesura disponibile senza pacchetto pubblicazione.
- Standard fino a 1.000 EUR lordi: proposta scritta e breve colloquio facoltativo su richiesta, senza bloccare la vendita. Nessun contatto telefonico non autorizzato.
- Sopra 1.000 EUR: qualificazione scritta del budget/tempi/servizio; call commerciale mirata quando utile. Oltre 2.000 EUR seconda call solo per chiusura. Progetti complessi / oltre 3.000 EUR: coinvolgere responsabile. L'assegnazione effettiva resta nelle regole CRM esistenti, con next action e priorità.
- Dopo conferma del pagamento concordato: kickoff operativo con editor. Non è una promessa di automatismo di assegnazione verificato.
- Extra suggeriti secondo servizio (scheda editoriale, seconda correzione, sinossi, copertina, lancio Amazon Ads, kit social, sito autore). Solo catalogo attivo, nessuna preselezione, prezzi da approvazione. Evitare duplicazione di servizi già inclusi.
- Se budget dichiarato inferiore all'importo, prima chiarire per iscritto e proporre perimetro sostenibile.

## Gate lancio
1. Ambiente preview isolato con DB/schema, chiavi auth, email di prova e portale HubSpot Proemios (non Acathesis); routing Edgar e responsabili.
2. Test completa richiesta → DB → outbox → CRM, inclusi duplicati/consenso, IVA e servizi aggiuntivi.
3. PayPal Sandbox: endpoint QA già preparato; completare token QA e test ordine/approvazione/capture, errori, webhook e idempotenza. Checkout pubblico PayPal non certificato; nessun pagamento reale.
4. Sorgente Ads Proemios – Web con lead_created e order_created configurati; convalida evento di prova consentito solo dopo persistenza, evento ordine solo dopo incasso verificato. Non inviare dati reali o attivare Ads prima dei gate.
5. Validità/scadenza promo Ads da confermare nell'account; non presumere credito promozionale automatico.
6. Verifica visiva mobile+desktop e test regressione completo su build prima del GO. Nessun deploy di produzione, nessun invio o spesa pubblicitaria autorizzato da questo audit.
