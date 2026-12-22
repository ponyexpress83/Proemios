# Master prompt di prosecuzione (PR 35): checklist

Aggiornata a ogni passo. Stati: **scritto** (nel codice) · **configurato** (variabili e servizi impostati) · **in test** (provato con servizi simulati o in locale) · **e2e** (provato da capo a fondo su un'anteprima con chiavi di test) · **approvato** (via libera del titolare per la produzione). Nessuna voce è approvata per la produzione: la PR 35 resta in bozza.

Dettagli e misure: `docs/AUDIT_MASTER_2026-12.md`. Sicurezza delle dipendenze: `docs/SECURITY_PRIVACY.md`, «Dipendenze».

## Sprint A (approvato il 20 dicembre 2026)

| Voce | Stato | Dove |
|---|---|---|
| Tipografia Source Serif 4 + Manrope, Bodoni solo nel logotipo e nei titoli grandi della homepage | scritto · in test | commit 68523fe |
| Homepage più corta (−31% desktop, −30% telefono), sei bisogni, guide pubblicate | scritto · in test | commit c5da2dd, audit §7 |
| Percorsi «scritto con il supporto dell'AI» e «ho pubblicato, ma non vendo» | scritto · in test | commit c5da2dd |
| Domande frequenti e area autore esplorabile in `/come-funziona` | scritto · in test | commit c5da2dd |
| Correzioni preventivatore e Kalamos (totale IVA inclusa, riquadro largo, pulsante file in italiano) | scritto · in test | commit 3d618a6 |
| Sicurezza: `npm audit --omit=dev` a 0 (zod 4.6.7, Next 15.5.31, postcss 8.5.25) | scritto · in test | commit 5e37b3d |
| Area team e area autore con i caratteri nuovi | in test (22/22 e 6/6 voci) | commit b031ea0, audit §8 |
| Pagine servizio differenziate (pubblico, problema, incluso/escluso, processo, risultati, aggiuntivi, metodo, preferenze AI, CTA) | scritto · in test | Prompt 01, audit §9 |
| Area team su telefono: bordo sfumato sulle schede scorrevoli, cifre dei riquadri allineate | scritto · in test | Prompt 01, audit §9 |
| Preventivatore su telefono (prima domanda sotto la piega), esiti distinti simulazione / preventivo definitivo / acquisto diretto | rinviato al Prompt 05 (nessuna regressione nel Prompt 01: F01–F34 PASS) | audit P2.5 |
| Magazine: indice con categorie, ricerca, paginazione; le 12 bozze restano non pubblicate | in parte: bozze nascoste, homepage mostra solo le 3 guide pubblicate; indice rinviato al Prompt 10 | |
| Corsivo nell'apertura delle pagine interne (Lighthouse 80–83 su `/come-funziona`, `/chi-siamo`) | da fare | audit P2.9 |

## Catena dei 12 prompt operativi

| Prompt | Stato |
|---|---|
| 01 Homepage, design, percorsi commerciali | **completato con limitazioni documentate** (audit §9); in attesa di approvazione per passare al 02 |
| 02 Sicurezza Next/zod | **completato con limitazioni documentate**: `npm audit` completo a 0 (Vitest 4.1.12, esbuild di drizzle-kit 0.25), Permissions-Policy, variabili pubbliche separate dallo schema del server, prove negative (`docs/SECURITY_PRIVACY.md`, «Prompt 02»). Resta `unsafe-inline` nella CSP |
| 03 Architettura, permessi, multi-tenant | **completato con limitazioni documentate**: `docs/ADR_003_TENANCY_E_PERMESSI.md` (un'azienda per installazione nel B2C, ingresso del secondo tenant con RLS nel Prompt 12, matrice dei permessi generata dal codice, ruoli del team proposti, modello dati del 06B); `tests/rbac-team.test.ts`. Tenant A/B non implementato per scelta |
| 04 Vault, Kalamos, conservazione | **completato con limitazioni documentate**: `docs/VAULT_THREAT_MODEL.md`; prova di rete di Kalamos (`npm run verify:kalamos`: 0 fughe su 45 richieste, memoria del browser pulita, nessuna traccia in email, log e database locali). Blob privato, download autenticato, SHA-256 e versioni già nel codice. **P0 aperti**: antivirus, prova sull'anteprima, backup e ripristino, DPA, conservazione da approvare |
| 05 Preventivatore, lead, HubSpot | **completato con limitazioni documentate** (audit §10): caso di riferimento 1.877 € → 2.289,94 € bloccato da un test, prima domanda visibile su telefono, tre esiti con nome. HubSpot e Resend reali BLOCKED senza credenziali |
| 06 Area autore, contratti, Stripe, fatture | **completato con limitazioni documentate** (audit §11): requisiti già coperti da test di integrazione; la registrazione separa termini di utilizzo e condizioni di vendita. Stripe test e Fatture in Cloud sandbox BLOCKED senza credenziali |
| 07 Motore editoriale AI | **completato con limitazioni documentate** (audit §13, `docs/AI_ENGINE_07.md`): prompt versionati, prova di injection, benchmark sintetico. Benchmark reale e condizioni del fornitore BLOCKED |
| 08 Studio e cruscotto di Alberto | **completato con limitazioni documentate** (audit §14): aggiunti «fascicolo da validare» e «attesa termine di recesso»; revisioni DOCX verificate con LibreOffice, Word non provato; AI reale BLOCKED |
| 09 Collaudo globale e launch gates | **NO-GO per il lancio completo, GO limitato possibile** (audit §15, `docs/GO_NO_GO_09.md`): 34/0/2 nel browser, axe 0 dopo 3 correzioni, Lighthouse a11y 100; mancano documenti legali approvati e prove con i servizi reali |
| 10 Magazine e SEO | **completato con limitazioni documentate** (audit §16, `docs/magazine/README.md`): un solo sistema MDX con stati, ricerca, filtri, paginazione, correlati; niente pubblicato di nuovo |
| 11 MCP, tracciamento, KPI | **completato con limitazioni documentate** (audit §17, `docs/TRACKING_KPI_11.md`): eventi di consegna nel funnel economico, contatti al giorno e valore medio d'ordine nel cruscotto; documentazione ufficiale MCP/OpenAI BLOCKED |
| 12 SaaS B2B e white label | **BLOCCATO per l'implementazione** (audit §18, `docs/ROADMAP_SAAS_B2B_12.md`): la premessa del B2C stabile non è soddisfatta e l'ADR 003 vieta `tenant_id` a metà; consegnati roadmap, strati di separazione, prezzi come ipotesi e condizioni per il secondo tenant |
| 06B Contratti, briefing, comunicazioni | **completato con limitazioni documentate** (audit §12): registro legale, accettazioni distinte con prova, modalità AI nel contratto, fascicolo con approvazione e gate prima del motore AI, email neutre, bozze legali in `docs/legale`. Contratti personalizzati, commenti per sezione e bounce: NON IMPLEMENTATI |

## Sprint B–E (non iniziati)

Porte P0 del lancio (staging con chiavi di test, autenticazione, Vault, privacy di Kalamos verificata sul traffico di rete), MVP operativo, crescita, pilota B2B. Nessuna di queste voci va dichiarata pronta senza la prova e2e.

## Decisioni e autorizzazioni che servono al titolare

Raccolte in un solo elenco, come chiesto. Nessuna è stata presa al posto tuo.

1. **Ambiente di prova (staging) con chiavi di test.** Servono, inserite da te nelle variabili d'ambiente di Vercel per l'anteprima (mai in chat né nel repository): database Neon di staging (`DATABASE_URL`), `BETTER_AUTH_SECRET`, Stripe in modalità test (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`), Resend (`RESEND_API_KEY` e dominio verificato), HubSpot di prova (`HUBSPOT_ACCESS_TOKEN`), Vercel Blob (`BLOB_READ_WRITE_TOKEN`). Senza queste le prove e2e di pagamento, email e CRM restano «non provate».
2. **Merge della PR 35 e rilascio in produzione.** Solo con il tuo via libera esplicito, dopo il collaudo sull'anteprima. `PROEMIOS_PRODUCTION_READY=1` va acceso solo in quel momento.
3. **Dominio proemios.studio e DNS** (anche `autori.proemios.io`, `app.proemios.studio`): sono proposte da verificare; nessun record DNS è stato toccato.
4. **Listini**: nessun prezzo è cambiato. I piani B2B (99 / 249 / 499 / 999 € al mese) restano configurabili ma non pubblicati né attivi finché non li approvi; i prezzi delle consulenze restano nascosti finché `consultation-catalog` non è approvato.
5. **Revisione legale** dei testi in bozza in `docs/` (condizioni, privacy, consensi) prima della pubblicazione.
6. **Account dello staff** (Valerio, Alberto, Edgar, Nikita, Ilaria, Philippe, Mon, Jonathan, editor): da creare con inviti dall'area team quando l'ambiente di prova è pronto; nessun account reale creato.
7. **Servizi a pagamento** proposti ma non attivati: Cloudflare Zero Trust, Sentry, Bitwarden per il team. Servono la tua scelta e il budget.
8. **Strumenti MCP, campagne, abbonamenti**: restano spenti (`MCP_ENABLED`, nessun invio a contatti reali) finché non decidi.
9. ~~Vitest 5~~: risolto con Vitest 4.1.12 (Prompt 02), nessun avviso rimasto.
10. **Contratti (Prompt 06B)**: dati legali completi dell'entità venditrice, consulente legale per le bozze e per l'approvazione specifica delle clausole, scelta e costo di un'eventuale firma elettronica avanzata per i contratti personalizzati. Dettagli in `docs/ROADMAP_06B_CONTRATTI.md`.
