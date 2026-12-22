# Ritorno indietro

Data: 12/12/2026. Cosa fare se dopo un rilascio qualcosa non va. Dal più leggero al più pesante: usa il primo che risolve.

## 1. Spegnere una funzione, senza pubblicare

| Problema | Azione | Effetto |
|---|---|---|
| Costi o errori dell'AI editoriale | Cabina di regia → Controllo delle automazioni → Lavorazioni AI → Sospendi, oppure `EDITORIAL_AI_ENABLED=0` | le lavorazioni si fermano, quelle in coda restano |
| Problemi con l'analisi del manoscritto | `ANALYSIS_ENABLED=0` | la pagina risponde «non disponibile» |
| HubSpot riceve dati sbagliati | rimuovere `HUBSPOT_ACCESS_TOKEN` | la sincronizzazione si ferma; gli eventi restano nel database e ripartono quando il token torna |
| Fatture sbagliate | `FIC_SEND_TO_SDI=0`, oppure rimuovere `FIC_ACCESS_TOKEN` | le fatture restano in coda, nessun invio allo SdI |
| Email sbagliate | Cabina di regia → Sospendi la manutenzione frequente | la coda non parte |
| Abuso degli strumenti per assistenti | `MCP_ENABLED=0` | `/api/mcp` risponde 404 |
| Il sito non deve essere indicizzato | `PROEMIOS_PRODUCTION_READY=0` | robots chiude tutto, pagine `noindex` |
| Pagamento aperto per errore in produzione | togliere `CHECKOUT_ENABLED` | checkout rifiutato dal server, il preventivatore torna a «chiedi la proposta» |
| Caricamento dei manoscritti aperto per errore | togliere `MANUSCRIPT_UPLOADS_ENABLED` | upload dei manoscritti rifiutato |
| Accettazione delle proposte aperta per errore | togliere `CONTRACT_ACCEPTANCE_ENABLED` | conferma assistita dal consulente |
| Ernesto (parte AI) da fermare | togliere `ERNESTO_ENABLED` o `salesAssistant` nelle regole | restano analisi e proposte da confermare, senza chiamate al modello |
| Lavorazioni AI editoriali da fermare | togliere `EDITORIAL_AI_ENABLED` | nessuna lavorazione parte; Ernesto non ne risente |
| HubSpot collegato al portale sbagliato | togliere o correggere `HUBSPOT_PORTAL_ID` | nessuna chiamata a HubSpot, eventi in coda |
| Il team vuole il CRM interno | `NEXT_PUBLIC_CRM_MODE=platform` | tornano le schede nascoste; nessun dato perso |

Una variabile cambiata vale dal redeploy successivo.

## 2. Tornare al codice precedente

Vercel → Deployments → il deployment precedente → **Promote to Production** (o «Instant Rollback»).

- Le migrazioni sono additive: il codice vecchio funziona con il database nuovo. Tabelle e colonne aggiunte non gli danno fastidio.
- Non serve annullare le migrazioni per tornare indietro con il codice.
- Dopo, annulla l'unione con una PR di revert sul ramo di produzione: niente force push.

## 3. Ripristinare i dati

Solo se i dati sono stati danneggiati.

1. Sospendi la manutenzione frequente. Non disattivare il webhook di Stripe: se il sito risponde con un errore, Stripe ritenta la consegna per alcuni giorni. Un evento si può anche reinviare a mano dalla Dashboard (Events → Resend).
2. Su Neon ripristina dal ramo di backup creato prima del rilascio, o da un punto nel tempo.
3. Verifica con una lettura: numero di ordini, ultimo incasso, ultimo progetto.
4. Riattiva la manutenzione. Gli eventi Stripe riconsegnati o reinviati sono idempotenti: un incasso non si registra due volte.
5. Riconcilia: confronta gli incassi in Stripe con gli ordini e le fatture del periodo.

**Attenzione.** Un ripristino cancella ciò che è stato scritto dopo il backup, compresi contratti accettati e file registrati. Decidi tu se farlo; prima annota l'ora esatta del backup.

## 4. Dominio

Se il dominio punta male: ripristina i record DNS annotati prima della modifica. La propagazione può richiedere fino a qualche ora.

## Prima di ogni rilascio, annota

- il deployment di produzione attuale (indirizzo e commit);
- il nome e l'ora del ramo Neon di backup;
- i record DNS attuali;
- le variabili cambiate, solo per nome.
