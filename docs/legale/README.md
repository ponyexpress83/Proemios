# Bozze dei documenti legali (Prompt 06B)

**Stato: BOZZA. Nessuno di questi testi è pubblicato né vincolante.** Sono base di lavoro per il consulente legale, scritte il 21 dicembre 2026. Non sono un parere legale e non attestano conformità.

Il registro che dice cosa è in vigore è `lib/legal/registry.ts`. Oggi sono pubblicati solo `/termini` (versione `2026-10-v1`), `/privacy` e `/cookie`. Una bozza diventa vincolante solo con tre passaggi:
1. revisione legale;
2. approvazione scritta del titolare;
3. una revisione del codice che la porta in `published` con versione nuova (e impronta in `tests/legal-registry.test.ts`).

Dati del venditore: da `config/legal.ts`, ricavati dalla visura del Registro Imprese. Vanno riverificati su visura aggiornata prima della pubblicazione. Dove manca un dato c'è **[DA COMPLETARE]**: non va inventato.

| File | Documento | Route proposta |
|---|---|---|
| `informativa-privacy-bozza.md` | Parti dell'informativa da aggiornare per il lancio con HubSpot | sostituisce le sezioni di `/privacy` |
| `condizioni-generali-vendita.md` | Condizioni generali di vendita B2C e B2B | `/condizioni-generali-di-vendita` |
| `condizioni-servizio.md` | Condizioni specifiche per categoria di servizio | allegato alle condizioni |
| `incarico-individuale.md` | Modello di incarico, allegato specifiche, ordine di modifica | generato dalla scheda d'ordine |
| `termini-utilizzo.md` | Termini di utilizzo del sito, dell'area autore e di Kalamos | `/termini-di-utilizzo` |
| `riservatezza-manoscritti.md` | Riservatezza e condizioni di caricamento | `/riservatezza-manoscritti` |
| `metodologia-editoriale.md` | Metodologia editoriale e uso dell'AI | `/metodologia-editoriale` |
| `diritto-di-recesso.md` | Istruzioni e modulo tipo di recesso | `/diritto-di-recesso` |
| `reclami-e-assistenza.md` | Reclami e assistenza | `/reclami-e-assistenza` |
| `decisioni-legali.md` | Tabella delle decisioni e dei testi da validare | interno |

Privacy e cookie hanno già una pagina pubblica: la revisione legale deve confrontarle con i trattamenti e i tracker effettivi (`docs/PRIVACY_DATA_MAP.md`).
