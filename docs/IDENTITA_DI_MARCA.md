# Identità di marca Proemios — Fase 2 (checkpoint del 16/12/2026)

Stato: **proposta in revisione**. Homepage e area autore sono già nella nuova identità; il resto della piattaforma eredita caratteri e colori ma conserva ancora composizioni vecchie, e verrà ridisegnato dopo la scelta del titolare.

## Idea

La matita rosso-blu dell'editor italiano: il **rosso** segna la correzione (e l'azione), il **blu** l'editing, il **blu notte** è la voce autorevole della casa editrice, l'**avorio** è la carta. Il riferimento è la scuola modernista italiana (campi di colore pieni, geometria, cultura e tecnica insieme), non il mockup allegato, usato solo per la tavolozza.

## Caratteri (licenza OFL, ospitati in `public/fonts/brand/`)

- **Bodoni Moda** («Editorial»): titoli. Bodoni è nato a Parma; asse ottico 6–96.
- **Schibsted Grotesk** («Interface»): testo e interfaccia, nato per un editore di giornali.

## Colori (`app/design-system.css`, token `--pm-*`)

| Token | Valore | Uso | Contrasto |
|---|---|---|---|
| notte | #0E1A30 | testata, campi scuri | — |
| inchiostro | #1B2233 | testo | 13,9 su avorio |
| avorio / carta | #F4EFE6 / #FBF8F2 | fondi | — |
| rosso | #C4492D | pulsanti principali (testo bianco) | 4,8 |
| rosso testo | #B13F25 | link e segni rossi | 5,1 su avorio |
| blu | #2547A6 | link, editing | 7,3 su avorio |
| nebbia | #A9B3C6 | testo secondario su notte | 8,2 |

## Logo: tre proposte (`public/brand/proposte/`, tavola `docs/design-fase-2/00-tre-loghi.jpg`)

- **A · Tipografico**: «Proemios» in Bodoni con il puntino della i rosso; compatto «P.».
- **B · Monogramma** (in prova sul sito): una P costruita come il segno di paragrafo ¶, con la pancia rossa. Ogni versione: estesa, compatta, monocromatica, negativa, favicon.
- **C · Contemporaneo**: il segno di bozza «nuovo capoverso» in blu con un quadrato rosso, nome in grotesk minuscolo.

Nessuno usa libri aperti, piume, penne o scintille.

## Regole

- Niente sovratitoli in maiuscolo, corsivi colorati, numerazioni decorative, gradienti, foto di repertorio o libri inventati.
- Il testo dimostrativo della homepage è dichiarato come tale; le misure di Calamo sono calcolate davvero da `lib/local-stats.ts`.
- Un solo movimento d'autore (comparsa del monogramma all'apertura), disattivato con «riduci movimento».
- Pressione dei pulsanti `scale(0.98)`, hover solo su dispositivi con puntatore.

## Correzioni dell'audit

- P0-1 titolo invisibile nella chiusura: risolto (titolo avorio su notte).
- P0-2 area autore su telefono senza menu: risolto con barra e pulsante «Menu» (`aria-expanded`, chiusura con Esc o tocco fuori).
- P0-3 guide fuori schermo a 768 px: risolto con griglia automatica.

## Scritto · verificato · attivo

- **Scritto**: `app/design-system.css`, `app/home.css`, `app/area-autore.css`, `components/home/*`, `components/author/real-workspace.tsx`, `components/editorial/brand.tsx`, `lib/brand-mark.ts`, icona e immagine Open Graph.
- **Verificato in locale**: typecheck, 326 test, build; screenshot a 1440 e 390 px in `docs/design-fase-2/`; nessuno scorrimento orizzontale a 390 e 768 px; menu dell'area autore aperto e chiuso con Playwright.
- **Attivo**: solo nell'anteprima della PR 35. Nessun rilascio in produzione.
