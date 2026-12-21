# Prompt 09: collaudo globale, launch gates e rilascio controllato

Data: 21 dicembre 2026. Ramo `claude/proemios-complete-v1-w78xtx`, PR 35 in bozza. Nessun merge, nessun deploy in produzione, nessuna migrazione su dati reali.

**Verdetto: NO-GO per il lancio completo. GO possibile, previa autorizzazione di Valerio, solo per un lancio limitato «richieste e preventivi»** (sezione 4).

Il lancio completo ha due blocchi:
- **Documenti legali.** Le condizioni di vendita, il recesso e la riservatezza dei manoscritti sono ancora in bozza (`docs/legale/`).
- **Servizi esterni.** Stripe test, HubSpot, Resend, Fatture in Cloud, l'antivirus e il fornitore AI non sono mai stati provati con il servizio reale.

## 1. Perimetro e stato

| Parte | Scritto | Verificato in test | Verificato nel browser (locale) | Servizio reale |
|---|---|---|---|---|
| Sito pubblico, servizi, pagine legali | sì | test A–L | F01–F12, axe 0 violazioni | anteprima Vercel (non indicizzabile) |
| Preventivatore con servizi aggiuntivi e modalità AI | sì | sì | F13–F20 | — |
| Kalamos (statistiche nel browser, il testo non esce) | sì | sì | F21–F23 | — |
| Richiesta → contatto → HubSpot | sì | HubSpot simulato | F24–F27 | **BLOCKED**: manca il token |
| Accesso, area autore, registrazione senza ruoli privilegiati | sì | sì | F28–F33 | — |
| Proposta, contratto, accettazioni distinte | sì | sì | — | testi di vendita in bozza |
| Pagamento Stripe, webhook, ordine unico, progetto | sì | Stripe simulato, webhook firmato | NOT TESTED (F35) | **BLOCKED**: mancano le chiavi di test |
| File riservati (Vault) | sì | sì, con controlli negativi | — | archivio privato e antivirus non collegati |
| Fascicolo, lavorazione AI, revisione di Alberto, controllo qualità, consegna | sì | sì, con il trasporto AI simulato | vista Produzione | **BLOCKED**: AI spenta, nessuna chiave |
| Fatture | sì | Fatture in Cloud simulato | — | **BLOCKED** |
| Percorso senza AI | sì | sì (`humanOnlyProject` e `aiMode`) | — | — |

Le parti incompiute sono **spente dal server**, non nascoste:
- **Pagamento:** `checkoutAvailable()` resta falso senza le chiavi Stripe e il segreto del webhook. In produzione serve una chiave live. L'area autore lo dice: «Il pagamento online non è ancora attivo».
- **Lavorazioni AI:** non partono senza `EDITORIAL_AI_ENABLED=1`, le regole approvate, il contratto e il fascicolo approvato.
- **Analisi AI del manoscritto:** servono `ANALYSIS_ENABLED=1` e `ANALYSIS_POLICY_APPROVED=1`.
- **MCP:** acceso solo con `MCP_ENABLED`.
- **Caricamento dei file:** senza archivio configurato non è possibile. Senza antivirus si accettano solo file TXT, a meno che non sia impostato `UPLOAD_ALLOW_INSPECTED=1`.
- **Indicizzazione:** la pagina è `noindex` finché non è impostato `PROEMIOS_PRODUCTION_READY=1`.

## 2. Prove eseguite in questo prompt

