# Prompt 06B nella roadmap: contratti automatici, briefing, comunicazioni

Inserito il 21 dicembre 2026 su richiesta del titolare. **Aggiornamento del 21 dicembre 2026, notte: il nucleo del 06B è implementato (vedi «Stato» in fondo e `docs/AUDIT_MASTER_2026-12.md` §12).** In origine questo documento era solo un piano. La PR 35 resta in bozza. Il testo completo dell'incarico è il Prompt 06B (versione 1, 20 dicembre 2026). Qui si fissa dove ogni parte entra nella catena dei 12 prompt e cosa si riusa del codice attuale.

## Principio

Nessun contratto va scritto a mano per il singolo cliente. L'incarico ordinario si compone di quattro elementi:

1. condizioni generali di vendita standard;
2. condizioni specifiche per la categoria di servizio;
3. scheda individuale generata dal preventivo;
4. accettazione elettronica prima della conclusione dell'acquisto.

Dopo l'accettazione il PDF si genera e si archivia da solo. Il contratto personalizzato dell'amministratore è un'eccezione tracciata: va motivato, approvato e versionato. Poi vengono il briefing collaborativo e le comunicazioni del progetto.

Due accettazioni restano distinte:
- **alla registrazione**: termini di utilizzo del sito e dell'area autore, con la presa visione dell'informativa privacy (che non è un consenso);
- **all'acquisto**: condizioni di vendita, scheda d'incarico, eventuale approvazione specifica delle clausole, eventuale richiesta di avvio anticipato e consensi facoltativi separati.

## Cosa esiste già e cosa manca

Fonte: analisi in sola lettura del 21 dicembre 2026.

| Componente richiesto | Già nel codice (da riusare) | Manca |
|---|---|---|
| Condizioni generali versionate | `config/contract-terms.ts` (testo, `CONTRACT_TERMS_STATUS`), hash in `termsSnapshot()` di `lib/platform/contracts.ts`; pagine `/termini`, `/privacy`, `/cookie` | Registro dei documenti legali con stati (bozza, in revisione, approvato, pubblicato, ritirato), lingua, B2C/B2B, data di efficacia, approvatore, cronologia. Base naturale: `setting_versions` con anteprima e approvazione, come in `crm-config` |
| Condizioni per categoria di servizio | — (il codice dichiara che le clausole per cliente non esistono «per scelta») | Allegati per categoria (bozze, editing, ghostwriting, grafica, pubblicazione, promozione) versionati nello stesso registro |
| Scheda d'incarico dal preventivo | `buildOrderSheet()`, `ORDER_SHEET_TEXTS`, `workTerms`, piano di pagamento | Modalità AI contrattuale, revisioni incluse e materiali nella scheda |
| Proposta e link protetto | `quoteVersions`, `quoteAmend()`, `crm_share_links` (token cifrato, scadenza, revoca), `app/proposta/[token]` | Stati espliciti «inviata», «sostituita», «annullata»; «scaduta» oggi è solo calcolata |
| Accettazione prima del pagamento | `acceptQuote()` (versione, scadenza), `createContract()` (snapshot, hash di scheda, condizioni e PDF, utente, ora del server); il checkout rifiuta senza accettazione (`ACCEPT_FIRST`) | Lingua e modalità di accettazione nel registro; elenco dei documenti effettivamente mostrati |
| PDF del contratto archiviato | `renderContractPdf` (pdf-lib), archivio privato, `contractPdf()` con verifica dell'hash, copia via email dall'outbox | Archivio documenti nell'area autore (oggi solo nella conferma); copia stabile anche senza storage configurato |
| Clausole particolari e firme specifiche | `quoteAttachment()` (PDF congelato con hash), `customLines`, `crm_approvals` | Contratto personalizzato creato dall'amministratore da modello approvato; approvazione specifica ex artt. 1341-1342 c.c. con procedura da validare; firma esterna per i casi eccezionali |
| Registrazione e acquisto distinti | All'acquisto: quattro scelte separate e non preselezionate (condizioni, scheda, avvio anticipato, marketing); registro consensi `consent_records` | Alla registrazione oggi c'è una sola casella per privacy e termini, salvata come booleano senza versione né data: va separata e versionata |
| Recesso e rimborsi | `contractWithdraw()` online entro 14 giorni con ricevuta, blocco dei pagamenti, pausa del progetto; rimborsi a quattro occhi (`refundPrepare`/`refundAuthorize`) | Calcolo proposto dell'importo proporzionale (decide una persona); modulo reclami distinto dal recesso |
| Gate prima delle lavorazioni AI | `startJob()` blocca senza incasso, contratto, regole `ai-rules`; `humanOnlyProject()` | Modalità AI come campo del contratto (consentita con revisione / senza AI generativa / personalizzata) e controllo contro il contratto, non solo contro il preventivo |
| Briefing collaborativo | `crm_handoffs` e `crm_handoff_items` (passaggio interno), blocco ottimistico e commenti in Document Studio, `revision_cycles` | Fascicolo del progetto modificabile da autore e Alberto, versioni, stati, commenti per sezione, richieste di modifica con addendum |
| Comunicazioni e notifiche | `platform_messages` (con note interne), letture e badge, `notify()` con preferenze, outbox email con chiave di idempotenza e tentativi | Thread separati, allegati via Vault, eventi di bounce di Resend, chiave idempotente in `notifyProject`, testo email neutro uniforme |
| Vista di Alberto | sezioni di `documents/production.ts`, `OPS_STATUSES` | Stati «briefing incompleto», «in attesa del termine di recesso», «contratto personalizzato da approvare» |

