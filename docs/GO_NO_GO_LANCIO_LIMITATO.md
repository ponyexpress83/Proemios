# Lancio limitato «richieste e preventivi»: collaudo finale e GO/NO-GO

Data: 21 dicembre 2026. Ramo `claude/proemios-complete-v1-w78xtx`, PR 35 in bozza. Autorizzazione di Valerio: preparare il lancio limitato. Nessun merge, nessun deploy, nessuna scrittura su dati reali.

**Verdetto: NO-GO per oggi. Il codice è pronto; mancano tre configurazioni esterne che solo Valerio può fare** (sezione 3). Fatte quelle, si ripete il collaudo sull'anteprima con i servizi veri (sezione 5) e, se passa, chiedo l'autorizzazione al merge.

## 1. Cosa è stato cambiato nel codice

| Cambiamento | Dove | Verifica |
|---|---|---|
| **Perimetro del lancio dal server.** In produzione, finché `PROEMIOS_LAUNCH_SCOPE` non vale `completo`, restano spenti anche con le chiavi presenti: <br>• pagamento online; <br>• caricamento dei manoscritti; <br>• analisi AI del manoscritto; <br>• lavorazioni AI; <br>• accettazione delle proposte (niente contratti su condizioni di vendita non ancora approvate dal legale). <br>Anteprima, sviluppo e test non cambiano | `lib/platform/launch.ts`, richiamato in `payments.ts`, `projects.ts`, `analysis.ts`, `ai-client.ts`, `crm.ts` | `tests/launch-scope.test.ts` |
| La diagnostica mostra il perimetro: «Lancio limitato» oppure «Lancio completo» | `lib/platform/diagnostics.ts` | typecheck |
| Email a Edgar: con un solo servizio la riga della stima compariva tre volte. Ora compare una volta, anche nell'email al cliente e nella notifica interna | `lib/platform/public-forms.ts` | collaudo con email in cartella |

Il perimetro è spento per difetto: dimenticare una variabile lascia il sito nel lancio limitato, non lo apre.

## 2. Collaudo eseguito

| Area | Come | Esito |
|---|---|---|
| Percorso commerciale nel browser (F01–F36) | `scripts/collaudo-sito.mjs` su server locale, database di prova, email scritte in cartella | **34 PASS · 0 FAIL · 2 NOT TESTED** (F35 pagamento, F36 HubSpot reale) |
| Preventivatore | F15–F21: caso di riferimento 80.000 parole = 1.877 € + IVA = 2.289,94 €; acconto e saldo che tornano; modifica delle risposte; stima scaricabile senza dati personali; salvataggio | PASS |
| CTA | F01, F03, F04, F07, F08: homepage, navbar, footer, 7 servizi e 7 percorsi | PASS |
| Edgar riceve i lead | Con `EMAIL_SALES` di prova: preventivo, contatto e promozione arrivano tutti all'indirizzo commerciale, con link alla scheda | PASS (email simulate) |
| Edgar gestisce i lead | Instradamento al venditore idoneo, coda libera, presa in carico, prossima azione, Kanban, bacheca «Il mio lavoro», disattivazione senza perdere lo storico | PASS nei test di integrazione CRM (con il motore reale, senza browser) |
| Privacy | Nessun dato personale negli URL e negli eventi; scelte promozionali separate e non preselezionate; pagina preferenze; Kalamos non invia il testo | PASS (test esistenti + F22–F25) |
| Sicurezza | Endpoint riservati senza accesso → 401; checkout senza accesso → 403; prezzo inviato dal browser → 422; richieste da un'altra origine → 403; MCP spento → 404; cron senza segreto → 503; intestazioni CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` presenti | PASS |
| Telefono | Accessibilità axe a 360–390 px su home, preventivo, contatti, consulenza, privacy, preferenze, accesso: 0 violazioni. Menu e barra fissa del telefono: F13–F14 | PASS |
| Test automatici | vitest 38 file | **358/358 PASS**; tsc e lint sui file toccati OK; build OK |

### Cosa ha mostrato il collaudo su Edgar
Senza un account venditore attivo, ogni richiesta finisce nella coda del team e al titolare arriva «Richiesta senza venditore idoneo». Nel collaudo è successo 3 volte su 3, perché in locale non esiste un venditore. Edgar riceve comunque l'email su `EMAIL_SALES`. Per lavorare i lead nello spazio del team e in HubSpot servono però il suo account e la sua disponibilità nelle regole di assegnazione (sezione 3, punto 3).

## 3. Bloccanti (configurazioni esterne)

