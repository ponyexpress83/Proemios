# Sicurezza e riservatezza

Data: 12/12/2026. La riservatezza dei manoscritti è un requisito del prodotto. Qui c'è cosa protegge il codice, cosa è verificato nei test e cosa resta da decidere o da far validare.

## Protezioni nel codice

| Rischio | Protezione | Verificato nei test |
|---|---|---|
| Accesso a risorse di altri | permessi controllati sul server per ogni progetto, file, preventivo, fattura; chi non ha diritto riceve 404 | sì |
| Furto di sessione | sessioni su database, revoca immediata, codice a due passaggi obbligatorio per il team | sì |
| Richieste da altri siti (CSRF) | controllo dell'origine sulle modifiche | sì |
| Modifica dei prezzi dal browser | prezzo ricalcolato sul server prima del checkout | sì |
| Pagamenti falsi | conferma solo da webhook Stripe con firma valida; eventi ripetuti ignorati | sì |
| File pericolosi | controllo del tipo reale, limiti sugli archivi DOCX, rifiuto dei contenuti attivi (macro, script, oggetti incorporati, collegamenti esterni), antivirus esterno, quarantena finché non è pulito | sì |
| Abuso delle API | limiti di frequenza su moduli pubblici, analisi, inviti, MCP | sì per moduli, analisi e inviti; il limite di MCP non ha un test dedicato |
| Istruzioni nascoste nel manoscritto | il testo è passato al modello solo come dato; il modello non ha strumenti e non decide prezzi | sì |
| SQL injection | query parametrizzate (Drizzle), mai composte con testo dell'utente; input validati con schemi rigidi | per costruzione; nessun test dedicato |
| XSS | contenuti dei moduli sempre trattati come testo; Content-Security-Policy restrittiva | sì |
| Segreti esposti | chiavi solo nelle variabili d'ambiente; diagnostica e log senza valori | sì |
| Doppia fatturazione | una fattura per incasso, con chiave di idempotenza | sì |
| Rimborsi non autorizzati | preparazione e autorizzazione da due persone diverse | sì |

Intestazioni di sicurezza: Content-Security-Policy, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`. Le aree private aggiungono `no-store` e `noindex`.

## Manoscritti

- Archivio privato: nessun file ha un indirizzo pubblico. Il download passa dal server, che controlla i permessi a ogni richiesta.
- Un editor vede i file solo dopo l'assegnazione al progetto. Finance, marketing e venditori non vedono i manoscritti.
- L'estratto usato dall'analisi e il report vengono cancellati dopo `MANUSCRIPT_RETENTION_DAYS` (verificato nei test).
- Nei log non entrano testi dei manoscritti né contenuti dei report.
- In HubSpot e negli strumenti pubblicitari non vanno testi, note interne o dati di pagamento.
- I manoscritti non sono usati per pubblicità né per addestrare modelli da parte di Proemios.

**Cosa non si può promettere da qui.** Cifratura a riposo, conservazione e uso dei dati dipendono dai fornitori (Neon, Vercel Blob, Anthropic, lo scanner). Vanno letti i loro termini e le impostazioni dell'account prima di scriverlo nell'informativa. Il sito non dichiara «nessuna conservazione» da parte dei fornitori.

## File caricati dai clienti

Ogni DOCX e PDF passa da tre controlli, nell'ordine.

1. **Tipo e struttura.** Il contenuto deve corrispondere all'estensione; gli archivi DOCX hanno limiti di dimensione e di numero di voci.
2. **Contenuti attivi** (`lib/platform/file-safety.ts`). Un manoscritto non ne ha bisogno, quindi il file viene rifiutato sempre, anche se l'antivirus lo considera pulito, quando contiene:
   - DOCX: macro, controlli ActiveX, oggetti incorporati, file eseguibili, modelli o immagini caricati da un indirizzo esterno. I link nel testo sono ammessi.
   - PDF: script, azioni che avviano programmi o inviano dati, file allegati, moduli attivi, protezione con password. Il controllo legge anche gli oggetti dentro i flussi compressi.
3. **Antivirus esterno**, se configurato (`FILE_SCANNER_URL`).

**Senza antivirus** ci sono due comportamenti:

| `UPLOAD_ALLOW_INSPECTED` | Cosa succede |
|---|---|
| 0 (predefinito) | si accettano solo file TXT |
| 1 | si accettano DOCX e PDF che superano il controllo dei contenuti attivi. Un PDF oltre 30 MB o che non si riesce a leggere per intero viene rifiutato |

**Limite da conoscere.** Il controllo dei contenuti attivi non è un antivirus: toglie i veicoli più comuni, ma non riconosce malware noto né file costruiti per sfruttare un difetto del programma che li apre. Accettare file senza antivirus è una scelta tua. Riduce ulteriormente il rischio il fatto che gli editor lavorano nello Studio sul testo importato e scaricano file rigenerati dalla piattaforma, non l'originale.

Nel registro ogni file porta come è stato accettato: `scanner` o `inspection`.

## Dipendenze

Controllo del 12/12 con `npm audit`.

- **Corretto:** Next.js aggiornato da 15.5.22 a 15.5.29. La versione precedente aveva avvisi critici: esecuzione di codice remoto senza autenticazione nell'ottimizzazione delle immagini, avvelenamento della cache, esposizione di cookie sulle route Edge. Aggiornati anche undici, sharp, @xmldom/xmldom e cross-spawn.
- **Restano aperti**, perché la correzione richiede un salto di versione maggiore:
  - zod 3: esaurimento di memoria validando raccolte molto grandi. Mitigato dai limiti di dimensione delle richieste e delle liste negli schemi. Passare a zod 4 tocca tutte le validazioni: pianificato dopo il lancio.
  - postcss incluso in Next.js: riguarda la lavorazione di CSS non fidati, che il sito non fa.
  - @vercel/blob: dipende dallo stesso avviso di zod.
- **Da fare a ogni rilascio:** `npm audit --omit=dev` e aggiornamento di Next.js all'ultima versione della serie.

## Da validare con un legale

Sono bozze o testi esistenti da rivedere: non ho pubblicato né modificato testi legali.

| Testo | Cosa controllare |
|---|---|
| Informativa privacy | fornitori che trattano i testi (Anthropic, scanner, eventuale Google), HubSpot come CRM, tempi di conservazione, estratto di 8.000 parole |
| Cookie | GA4, pixel e tracciamento HubSpot solo dopo il consenso; pagina da aggiornare prima di attivarli |
| Condizioni | cicli di revisione, extra, consegna definitiva dopo il saldo |
| Approvazione tacita dopo 15 giorni | clausola presente nelle condizioni, non applicata dal sistema; segnalata come contestabile verso i consumatori |
| Recesso | 14 giorni per i consumatori, gestito online; avvio anticipato della prestazione e servizi personalizzati vanno formulati senza rinunce generiche |
| Diritti d'autore | l'autore mantiene i diritti sulle opere caricate: da scrivere in modo esplicito |

## Decisioni aperte

| Decisione | Stato |
|---|---|
| Crawler di addestramento AI | ammessi; `ROBOTS_BLOCK_AI_TRAINING=1` li esclude |
| Repository `Kalamos-AI` | è pubblico e contiene documenti riservati: valutare se renderlo privato |
| Antivirus dei file | servizio da scegliere, con dati in UE. Nel frattempo: solo TXT, oppure `UPLOAD_ALLOW_INSPECTED=1` |
| Conservazione dei manoscritti dei progetti conclusi | oggi restano nell'area del cliente; tempi da decidere |
