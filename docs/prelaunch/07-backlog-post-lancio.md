# 07 · Qualità del codice e backlog dopo il lancio

Revisione in sola lettura: a ridosso del lancio non si rifattorizza. Applicato solo ciò che è un difetto reale (vedi i commit del ramo). Nessun `console.log` nel codice dell'app; i controlli sui confini (zod `strict`, origine, permessi lato server, firme) sono presenti e coerenti.

In ordine di valore su rischio:

| # | Cosa | Perché | Rischio |
|---|---|---|---|
| 1 | **Una sola fonte per i termini.** `app/termini/page.tsx` riscrive a mano il testo di `config/contract-terms.ts` | Le due copie si erano già divise («foro di Foro di Grosseto» solo nella pagina). La pagina dovrebbe rendere le condizioni versionate | basso |
| 2 | **Ritirare il vecchio catalogo** (6 schede in `config/services.ts`, 3 pagine) con i 301 di `05-seo.md` | Due offerte pubbliche, prezzi incoerenti, un difetto visivo | basso, dopo il sì |
| 3 | zod 4 e `@vercel/blob` 3 | Chiude 5 dei 6 avvisi di `npm audit` | medio: cambio maggiore su tutti gli schemi |
| 4 | Next 15.5.31 (patch) | Correzioni della linea 15.5 | basso |
| 5 | CSS: 12 fogli globali, 328 KB; 5 bloccano il primo disegno della homepage (circa 560 ms) | Strati di redesign successivi (`editorial`, `experience`, `refinements`, `modern`, `identita`, `arte`) che si sovrascrivono: è così che `--color-ottone` è diventato chiaro anche sulle pagine chiare | medio: ogni pulizia va verificata a schermo |
| 6 | Componenti da più di 1.000 righe su una sola riga logica (`components/platform/workspace.tsx` 134 KB, `crm-settings.tsx`, `crm-views.tsx`) | Difficili da revisionare e da diffare | medio |
| 7 | Immagini della homepage: circa 167 KB risparmiabili | LCP 2,5 s da telefono | basso |
| 8 | CLS 0,159 su `/analisi-manoscritto` | Font che arriva tardi | basso |
| 9 | Apostrofi tipografici uniformi (`config/legal.ts`, `lib/consultations.ts`) | Finitura editoriale | nullo |
| 10 | Area autore nei toni della proposta D | Coerenza visiva tra sito e area riservata | basso |