| # | Bloccante | Cosa ho visto | Cosa serve |
|---|---|---|---|
| 1 | **HubSpot reale non collegato** | Il HubSpot collegato a Claude è il portale «Acathesis»: dentro non c'è Edgar e mancano i campi di Proemios. Non ho creato record di prova lì: è un'altra attività. Non so se `HUBSPOT_ACCESS_TOKEN` è su Vercel, perché il token Vercel salvato per la sessione è scaduto | Decidere il portale (Proemios dedicato oppure una pipeline separata). Creare un'app privata con gli scope di `docs/PROEMIOS_HUBSPOT.md`. Mettere `HUBSPOT_ACCESS_TOKEN` e `HUBSPOT_SALES_OWNER_EMAIL` (Edgar) su Vercel per l'anteprima. Aggiungere Edgar come utente del portale |
| 2 | **Email reali non partono** | Su Resend il dominio `proemios.io` risulta «failed» dal 15/12: non validati il DKIM (`resend._domainkey`), l'MX e lo SPF (`send`) | Aggiungere i record DNS indicati da Resend (dominio → Records) presso il gestore del dominio, senza toccare gli MX di Google Workspace del dominio principale. Poi premere «Verify». Su Vercel: `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_SALES` (Edgar), `EMAIL_OPERATIONS` (Alberto) |
| 3 | **Account di Edgar** | In nessun ambiente risulta un venditore attivo | Invitare Edgar dallo spazio del team con il modello «Venditore». Edgar attiva la verifica in due passaggi. Poi, in Configurazione guidata → Assegnazione: orari, competenze e capacità. Controllo con il simulatore di assegnazione (non scrive nulla) |
| — | Accesso agli strumenti di verifica | Il token Vercel della sessione non è più valido e l'anteprima dell'ultimo commit non è tra gli indirizzi raggiungibili da qui | Un nuovo token Vercel nelle impostazioni dell'ambiente di Claude (mai in chat). In alternativa il collaudo sull'anteprima lo fa Valerio, con la lista della sezione 5 |

Restano da confermare dal legale, ma non bloccano la raccolta di richieste: l'informativa privacy pubblicata per i dati dei contatti e la regola di conservazione (`retention-rules`, spenta finché non è approvata).

## 4. Criticità residue (accettate nel lancio limitato)

- Le vendite restano manuali. Edgar manda la proposta per email o per telefono, ma il cliente non può accettarla online finché le condizioni di vendita non sono approvate e `PROEMIOS_LAUNCH_SCOPE=completo` non è impostato.
- Prestazioni al telefono: Lighthouse 78–82, con LCP 4,4–4,9 s su rete lenta simulata (Prompt 09). Accettabile per il lancio, da migliorare.
- Neon conserva la storia per 6 ore: il punto di ripristino va creato a mano prima della migrazione (sezione 6).
- Il cron frequente non ha ancora un pianificatore. I promemoria a Edgar per le richieste in scadenza partono solo con il lavoro giornaliero. La diagnostica lo mostra.

## 5. Collaudo da ripetere sull'anteprima con i servizi veri

Quando i punti 1–3 sono fatti, con identità sintetiche (`@proemios-demo.invalid` o una casella di prova di Proemios):

1. La diagnostica mostra HubSpot ed email «configurati» e il perimetro «Anteprima».
2. Un preventivo di prova arriva come contatto e trattativa in HubSpot, assegnati a Edgar, senza doppioni se lo si ripete.
3. L'email di conferma arriva alla casella di prova del cliente; la notifica arriva alla casella di Edgar.
4. Edgar accede con la verifica in due passaggi, vede la richiesta nella sua bacheca, imposta la prossima azione e la vede in HubSpot.
5. Una revoca dei consensi dalla pagina preferenze arriva su HubSpot come stato calcolato dal registro.
6. `scripts/collaudo-sito.mjs` sull'anteprima: F01–F34 PASS.
7. Si cancellano dal portale i record di prova.

Se tutto passa: GO, e chiedo l'autorizzazione definitiva al merge e alla pubblicazione.

## 6. Piano di rilascio e rollback

**Rami** (`docs/DEPLOYMENT.md`): PR 35 entra in `release/team-demo-2026-10-14`. La produzione è `claude/kalamos-studio-phase-1-6z6xyw`, ferma a `16fe696` del 6 ottobre. La pubblicazione è una seconda PR da `release/…` al ramo di produzione. Il ramo di produzione non cambia.

**Prima del rilascio (con autorizzazione):**
1. Annotare il deployment di produzione attuale e le variabili cambiate, solo per nome.
2. Creare su Neon il ramo `backup-pre-lancio-AAAAMMGG` dal ramo `production`.
3. Su Vercel, in produzione:
   - impostare HubSpot ed email;
   - **non** impostare `PROEMIOS_LAUNCH_SCOPE`, `STRIPE_*`, `EDITORIAL_AI_ENABLED`, `ANALYSIS_ENABLED`, `MCP_ENABLED`, `UPLOAD_ALLOW_INSPECTED`;
   - `PRODUCTION_MIGRATION_UNTIL` al massimo due ore avanti.
4. Merge delle due PR → build con migrazioni additive → smoke test (`scripts/verify-deploy.mjs` e i punti 2–4 della sezione 5 sul dominio).
5. `PROEMIOS_PRODUCTION_READY=1` solo dopo lo smoke test, con il tuo sì.

**Rollback, dal più leggero:**

| Problema | Azione | Tempo |
|---|---|---|
| HubSpot riceve dati sbagliati | togliere `HUBSPOT_ACCESS_TOKEN`: gli eventi restano e ripartono dopo | minuti |
| Email sbagliate | Cabina di regia → sospendere la manutenzione frequente | minuti |
| Il sito non deve essere indicizzato | `PROEMIOS_PRODUCTION_READY=0` | redeploy |
| Errore del codice | Vercel → deployment precedente → Instant Rollback. Le migrazioni sono additive e il codice di ottobre le tollera. Poi PR di revert, senza force push | minuti |
| Dati danneggiati | ripristino dal ramo Neon di backup (cancella ciò che è stato scritto dopo, quindi va deciso da Valerio) | < 1 ora |

Dettagli in `docs/ROLLBACK.md`.