| Prova | Esito |
|---|---|
| vitest (36 file) | 352/352 PASS |
| tsc, eslint sui file toccati, build | PASS |
| Collaudo nel browser F01–F36 (`scripts/collaudo-sito.mjs`, server locale) | 34 PASS · 0 FAIL · 2 NOT TESTED (F35 pagamento, F36 HubSpot) |
| Accessibilità axe (WCAG 2 A/AA) | 27 pagine pubbliche a 390, 7 pagine a 360/768/1024/1920, area autore a 390, team a 390 e 1440. **Trovati e corretti 3 difetti:** <br>• numeri dei paragrafi poco contrastati su /termini, /privacy e /cookie; <br>• etichetta «Email» quasi invisibile su fondo scuro in /strumenti-ai; <br>• un divisore dentro l'elenco numerato del «Metodo» nelle pagine servizio. <br>Dopo la correzione: 0 violazioni |
| Lighthouse 12.6 (locale, telefono simulato e desktop) | Home, preventivo e una pagina servizio. Accessibilità **100**; best practice 96; prestazioni 78–82 al telefono (LCP 4,4–4,9 s con rete lenta simulata) e 99 su desktop; CLS 0. SEO 66–69: **solo** per `is-crawlable`, perché l'anteprima è volutamente `noindex` |
| Dipendenze (`npm audit`) | 0 vulnerabilità, sia in produzione sia in sviluppo |
| Segreti nel repository | nessuno: trovato solo il generatore dei segreti dei webhook |
| Backup e ripristino sintetico (`pg_dump`/`pg_restore` del database locale di prova) | conteggi identici dopo il ripristino: 84 tabelle e 19 migrazioni |
| MFA dello staff | imposta dal server (`access.ts`). L'unica eccezione vale per un ramo di anteprima con indirizzi `@proemios-demo.invalid` |
| Test CRM intermittente in CI | causa trovata: il test cercava «333» e un id casuale lo conteneva. Corretto il test, non il controllo |

Percorsi negativi coperti dai test di integrazione:
- dati errati;
- doppioni;
- webhook ripetuto;
- checkout in attesa o fallito;
- revoca degli accessi;
- id di un altro progetto e URL diretto (404);
- link scaduto;
- file con macro;
- limiti di frequenza;
- lavoro duplicato;
- budget AI;
- prompt injection;
- nessun dato personale negli eventi.

Non eseguiti:
- penetration test invasivi;
- prove su terze parti;
- prova con due aziende. Il prodotto ha un'azienda per installazione (ADR del Prompt 03), quindi la separazione tra aziende non è applicabile oggi.

## 3. Launch gates

| Gate | Stato | Cosa manca |
|---|---|---|
| 1. P0 di vulnerabilità, accessi e documenti | **parziale** | Vulnerabilità e accessi sono a posto. Documenti di vendita, recesso e riservatezza: bozze da far validare e approvare |
| 2. Credenziali con lo scope giusto, MFA dello staff | **parziale** | MFA imposta e nessun segreto esposto. Da configurare su Vercel, senza valori nel repository: Stripe test, poi live; HubSpot; Resend; Blob; antivirus; Fatture in Cloud; AI |
| 3. File privati, permessi negativi, nessuna fuga da Kalamos, log o analytics | **verificato in test** | Archivio privato e antivirus reali da collegare e provare |
| 4. Metodologia AI, fornitore approvato, revisione umana | **NO-GO** | Condizioni del fornitore, DPA, regione e conservazione da verificare. Metodologia in bozza. Benchmark reale non fatto |
| 5. Lead, pagamento, ordine, progetto, notifiche, consegna | **verificato in test con servizi simulati** | Prova in sandbox reale: Stripe test, HubSpot di test, Resend verso caselle di test |
| 6. Informative, retention, trasferimenti, processi legali | **NO-GO per dati reali di acquisto e manoscritti** | Validazione del legale. Regola di conservazione (`retention-rules`) da approvare |
| 7. Backup, monitoraggio, rollback, responsabilità, budget | **parziale** | Ripristino provato solo in locale. Da verificare su Neon (PITR o branch), insieme all'allerta errori e al budget AI. Procedure in `DEPLOYMENT.md` e `ROLLBACK.md` |
| 8. Produzione autorizzata, piano delle migrazioni, smoke test | **in attesa di Valerio** | La finestra `PRODUCTION_MIGRATION_UNTIL` e il piano sono già nel codice (`scripts/vercel-build.mjs`) |

## 4. Proposta di lancio limitato: «richieste e preventivi»

**Cosa include:**
- sito pubblico;
- preventivatore, con i prezzi calcolati dal server;
- Kalamos con le statistiche nel browser;
- modulo di contatto e consulenze;
- richieste nel CRM e in HubSpot dopo la prova con il token;
- email di conferma tramite Resend dopo la verifica del dominio.

