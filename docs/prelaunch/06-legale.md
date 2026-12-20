# 06 · Conformità legale

Analisi di lavoro, non un parere legale. I testi in fondo sono **bozze da far rivedere a un legale**: non sono stati pubblicati.

## A posto

- Termini: venditore identificato (sede, P. IVA, REA, PEC), prezzi in euro, recesso di 14 giorni con richiesta espressa di avvio durante il recesso (art. 57 c. 3) e perdita del recesso solo a servizio interamente eseguito con consenso (art. 59 c. 1 lett. a), rimborso entro 14 giorni, foro del consumatore (art. 66-bis).
- Pulsante d'ordine: «Ordine con obbligo di pagare: … ora» (art. 51 c. 2), abilitato solo dopo le spunte su condizioni e scheda d'ordine; recesso esercitabile dall'area autore.
- Consensi nei moduli: separati per finalità e canale, mai preselezionati, registrati (F21 e test d'integrazione); nessun consenso generico obbligatorio per avere una risposta.
- Cookie: nessuna risorsa di terzi caricata prima del consenso. La CSP lo impone (solo `'self'`); GA4 si carica solo dopo «Accetto le statistiche» e il rifiuto costa un clic come l'accettazione.
- AI: informativa sull'analisi, estratto limitato a 8.000 parole, nessun riuso dichiarato, «solo lavorazione umana» rispettata nel progetto.

## Corretto

| ID | Sev. | Problema | Correzione |
|---|---|---|---|
| L1 | P0 | Il piè di pagina del sito nuovo mostrava solo «Un servizio di Smart Content S.r.l.s.»: mancavano sede, P. IVA, REA, capitale e PEC (art. 2250 c.c.; la P. IVA in homepage è richiesta dall'art. 35 DPR 633/72) | Dati da `config/legal.ts` in fondo a ogni pagina pubblica; `tests/footer-legal.test.ts` |
| L2 | P1 | Termini: «è competente in via esclusiva il foro di Foro di Grosseto» | «il Foro di Grosseto», come nelle condizioni versionate di `config/contract-terms.ts` |

## Aperto: serve la tua approvazione

| ID | Sev. | Problema |
|---|---|---|
| L3 | **P0** | L'informativa privacy (`RESPONSABILI_ESTERNI` in `config/legal.ts`, aggiornata al 5 agosto 2026) elenca Vercel, Neon, Stripe, Resend e Anthropic. Il codice manda dati personali anche a **HubSpot** (contatti, trattative, consensi), **Fatture in Cloud / TeamSystem** (dati di fatturazione) e, se attivato, **Google** (GA4). I clienti scrivono anche su **WhatsApp Business** (Meta) e la posta di `info@proemios.io` passa dal provider di posta (**Namecheap Private Email**, se il trasloco da Google Workspace è chiuso). Va aggiornata prima di attivare HubSpot e la fatturazione |
| L4 | P1 | Termini e condizioni versionate citano la piattaforma europea ODR, chiusa il 20 luglio 2025 (Reg. UE 2024/3228). Va tolta; in `config/contract-terms.ts` serve una nuova versione delle condizioni |
| L5 | P2 | `AGGIORNAMENTO_DOCUMENTI` è fermo al 5 agosto 2026: va spostato alla data in cui pubblichi L3 e L4 |
| L6 | P2 | Le pagine vecchie con fasce di prezzo e abbonamenti inesistenti (`/strumenti-ai`) sono un'offerta pubblica non coerente con quella reale (`05-seo.md`) |
| L7 | — | Prima del lancio: visura aggiornata (sede, PEC, amministratori) e revisione di privacy, termini e cookie da parte di un professionista, come già scritto in `config/legal.ts` |

## Bozza L3 · fornitori da aggiungere a `RESPONSABILI_ESTERNI` (DA FAR RIVEDERE A UN LEGALE)

```ts
{ nome: "HubSpot Ireland Ltd.", ruolo: "gestione dei contatti e delle trattative commerciali (CRM)", sede: "Irlanda / Stati Uniti" },
{ nome: "TeamSystem S.p.A. (Fatture in Cloud)", ruolo: "emissione e conservazione delle fatture elettroniche", sede: "Italia" },
{ nome: "Namecheap, Inc.", ruolo: "posta elettronica dell'indirizzo info@proemios.io", sede: "Stati Uniti" },
// Solo se attivi GA4:
{ nome: "Google Ireland Ltd.", ruolo: "statistiche di utilizzo del sito, solo con il tuo consenso", sede: "Irlanda / Stati Uniti" },
```

E nel paragrafo sui canali di contatto: «Se ci scrivi su WhatsApp, il messaggio passa dal servizio WhatsApp Business di WhatsApp Ireland Ltd., che ne è titolare autonomo per la parte che lo riguarda.» La società di ciascun fornitore va controllata sul contratto (DPA) che hai firmato con lui.

## Bozza L4 · paragrafo «Reclami» (DA FAR RIVEDERE A UN LEGALE)

Togliere la frase sulla piattaforma ODR. Al suo posto, se vuoi indicare un organismo di risoluzione alternativa (ADR), scegline uno a cui aderisci davvero; altrimenti basta: «Per un reclamo scrivi a info@proemios.io o alla PEC smartcontent@pec.it: ti rispondiamo entro 15 giorni lavorativi.» (Il termine di risposta è una proposta: decidilo tu.)
