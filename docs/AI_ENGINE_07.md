# Motore editoriale AI — stato al Prompt 07 (21 dicembre 2026)

Distinzione: **scritto** nel codice · **verificato** in test con trasporto simulato · **attivo** in produzione (no: `EDITORIAL_AI_ENABLED` spento, regole `ai-rules` non approvate).

## Cosa esiste già (riusato, non riscritto)

| Requisito del Prompt 07 | Dove | Stato |
|---|---|---|
| Profili per servizio con limiti di intervento | `SERVICES` in `lib/platform/documents/ai-engine.ts`: bozze, editing leggero/approfondito/stilistico, revisione strutturale, analisi, riscrittura, scrittura su brief, revisione del cliente | verificato |
| Output strutturato e validato | schema `chunkOutput`, `validateOutput`: proposte solo su paragrafi della porzione, tratto originale esatto e univoco, niente sovrapposizioni, inserimenti solo per i servizi che li ammettono | verificato |
| Originale immutato, proposte come revisioni | Document Studio: nuova revisione solo per decisione di una persona, blocco ottimistico | verificato |
| Un solo gateway lato server | `lib/platform/ai-client.ts` (`callModel`): chiave solo sul server, modello con prezzo di listino, registro dei costi `ai_usage` | verificato (trasporto simulato) |
| Coda durevole, porzioni, checkpoint, ripresa | `ai_jobs`, `ai_job_chunks`, lease di 120 s, al massimo 3 tentativi, ripresa dalla porzione fallita, cancellazione | verificato |
| Budget e tetti | per lavorazione e mensile da `ai-rules`; pre-stima `estimateMicros`; blocco oltre il budget, ripresa solo con motivazione | verificato |
| Listino versionato | `PRICE_VERSION` e `MODEL_PRICES` | scritto; prezzi da riverificare sul listino ufficiale prima dell'attivazione |

## Aggiunto nel Prompt 07

- `PROMPT_VERSION` ed esportazione dei prompt. Un test blocca l'impronta di tutti i prompt di sistema: un cambio di regole richiede una versione nuova (`tests/ai-engine-prompts.test.ts`, snapshot).
- Prova di prompt injection sul motore editoriale, non solo sull'analisi. Il testo entra solo come dato JSON. Il validatore scarta proposte fuori porzione, inventate, inserimenti non ammessi.
- Benchmark sintetico: `tests/fixtures/benchmark-editoriale.json` con 5 casi (accenti, apostrofi, dialogo, coerenza dei nomi, injection) e punteggio puro `lib/platform/documents/benchmark.ts` (copertura, precisione, interventi su tratti intoccabili, note).

## Gate prima di ogni lavorazione (in ordine, in `startJob`)

| Condizione | Codice di rifiuto |
|---|---|
| `EDITORIAL_AI_ENABLED=1` e chiave presente | `AI_UNAVAILABLE` |
| incasso verificato | `NOT_STARTED` |
| contratto accettato | `NO_CONTRACT` |
| modalità del contratto o del preventivo diversa da «senza AI generativa» | `HUMAN_ONLY` |
| fascicolo del progetto approvato (06B) | `BRIEF_NOT_APPROVED` |
| nessuna altra lavorazione aperta sul documento | `AI_BUSY` |
| regole `ai-rules` approvate, servizio ammesso, budget | messaggi dedicati |

## BLOCKED (servono decisioni o credenziali)

- **Benchmark sul servizio reale.** Servono chiave, regole approvate e un budget di prova autorizzato. Costo stimato per i 5 casi: pochi centesimi di dollaro. Non eseguito.
- **Condizioni del fornitore, da verificare sui documenti ufficiali e sul contratto effettivo.** Uso dei dati per l'addestramento, conservazione, zero data retention (non equivale a «niente addestramento»), regioni, DPA, sub-fornitori, trasferimenti. **Non verificato in questo passo**: nessuna affermazione pubblica finché non lo è.
- **Tenant A/B:** non applicabile (ADR 003).
- **Misura del tempo umano e capacità di 50 lavori al mese:** si misura con lavori reali, non si presume.
