# ADR 003: un'azienda per installazione oggi, organizzazioni domani; permessi del team

Stato: **accettato per il B2C** (Prompt 03, 21 dicembre 2026). Sostituisce nessun ADR: estende la scelta di `docs/CRM_ARCHITETTURA.md` (§ tenant) e `docs/PROEMIOS_ACCOUNT_E_PERMESSI.md`.

## Contesto

Il Master approva la preparazione multi-tenant senza costruire il SaaS prima del lancio B2C. AGENTS.md vieta di aggiungere `tenant_id` a metà, perché una colonna da sola non isola i dati.

Oggi:
- un'installazione corrisponde a un database Neon, a uno spazio Blob e a un insieme di credenziali;
- Proemios è l'unico tenant;
- l'isolamento tra persone c'è già: autore su ciò che è suo, editor e venditori su ciò che è assegnato. È verificato lato server da `demand`/`can` e coperto dai test d'integrazione (vedi «Prove»).

## Decisione

1. **Nessuna colonna `tenant_id` nel B2C.** Il secondo tenant entra con il Prompt 12 e tutto insieme:
   - query filtrate e **Row Level Security** come seconda barriera, con un ruolo di runtime non amministrativo;
   - prefisso di storage per tenant;
   - chiavi di cache, code e lavori AI con il tenant;
   - webhook e notifiche per tenant;
   - export separati;
   - test negativi A/B.
2. **Da subito, nel codice nuovo:**
   - ogni accesso ai dati passa da `getActor` e da `demand`/`can`;
   - nessuna query diretta da una route;
   - impostazioni e regole stanno in `setting_versions`, che diventerà per tenant;
   - i nomi dei file in storage partono già da un prefisso di progetto.
3. **Domini** (solo proposte, nessun DNS toccato):
   - `proemios.io` per il sito, con il Magazine in `/blog`;
   - eventualmente `autori.proemios.io` per l'area autore e `studio.proemios.io` per il team;
   - `proemios.studio` per un futuro B2B.

   Un dominio non è un confine di sicurezza: lo sono progetto Vercel, database, credenziali e controlli server.
4. **Classificazione dei dati:**

| Tipo | Esempi |
|---|---|
| globali | catalogo dei servizi, listino, condizioni, testi legali, regole versionate |
| del tenant | contatti, trattative, preventivi, contratti, progetti, documenti, messaggi, costi AI, registro dei consensi, automazioni |
| individuali | account, sessioni, preferenze di contatto, consensi della persona |

## Matrice dei permessi (generata da `lib/platform/permissions.ts`)

Legenda:
- **T** = tutta l'organizzazione;
- **A** = solo ciò che è assegnato;
- **P** = solo ciò che è proprio;
- **·** = nessun accesso.

L'admin riceve finanza, ruoli, impostazioni e integrazioni solo con una delega esplicita.

| Permesso | Proprietario | Admin | Autore | Editor | Venditore | Affiliato | Finance | Coordinatore editoriale | Marketing |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| `project.read` | T | T | P | A | · | · | · | A | · |
| `project.write` | T | T | P | A | · | · | · | A | · |
| `project.assign` | T | T | · | · | · | · | · | A | · |
| `file.read` | T | T | P | A | · | · | · | A | · |
| `file.upload` | T | T | P | A | · | · | · | A | · |
| `file.deliver` | T | T | · | A | · | · | · | A | · |
| `approval.read` | T | T | P | A | · | · | · | A | · |
| `approval.write` | T | · | P | · | · | · | · | · | · |
| `message.read` | T | T | P | A | · | · | · | A | · |
| `message.write` | T | T | P | A | · | · | · | A | · |
| `message.internal` | T | T | · | A | · | · | · | A | · |
| `task.read` | T | T | P | A | A | · | · | A | A |
| `task.write` | T | T | · | A | A | · | · | A | A |
| `crm.read` | T | T | · | · | A | · | · | · | · |
| `crm.write` | T | T | · | · | A | · | · | · | · |
| `crm.assign` | T | T | · | · | · | · | · | · | · |
| `crm.import` | T | T | · | · | · | · | · | · | · |
| `quote.read` | T | T | P | · | A | · | T | · | · |
| `quote.write` | T | T | · | · | A | · | · | · | · |
| `quote.send` | T | T | · | · | A | · | · | · | · |
| `quote.accept` | T | · | P | · | · | · | · | · | · |
| `finance.read` | T | · | · | · | · | · | T | · | · |
| `finance.record` | T | · | · | · | · | · | T | · | · |
| `commission.read` | T | · | · | · | A | P | T | · | · |
| `commission.write` | T | · | · | · | · | · | T | · | · |
| `commission.pay` | T | · | · | · | · | · | · | · | · |
| `refund.prepare` | T | · | · | · | · | · | · | · | · |
| `refund.authorize` | T | · | · | · | · | · | · | · | · |
| `affiliate.read` | T | · | · | · | · | P | · | · | · |
| `affiliate.manage` | T | · | · | · | · | · | · | · | · |
| `invite.manage` | T | · | · | · | · | · | · | · | · |
| `role.manage` | T | · | · | · | · | · | · | · | · |
| `settings.manage` | T | · | · | · | · | · | · | · | · |
| `export` | T | · | · | · | · | · | T | · | · |
| `operations.read` | T | · | · | · | · | · | · | · | · |
| `operations.write` | T | · | · | · | · | · | · | · | · |
| `marketing.read` | T | · | · | · | · | · | · | · | T |
| `marketing.campaigns` | T | · | · | · | · | · | · | · | T |
| `marketing.contacts` | T | · | · | · | · | · | · | · | T |
| `automation.draft` | T | · | · | · | · | · | · | · | T |
| `automation.activate` | T | · | · | · | · | · | · | · | · |
| `revenue.aggregate` | T | · | · | · | · | · | · | · | · |
| `integrations.manage` | T | · | · | · | · | · | · | · | · |
| `crm.merge` | T | · | · | · | · | · | · | · | · |
| `quote.approve` | T | · | · | · | · | · | · | · | · |
| `attribution.correct` | T | · | · | · | · | · | · | · | · |
| `support.read` | T | T | · | · | A | · | · | A | · |
| `support.write` | T | T | · | · | A | · | · | A | · |
| `report.read` | T | T | · | · | · | · | T | · | · |

