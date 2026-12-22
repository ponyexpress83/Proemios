# Conservazione e cancellazione dei dati

> **Proposta da validare.** I periodi sono proposte: vanno scelti dal titolare, allineati all'informativa e approvati. Stato: **scritto** · **verificato** in test · **non attivo** (la regola parte spenta e la produzione esegue ancora la demo).

## Regola `retention-rules` (Configurazione CRM, versionata)

| Campo | Proposta | Effetto |
|---|---|---|
| `enabled` | `false` | con `false` non si cancella nulla |
| `unconvertedLeadMonths` | 6 | richieste senza contratto né pagamento, ferme da più mesi (ultima modifica e ultimo contatto) → anonimizzate |
| `sentMailDays` | 180 | contenuto delle email inviate sostituito; resta il fatto dell'invio |
| `marketingReviewMonths` | 12 | revisione dei consensi promozionali senza interazione (processo non ancora automatizzato) |
| `anonymousSessionDays` | 30 | eventi anonimi del preventivatore: tolta la chiave di sessione, restano i conteggi |

Si salva da Configurazione CRM → «retention-rules» con anteprima e nuova versione, come le altre regole; gira nel lavoro giornaliero (`maintenance` → `runRetention`). **Attenzione**: l'informativa pubblicata dice 24 mesi per i lead non convertiti (`config/legal.ts`): prima di approvare, scegliere un solo periodo e allineare l'informativa (bozza da approvare).

## Cosa fa l'anonimizzazione (`lib/platform/retention.ts`)

Non è un campo `expires_at`: modifica davvero i dati.

- Contatto: nome → «Contatto anonimizzato», email → indirizzo fittizio non instradabile, telefono, note, provenienza (UTM), riferimento esterno, prossima azione, motivo di chiusura → vuoti; canali tutti esclusi.
- Attività: testi e sintesi rimossi (resta che c'è stata un'attività); note interne cancellate; titoli dei compiti neutralizzati.
- Link di accesso al preventivo cancellati.
- Email: quelle in coda cancellate; di quelle inviate si tolgono indirizzo, oggetto e testo, qualunque sia lo stato di consegna (fino al 21/12/2026 quelle consegnate venivano saltate: corretto e coperto da test).
- Registro dei consensi: cancellate le righe di consenso e rifiuto; **restano** le revoche e le opposizioni (solo email, finalità, canale, data) per continuare a rispettarle.
- Scheda CRM della persona anonimizzata se non collegata a un account e se non ci sono altre richieste attive della stessa email.
- Restano contratti, pagamenti e fatture (obblighi di legge): una richiesta con contratto o ordine di pagamento non viene anonimizzata dal processo automatico.

## Richiesta di cancellazione (art. 17)

`POST /api/platform/privacy/erasure` (`{ email, confirm: true, note? }`), solo con `settings.manage` e accesso verificato negli ultimi 15 minuti (2FA). Fa: revoca immediata di promozioni e contatti (vale anche per automazioni, HubSpot e Brevo), anonimizzazione delle richieste senza contratto, registro nel log di audit. Risponde con il numero di richieste trattate e i **passaggi manuali**: cancellazione in HubSpot, in Brevo se attivo, risposta alla persona entro un mese. Verificato in test 18-19.

## Altro già nel codice

Lavoro giornaliero: analisi scadute (estratto e report cancellati), file in quarantena scaduti, chiavi di idempotenza, limiti di frequenza, inviti scaduti, link di accesso al preventivo scaduti (30 giorni). Le risposte del preventivatore non inviate restano nel browser e non vengono salvate sul server. Sul server arrivano solo eventi d'interfaccia anonimi (passo raggiunto) con una chiave di sessione casuale, solo se il browser non chiede «Do Not Track»: la chiave si toglie dopo `anonymousSessionDays`.

## Problemi aperti

- HubSpot: la cancellazione resta manuale. Alla cancellazione in Proemios parte un avviso agli amministratori con il numero del contatto HubSpot da eliminare definitivamente. Brevo: manuale, se attivato.
- Backup Neon: i dati anonimizzati restano nei backup fino alla loro scadenza; documentare il periodo di retention dei backup.
- Account autore: la cancellazione dell'account dall'area autore è disattivata; oggi passa dalla richiesta al titolare.
- Manoscritti dei progetti: conservazione secondo contratto (`MANUSCRIPT_RETENTION_DAYS` per le analisi); per i progetti va definito il periodo.
