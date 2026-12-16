# Audit dei fogli di stile (16/12/2026)

Stato: **analisi fatta sul codice e sugli stili calcolati nel browser** (Playwright, 360–1920 px). Nessun refactoring distruttivo prima del lancio.

## Cosa carica `app/layout.tsx`, in quest'ordine

| Foglio | Righe | Ambito | `!important` |
|---|---|---|---|
| `globals.css` | 173 | base Tailwind, reset, variabili storiche | 4 |
| `editorial.css` | 3.103 | sito pubblico (`.proemios-public`), prima versione | 14 |
| `experience.css` | 2.439 | sito pubblico, pagine interne e preventivatore | 2 |
| `refinements.css` | 1.173 | correzioni successive al sito pubblico | 2 |
| `platform.css` | 748 | cruscotti del team (nessuna regola `.proemios-public`) | 6 |
| `author-real.css` | 83 | area autore | 1 |
| `modern.css` | 436 | restyling di novembre, sito pubblico | 0 |
| `design-system.css` | 430 | **token** (`--ds-*`) e componenti condivisi del sito pubblico | 3 |
| `home.css` | 981 | solo homepage (`.hp`) | 6 |
| **Totale** | **9.566** | | |

## Problemi trovati

- Sui sei fogli del sito pubblico ci sono 1.184 selettori; **142 sono definiti in più fogli**. I casi più frequenti: `editorial` + `modern` (21), `editorial` + `experience` (21), `design-system` + `editorial` (16), tutti e tre `design-system` + `editorial` + `modern` (14).
- I titoli `.proemios-public h1/h2/h3` (e i loro `em`) sono definiti tre volte, in `editorial.css`, `modern.css` e `design-system.css`: vince l'ultimo per ordine di caricamento. Cambiare il carattere dei titoli in uno solo dei tre non ha effetto.
- `editorial.css` usa 14 `!important`, che bloccano le correzioni successive (esempio: il colore di `.slider-hint` andava cambiato lì, non nel foglio più recente).
- Le aree restano separate: `platform.css` e `author-real.css` non toccano il sito pubblico, e `home.css` agisce solo dentro `.hp`. Questa separazione va mantenuta.

## Cosa è stato fatto per il lancio

- Nessun nuovo foglio: le correzioni sono nel foglio che possiede la regola (contrasti in `editorial.css`, consulenze e WhatsApp in `design-system.css`, hero in `home.css`).
- I nuovi token (`--ds-display-xl`, `--ds-title`, `--ds-section`) stanno in `design-system.css`.
- La homepage non ha rotazioni, inclinazioni né `clip-path` decorativi (test in `tests/home-acceptance.test.ts`).

## Piano di consolidamento (dopo il lancio, un passo per PR, con screenshot prima e dopo)

1. Spostare tutta la tipografia dei titoli in `design-system.css` e togliere le copie da `editorial.css` e `modern.css`.
2. Fondere `modern.css` e `refinements.css` dentro `design-system.css` (token) ed `experience.css` (componenti), una sezione alla volta.
3. Sostituire i colori scritti a mano (`#f16650`, `#747587`…) con i token `--ds-*`.
4. Eliminare i `!important` di `editorial.css` man mano che le regole duplicate spariscono.
5. Obiettivo: cinque fogli (`globals`, `design-system`, `public`, `platform`, `home`), stesse pagine pixel per pixel. Ogni passo si verifica con gli screenshot 360–1920 px.
