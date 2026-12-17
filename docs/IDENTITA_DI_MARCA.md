# Identità di marca Proemios — Fase 2 (16/12/2026)

Stato: **logo B (monogramma) scelto dal titolare il 16/12/2026**. L'identità è estesa a sito pubblico, preventivatore, analisi, accesso, area autore, area team e cabina di regia, ed email transazionali. Attiva solo nell'anteprima della PR 35.

File ufficiali del logo: `public/brand/proemios-{esteso,compatto,mono,negativo}.svg` (le tre proposte restano in `public/brand/proposte/` come archivio).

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

## Estensione a tutta la piattaforma

- `app/globals.css`: i token Tailwind storici (`carta`, `alloro`, `ottone`, `notte`…) puntano ai nuovi colori, quindi preventivatore, moduli, analisi e report cambiano senza toccare i componenti. L'utilità `apparato` non è più in maiuscolo spaziato.
- `app/identita.css` (caricato per ultimo): pagine interne, percorsi a righe, servizi, metodo, chiamata al preventivo in rosso, accesso, area team, CRM e cabina di regia nella colonna blu notte con il monogramma.
- Tolti i segni "generati" dell'audit: sovratitoli in maiuscolo (il componente `Eyebrow` non disegna più nulla), corsivi sistematici nei titoli, numerazioni decorative dei servizi, foto di repertorio (tavolo con caffè), finte copertine nei percorsi, finte dashboard nella pagina del metodo e in quella per agenzie. Al loro posto: la foto vera dell'area autore (account di prova, dichiarato) e testi già presenti sul sito.
- Pulsanti coerenti: «Calcola il tuo preventivo» porta sempre al preventivatore.
- Email: testata blu notte con il monogramma disegnato in celle di tabella (molti client non mostrano SVG), foglio carta, riepiloghi con filetti (`lib/email.ts`).

## Correzioni dell'audit

- P0-1 titolo invisibile nella chiusura: risolto (titolo avorio su notte).
- P0-2 area autore su telefono senza menu: risolto con barra e pulsante «Menu» (`aria-expanded`, chiusura con Esc o tocco fuori).
- P0-3 guide fuori schermo a 768 px: risolto con griglia automatica.

## Scritto · verificato · attivo

- **Scritto**: `app/globals.css`, `app/design-system.css`, `app/home.css`, `app/area-autore.css`, `app/identita.css`, `lib/email.ts`, `components/editorial/*`, `components/platform/workspace.tsx`, `components/home/*`, `components/author/real-workspace.tsx`, `components/editorial/brand.tsx`, `lib/brand-mark.ts`, icona e immagine Open Graph.
- **Verificato in locale**: typecheck, lint, 326 test, build; screenshot a 1440 e 390 px in `docs/design-fase-2/` (00–18); nessuno scorrimento orizzontale a 390 e 768 px su 18 pagine (pubbliche, area autore, area team, cabina di regia); menu dell'area autore aperto e chiuso con Playwright; anteprima dell'email generata da `impaginaEmail` (nessun invio).
- **Attivo**: solo nell'anteprima della PR 35. Nessun rilascio in produzione.
