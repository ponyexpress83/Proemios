# Vault, Kalamos e flusso dei manoscritti: modello delle minacce (Prompt 04)

Stato al 21 dicembre 2026. Distinguiamo sempre:
- **scritto** nel codice;
- **verificato** in test o nel browser locale;
- **attivo** in produzione.

Niente di questo documento è attivo in produzione per i manoscritti reali: il gate P0 resta chiuso.

## Flusso dei dati

```
Kalamos gratuito  ── testo nel browser ──► statistiche nel browser ──► (facoltativo) solo i numeri ──► /api/contatto ──► lead
Analisi AI        ── upload autenticato ─► controlli file ─► Blob privato (projects/<id>/<uuid>) ─► estratto ≤ 8.000 parole ─► Anthropic (solo con chiave e regole approvate)
Progetto          ── upload autenticato ─► controlli file ─► Blob privato ─► download solo via /api/platform (permesso sul progetto)
CRM e email       ── solo stato, ID e dati commerciali; mai testo, estratti o file
```

Per fornitori, finalità e basi giuridiche: `docs/PRIVACY_DATA_MAP.md`. Per la conservazione: `docs/DATA_RETENTION_POLICY.md`.

## Minacce e controlli

| Minaccia | Controllo | Prova | Resta |
|---|---|---|---|
| URL pubblico di un file | Blob in modalità `private`, chiave `projects/<progetto>/<uuid>` senza nome originale, download solo tramite `fileDownload` | `lib/platform/storage.ts`, `lib/platform/projects.ts`; download non autorizzati rifiutati in `tests/platform.integration.test.ts` («rejects forbidden formats, author deliveries and unauthorized downloads») | — |
| IDOR (cambio dell'ID nell'URL) | `projectAccess(actor, progetto, "file.read")` a ogni download; autore solo sul proprio, staff solo sull'assegnato | test d'integrazione citati sopra; `tests/rbac-team.test.ts` | — |
| Risposta riservata salvata in cache | `Cache-Control: private, no-store` sulle API e sui file; `CSP: sandbox` sul download | `lib/platform/http.ts`, `tests/security-headers.test.ts` | — |
| File malevolo o con contenuti attivi | allowlist di estensioni, controllo della struttura, macro e script rifiutati sempre, limite di dimensione, antivirus esterno se configurato | `lib/platform/file-safety.ts`, `tests/file-safety.test.ts` | **Nessun antivirus collegato.** Senza antivirus DOCX e PDF passano solo con `UPLOAD_ALLOW_INSPECTED=1`, che resta spento |
| Manomissione o perdita dell'originale | SHA-256 a ogni caricamento, versioni con `previousId`, originale mai sovrascritto | `projects.ts` (righe dell'hash); Document Studio conserva l'originale (`tests/studio.integration.test.ts`) | L'hash prova l'integrità, non la paternità |
| Testo di Kalamos verso la rete o la memoria del browser | calcolo nel browser; il report via email manda solo 8 numeri; nessun salvataggio in localStorage, sessionStorage o IndexedDB | **`scripts/verifica-kalamos-rete.mjs`**: testo con sentinella, file con nome-sentinella, invio del report. 45 richieste, 0 con la sentinella, memoria pulita. Nessuna traccia in email di prova, log del server e dump completo del database locale | Verificato in locale; **da ripetere sull'anteprima** con analytics accesi, dopo il consenso |
| Testo nei log | i log degli errori registrano solo nome e ID dell'errore in produzione | `lib/platform/http.ts` | Log di Vercel non ancora ispezionati sull'anteprima |
| Testo o estratti nel CRM, nelle email o negli analytics | il CRM riceve solo lo stato calcolato; le email hanno testi fissi; negli eventi niente dati personali | `tests/hubspot-sync.test.ts`, regole AGENTS.md | — |
| Collaboratore non assegnato o fuori dal SEE | permessi «assegnato»; nessun privilegio automatico | ADR 003 | Servono DPA, istruzioni e valutazione dei trasferimenti (Vietnam, Bangladesh) prima di qualunque accesso |
| Link condiviso divulgato | link di proposta con token cifrato, scadenza, revoca e conteggio delle visite; nessun file nei link | `crm_share_links`, `tests/crm.integration.test.ts` | Una copia già scaricata non si può revocare: va detto nel contratto |
| Allegati in email, WhatsApp o HubSpot | le email notificano e rimandano all'area riservata; il PDF del contratto è l'unico allegato (non contiene il manoscritto) | `lib/platform/contracts.ts` | — |

## Cosa manca prima dei manoscritti reali (P0)

1. Antivirus esterno con dati nel SEE, scelto e collegato: decisione e costo del titolare.
2. Ripetere `scripts/verifica-kalamos-rete.mjs` sull'anteprima, con il consenso agli analytics dato e negato.
3. Backup del database e dello storage separati, con una prova di ripristino sintetico. Neon e Vercel Blob hanno funzioni proprie, da configurare e provare con le chiavi di staging.
4. DPA e regioni dei fornitori (Vercel, Neon, Anthropic, Resend, HubSpot), da verificare sui contratti reali, non sulle pagine di marketing.
5. Conservazione (proposta del Prompt 04, da approvare, non attiva):

| Dato | Proposta |
|---|---|
| Testo di Kalamos | nessuna conservazione |
| Preventivo non accettato | 30 giorni |
| Progetto attivo | per il tempo necessario |
| Progetto concluso | 180 giorni |
| Blocco legale | solo motivato |
| Documenti fiscali | secondo gli obblighi di legge |

Oggi la regola `retention-rules` è spenta e gli autori conservano i file del progetto concluso.
6. Testi legali (informativa, condizioni di caricamento, riservatezza): restano bozze in `docs/` fino alla revisione legale (Prompt 06B).
