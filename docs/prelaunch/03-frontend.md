# 03 · Frontend nel browser

## Dove

- **Anteprima Vercel `r39lf1ih6`: non collaudata.** È dietro la protezione di Vercel (rimanda a `vercel.com/login`) e la rete del collaudo non la raggiunge. Serve un accesso a Vercel nel browser o un link di condivisione (`?_vercel_share=…`), poi `COLLAUDO_URL=<link> node scripts/collaudo-sito.mjs`.
- **Build di produzione dello stesso commit, in locale**, con Postgres e posta di prova: tutto ciò che segue.

## Collaudo dei percorsi (`scripts/collaudo-sito.mjs`)

Prima e dopo le correzioni: **34 PASS · 0 FAIL · 0 BLOCKED · 2 NOT TESTED** (F35 pagamento, F36 HubSpot: servono i servizi reali).

## Crawler indipendente

Partito da `/`, ha seguito tutti i link interni: 71 URL, ciascuno a 375, 768, 1280 e 1440 px, con console, rete, scorrimento orizzontale, immagini, link sospetti, H1, metadata e axe (WCAG 2.1 AA).

| Controllo | Esito |
|---|---|
| Errori JavaScript e avvisi di idratazione | 0 |
| Richieste 4xx/5xx inattese | 0 (solo i 404 voluti e il 400 di `/preferenze` senza link, corretto) |
| Scorrimento orizzontale | 0 a tutte le larghezze |
| Immagini rotte o senza `alt` | 0 |
| Link `#`, a localhost o a `*.vercel.app` | 0 |
| H1 | uno per pagina |
| Testo segnaposto (lorem, TODO, «in attivazione», `undefined`, `NaN`) | 0 sulle pagine pubbliche |
| axe | 3 problemi: contrasto sui documenti legali (corretto), contrasto su `/strumenti-ai` e struttura di un elenco su `/dal-diario-al-libro` e `/libro-per-professionisti` (pagine vecchie, vedi `05-seo.md`) |

## Lighthouse (telefono simulato, build locale)

| Pagina | Prestazioni | Accessibilità | Buone pratiche | SEO* | LCP | CLS |
|---|---|---|---|---|---|---|
| `/` | 88–92 | 100 | 100 | 69 | 2,5 s | 0 |
| `/preventivo` | 96 | 100 | 100 | 66 | 1,3 s | 0,01 |
| `/servizi/editing` | 98 | 100 | 100 | 66 | 1,2 s | 0,002 |
| `/analisi-manoscritto` | 90 | 100 | 100 | 66 | 1,2 s | **0,159** |

\* SEO bassa solo per il `noindex` voluto fuori produzione.

## Corretto

| ID | Sev. | Problema | Prova |
|---|---|---|---|
| F1 | P1 | Numeri delle sezioni di privacy, termini e cookie illeggibili (contrasto 1,76:1) | axe: 0 violazioni dopo la correzione |
| F2 | P2 | `/preferenze` senza link firmato chiamava l'API e lasciava un 400 in console | crawler |

## Aperto

- P2 · CLS 0,159 su `/analisi-manoscritto` da telefono (arrivo del font), già noto.
- P3 · Homepage: circa 167 KB risparmiabili sulle immagini e 560 ms di CSS bloccante (5 fogli).
- Da fare a mano: lettore di schermo, telefono reale, un Safari.