## Team interno: ruoli proposti

Nessun account reale creato: gli inviti partono dall'area team quando c'è l'ambiente di prova.

| Persona | Funzione | Ruolo e deleghe |
|---|---|---|
| Valerio | titolare e direzione | Proprietario, con verifica in due passaggi obbligatoria |
| Alberto | responsabile produzione | Coordinatore editoriale con `project.assign`; vede i progetti che coordina |
| Edgar | responsabile commerciale | Venditore, più `crm.assign` e `quote.approve` se delegati; **nessun accesso ai file** |
| Nikita | commerciale | Venditore sui contatti assegnati; nessun accesso ai file |
| Ilaria | contenuti e social | Marketing; Editor sui soli progetti assegnati, se serve |
| Philippe | coordinamento internazionale | Coordinatore editoriale (progetti assegnati) |
| Mon, Jonathan | back-office e lead generation | Marketing con i campi minimi dei contatti; nessun manoscritto |
| Editor e grafici | lavorazioni | Editor (progetti assegnati) |

Mancano, e vanno aggiunti quando servono:
- un ruolo **legale**, per approvare i testi del Prompt 06B;
- un ruolo **grafico** distinto dall'editor;
- l'interfaccia del team in **inglese** per i collaboratori esteri. I collaboratori fuori dallo Spazio economico europeo non ricevono privilegi automatici: prima servono istruzioni, DPA e verifica dei trasferimenti (Prompt 04).

## Autenticazione

Esiste ed è verificato in test e nel collaudo F28–F33:
- registrazione con verifica dell'email;
- accesso con password e uscita;
- recupero della password;
- link d'accesso monouso per gli autori, mai per il team;
- **verifica in due passaggi obbligatoria per lo staff** (senza, il team viene rimandato a `/sicurezza`);
- la revoca di un ruolo invalida la sessione alla richiesta successiva;
- la registrazione pubblica dà solo il ruolo autore.

Manca:
- Cloudflare Zero Trust o un'altra protezione dell'accesso staff: proposta, a pagamento, da decidere;
- la separazione dell'accettazione dei termini d'uso dalla presa visione della privacy alla registrazione (Prompt 06 e 06B).

## Modello dati del Prompt 06B (predisposto qui, costruito nel 06B)

Il principio è riusare prima di creare:

| Esigenza | Si riusa | Si aggiunge (migrazione additiva) |
|---|---|---|
| Registro dei documenti legali | `setting_versions` (versione, anteprima, approvazione) | `legal_documents`: chiave, tipo, lingua, regime B2C/B2B, stato, efficacia, approvatore, hash del testo |
| Accettazione dei termini d'uso | `consent_records` per lo schema | `terms_acceptances`: utente, documento, versione, hash, momento, modalità |
| Condizioni per categoria e contratto personalizzato | `platform_contracts`, `buildOrderSheet`, `quoteAttachment`, `crm_approvals` | Versioni dei documenti per categoria nel registro; modello di contratto personalizzato approvato |
| Briefing del progetto | `crm_handoffs`, blocco ottimistico di Document Studio | `project_briefs` con versioni, stato e commenti per sezione |
| Comunicazioni | `platform_messages` (con note interne), `emailOutbox`, `notify()` | Thread per argomento, allegati tramite Vault, eventi di bounce |

## Prove

| Prova | Esito |
|---|---|
| Matrice del team | `tests/rbac-team.test.ts`: commerciali, marketing, finanza e affiliati senza file né progetti; editor e coordinatore solo su ciò che è assegnato; autore solo sul proprio, senza messaggi interni; admin senza finanza, ruoli, impostazioni e integrazioni senza delega |
| Isolamento tra persone | `tests/platform.integration.test.ts`: venditore contro venditore, download non autorizzati, inviti, revoca della sessione; `tests/crm.integration.test.ts`: accessi fuori perimetro, link a pacchetto; `tests/studio.integration.test.ts`: documenti di altri |
| Tenant A/B | **NOT IMPLEMENTED per scelta**: non esiste un secondo tenant. È il criterio d'ingresso del Prompt 12 |

## P0 da affrontare nel Prompt 04

- Vault: controllo a ogni lettura, URL brevi, file originali immutabili.
- Prova che Kalamos non trasmette il testo, sul traffico di rete reale del browser.
- Antivirus esterno da scegliere.
