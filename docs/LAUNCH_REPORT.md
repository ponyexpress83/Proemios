# Rapporto di lancio · lead, recuperi, CRM e privacy

Aggiornato il 15/12/2026. Legenda: **scritto** nel codice · **verificato** in test (PGlite, dati fittizi, nessun invio reale) · **attivo** in produzione.

## In sintesi

- Produzione (`proemios.vercel.app`): esegue ancora la demo del 06/10/2026. **Nulla di questo lavoro è attivo in produzione.** Il passaggio richiede l'unione delle PR verso il ramo di produzione con la finestra di migrazione (`PRODUCTION_MIGRATION_UNTIL`) e l'email configurata.
- Database di produzione (Neon «Proemios», Frankfurt): collegato su Vercel (`DATABASE_URL`), ancora vuoto; le migrazioni 0000–0017 si applicano alla prima build di produzione autorizzata.
- Email (Resend, dominio `proemios.io`): dominio aggiunto, **non verificato** (record DNS da inserire); chiave e variabili `EMAIL_*` non ancora su Vercel (token Vercel senza accesso al team).
- HubSpot: sincronizzazione scritta e verificata con un HubSpot simulato; **non provata** con l'account reale (manca il token della app privata). Edgar non risulta tra gli utenti HubSpot (c'è solo Alberto).

## P0 — stato

| Voce | Scritto | Verificato | Attivo |
|---|---|---|---|
| Moduli senza consenso privacy obbligatorio, nota informativa, scelte separate (email/WhatsApp promozionali, canale preferito) | sì | sì (test 1-6) | no |
| Registro dei consensi con versione dell'informativa e del testo, provenienza, revoche, opposizioni | sì (migrazione 0017) | sì | no |
| Revoca per persona su tutte le richieste, pagina preferenze con link firmato e scadenza | sì | sì | no |
| Blocco tecnico delle promozioni non autorizzate (automazioni e attività manuali) | sì | sì (test 3, 6, 7-8, 15-17) | no |
| Permessi riletti prima di ogni invio | sì | sì | no |
| HubSpot: stato dei permessi dal registro, revoca non sovrascritta, budget e tempi, motivo indicato | sì | sì (simulato) | no |
| Dashboard di Edgar: permessi e canali, valore potenziale, giorni dall'ultima attività, storico scelte | sì | tipi e lint; nessun test d'interfaccia | no |
| Instradamento email: commerciale → Edgar, assistenza → Alberto, resto → info | sì | sì | no (manca Resend) |

## P1 — stato

| Voce | Stato |
|---|---|
| Recupero dei pagamenti abbandonati (regola versionata, fermi, limite settimanale) | scritto e verificato; già presente, ora legato al registro |
| Sequenze T+5/10/30 giorni | non aggiunte: si configurano come passi della regola `recovery-rules` con scopo promozionale (partono solo con consenso) |
| Motivo del mancato acquisto, volontario | scritto e verificato |
| Assistente commerciale (solo bozze) | già presente, spento finché `ai-rules` non lo abilita |
| Report avanzati (scontrino medio, tasso di recupero, revoche) | **non fatto** |

## P2

Non avviato, come previsto: punteggio avanzato, profilazione, retargeting, analisi predittiva.

## I 20 test del §49

File `tests/consent.integration.test.ts` (14 casi che coprono i 20 punti) e `tests/hubspot-sync.test.ts` (revoca verso HubSpot). Suite completa: **306 test superati**, typecheck e lint puliti.

| # | Controllo | Esito |
|---|---|---|
| 1 | Preventivo senza consenso promozionale | superato |
| 2 | Preventivo ricevuto (email in coda con link alle preferenze) | superato |
| 3 | Nessuna promozione senza autorizzazione | superato |
| 4 | Ricontatto solo se chiesto | superato |
| 5 | Email sì, WhatsApp no | superato |
| 6 | WhatsApp promozionale bloccato anche a mano | superato |
| 7 | Revoca prima di un invio programmato | superato |
| 8 | Invio annullato | superato |
| 9 | Statistiche Calamo senza registrazione | superato |
| 10 | Il testo non lascia il browser (nessuna chiamata di rete) | superato |
| 11 | Report personalizzato: richiesta esplicita | superato (verifica dello schema; il flusso completo con AI ha i suoi test) |
| 12 | Lead salvato senza doppioni, eventi per HubSpot | superato |
| 13 | Rifiuto dei tracciamenti | superato |
| 14 | Tracciamenti restano bloccati | superato |
| 15 | Preventivo abbandonato | superato |
| 16 | Permessi verificati prima del follow-up | superato |
| 17 | L'acquisto esclude dal recupero | superato |
| 18 | Richiesta di cancellazione | superato |
| 19 | Gestita nei sistemi interessati (revoca → HubSpot/Brevo; passaggi manuali indicati) | superato per la parte automatica; cancellazione in HubSpot **manuale** |
| 20 | Nessun manoscritto verso sistemi pubblicitari | superato (gli eventi scartano email e testi lunghi; non ci sono pixel pubblicitari) |

## Controlli di sicurezza e accountability (§47)

| Voce | Stato |
|---|---|
| Permessi server-side per ruolo (Edgar venditore, Alberto operativo, Finance separato) | nel codice (`permissions.ts`); assegnazione reale dei ruoli da fare all'invito |
| Cancellazione dati | solo titolare con 2FA recente, con audit |
| Credenziali | solo variabili d'ambiente; nessun segreto nel repository |
| Neon | in UE; da verificare DPA, accessi di supporto, backup e loro durata |
| Fornitori e DPA | elenco in `PRIVACY_DATA_MAP.md`; HubSpot, Brevo, Google, Fatture in Cloud, Vercel Blob mancano dall'informativa |
| Trasferimenti extra-SEE | Vercel, Resend, Anthropic, HubSpot: verificare SCC/DPF |
| DPIA | da valutare (manoscritti con AI, punteggio dei contatti) |
| Incidenti | procedura non documentata in questo lavoro |

## Problemi aperti (da decidere)

1. Testi delle scelte e informativa: validazione professionale (`config/consent-texts.ts`, `app/privacy/page.tsx`). Il codice non dichiara la conformità.
2. Periodo di conservazione: informativa 24 mesi, proposta 6 mesi. La regola parte spenta.
3. Dominio allineato il 15/12/2026: sito ed email su `proemios.io`; resta da collegare il dominio a Vercel.
4. Cancellazione in HubSpot e Brevo: manuale.
5. WhatsApp Business, landing, guide, download: non presenti.
6. Report avanzati per il titolare: non fatti.
7. Registro pubblico delle opposizioni per le telefonate promozionali: procedura manuale da definire.