## Dove entra ogni parte

| Prompt | Cosa si fa del 06B |
|---|---|
| **03** Architettura | Modello dati: registro dei documenti legali, accettazioni dei termini di utilizzo, approvazioni specifiche, fascicolo del progetto e versioni, thread e allegati, eventi email. Migrazioni additive che riusano le tabelle sopra; `tenant_id` solo dentro la scelta multi-tenant dell'ADR. Matrice dei permessi: autore, Alberto, editor assegnato, commerciale, amministratore, ruolo legale |
| **04** Vault e privacy | Allegati di briefing e messaggi solo tramite Vault; PDF dei contratti privati con accesso controllato; conservazione distinta per manoscritti, contratti e documenti contabili; nessun testo riservato in CRM, email, log o analytics |
| **05** Preventivatore e lead | La scheda d'incarico si genera dai dati del preventivo; stati della proposta; modalità AI e revisioni nel riepilogo; HubSpot riceve solo stato e ID |
| **06** Area autore e pagamento | Separazione delle due accettazioni; checkout bloccato su proposta scaduta, non accettata o con versione non pubblicabile; PDF, ricevuta e archivio nell'area autore; recesso online e reclami |
| **06B** Completamento | Registro e pagine legali, condizioni per categoria, contratti personalizzati da modello, briefing collaborativo, thread e notifiche, vista di Alberto, test di accettazione del §11. **Va chiuso prima di attivare il motore editoriale (Prompt 07).** |
| **08–09** | Esperienza completa di Alberto e porte di lancio con il gate legale P0 |

## Gate legale P0 (dal §11 del 06B)

Senza questi punti non partono il checkout reale né l'accettazione di manoscritti reali:
- documenti completi, approvati dal titolare e rivisti da un legale;
- informativa effettiva;
- accettazione, recesso e pagamento provati in sandbox;
- fornitori e ruoli privacy validati;
- Vault e revisione umana effettivamente sicuri.

Le bozze dei testi legali restano in `docs/` e non si pubblicano. I dati dell'entità venditrice mancanti sono marcati `[DA COMPLETARE]` e non vanno inventati (partita IVA, sede, REA, PEC, contatti privacy). Hash, OTP o una spunta non si presentano come firma digitale.

## Decisioni che servono al titolare (aggiunte alla checklist)

- Dati legali dell'entità che vende (oggi il piè di pagina dice «Un servizio di Smart Content S.r.l.»: da confermare con i dati completi).
- Consulente legale per le bozze e per la procedura di approvazione specifica delle clausole e di firma.
- Se e quando serve una firma elettronica avanzata o qualificata per i contratti personalizzati: costo del fornitore da decidere.

## Stato (21 dicembre 2026)

| Parte | Stato |
|---|---|
| Registro dei documenti legali con stati e versioni | **scritto e verificato in test**: `lib/legal/registry.ts`, registro in codice (si cambia con revisione approvata). Area di amministrazione con editor: NON IMPLEMENTATA |
| Immutabilità delle versioni accettate | **verificato in test**: `tests/legal-registry.test.ts` (impronta per versione) |
| Accettazioni distinte con versione e impronta | **verificato in test**: tabella `platform_legal_acceptances` (migrazione `0018`), registrazione da `lib/auth.ts`, acquisto da `createContract` |
| Modalità AI nel contratto e blocco del motore | **verificato in test**: `aiMode` nella scheda e nel PDF; `startJob` rifiuta `human_only` letto dal contratto |
| Fascicolo del progetto (versioni, blocco ottimistico, stati, chiarimenti, approvazione) | **verificato in test**: `lib/platform/briefs.ts`, `components/platform/project-brief.tsx`, route `projects/:id/brief` |
| Gate: nessuna lavorazione AI senza fascicolo approvato; una modifica la ferma | **verificato in test** |
| Email di progetto neutre e senza doppioni | **scritto**: `notifyProject` con chiave dell'evento e testo neutro |
| Bozze legali | **scritte**: `docs/legale/*` (BOZZA, non pubblicate) |
| Condizioni per categoria | **bozza**: `docs/legale/condizioni-servizio.md`; il registro le aggancia all'acquisto solo quando pubblicate |
| Contratto personalizzato da modello, firma esterna | NON IMPLEMENTATO (serve la decisione 4 di `docs/legale/decisioni-legali.md`) |
| Commenti per sezione del fascicolo, thread separati, allegati nei messaggi, bounce di Resend | NON IMPLEMENTATO: si usano i messaggi del progetto esistenti (pubblici o interni) |
| Stati di Alberto «briefing da validare», «attesa termine recesso» | parziale: lo stato del fascicolo è visibile nel progetto; la sezione dedicata in Produzione resta al Prompt 08 |
| Due tenant fittizi nei test | NON IMPLEMENTATO per scelta (ADR 003: un'azienda per installazione) |