Il team risponde e chiude le vendite fuori linea, come oggi.

**Cosa resta spento dal server**, con la configurazione e senza nuovo codice:
- pagamento: nessuna chiave Stripe;
- caricamento dei manoscritti: nessun archivio Blob in produzione;
- lavorazioni AI: `EDITORIAL_AI_ENABLED` non impostato;
- analisi AI: `ANALYSIS_ENABLED` non impostato;
- MCP: `MCP_ENABLED` non impostato.

**Testi:**
- l'area autore dice già che il pagamento online non è attivo;
- le pagine non promettono consegne online.

**Da decidere:** l'accettazione di una proposta dal link genera comunque il contratto sulle condizioni pubblicate (`2026-10-v1`). Due possibilità:
- tenere i link delle proposte inutilizzati fino all'approvazione delle condizioni di vendita;
- far confermare quelle condizioni al legale.

| Pro | Contro e rischi |
|---|---|
| Raccoglie contatti veri e misura la domanda senza toccare soldi o manoscritti | Le vendite restano manuali |
| Nessun P0 aggirato: niente pagamenti, niente file, niente AI | Serve comunque la verifica del token HubSpot e del dominio Resend |
| Reversibile: si spegne togliendo le variabili | L'informativa privacy pubblicata va confermata dal legale per i dati dei contatti |

## 5. Decisioni, chiavi e piani (senza valori)

1. Valerio: autorizzare il lancio limitato oppure aspettare il lancio completo.
2. Legale: validare le condizioni di vendita, il recesso, la riservatezza, la metodologia AI, l'informativa privacy e la regola di conservazione (elenco in `docs/legale/decisioni-legali.md`).
3. Valerio con il legale: bloccare oppure no le lavorazioni durante il termine di recesso senza avvio anticipato. Oggi il progetto è segnalato ad Alberto ma non bloccato (audit §14).
4. Chiavi da inserire su Vercel, sempre nelle impostazioni dell'ambiente e mai in chat né nel repository:
   - per l'anteprima: `STRIPE_SECRET_KEY` e `STRIPE_WEBHOOK_SECRET` di test, `HUBSPOT_ACCESS_TOKEN` (account di test), `RESEND_API_KEY` e il dominio verificato;
   - più avanti: `BLOB_READ_WRITE_TOKEN` privato, antivirus, Fatture in Cloud, `ANTHROPIC_API_KEY` con il budget.
   - Elenco completo in `docs/ENVIRONMENT_VARIABLES.md`.
5. Fornitore AI: condizioni, DPA, regione, conservazione e budget mensile.
6. Backup di Neon: confermare PITR o un branch di ripristino e la persona responsabile.

## 6. Piano di rilascio, rollback e verifiche dopo il deploy

Si usa la procedura di `docs/DEPLOYMENT.md` e `docs/ROLLBACK.md`.

**Rilascio:**
1. PR 35 pronta per la revisione, con CI verde.
2. Merge nel ramo di rilascio dopo l'autorizzazione di Valerio.
3. Finestra di migrazione di al massimo due ore (`PRODUCTION_MIGRATION_UNTIL`), dopo un backup verificato.
4. Deploy.
5. `PROEMIOS_PRODUCTION_READY=1` solo a sito pronto.

**Smoke test dopo il deploy**, con `scripts/verify-deploy.mjs` e il collaudo del sito sull'URL pubblico:
- la home risponde con 200 e non mostra prezzi;
- il preventivatore calcola i prezzi;
- una richiesta con identità di prova arriva nel CRM e in HubSpot;
- l'email di conferma arriva a una casella di test;
- `robots` e `sitemap` sono corretti;
- la diagnostica mostra cosa è «configurato» e cosa è «da collegare».

**Rollback:** si ripromuove il deploy precedente su Vercel. Le migrazioni sono additive, quindi il codice vecchio le tollera.

Mi fermo qui: nessuna operazione reale eseguita.
