# Fase 4 — Direzione artistica: tre varianti della homepage

Stato: **proposta da scegliere**. Nessuna pagina del sito è cambiata: la homepage pubblica (`/`) è identica a prima. Le varianti esistono solo in anteprima.

## Dove si vedono

| Pagina | Contenuto |
|---|---|
| `/varianti` | indice, evoluzione del logo (E1, E2, E3), fonti delle immagini |
| `/varianti/a` | **A · Dark Editorial**: blu notte, corallo, avorio; filetti sottili e angoli vivi |
| `/varianti/b` | **B · Literary Studio**: verde bosco, petrolio, pergamena, salvia; accenti terracotta e ocra, grana della carta |
| `/varianti/c` | **C · Contemporary Editorial**: blu notte, prugna, corallo, lilla, pesca, avorio; pannelli arrotondati come nelle dashboard |

Le tre pagine usano **la stessa homepage** (`components/home/home-page.tsx` con `variante="a" | "b" | "c"`): stessi testi, stesse CTA, stesso ordine delle sezioni, stesso preventivatore e stessa analisi. Cambiano superfici, materiali, fotografie e accenti (`app/varianti/varianti.css`, regole limitate a `.hp[data-variante]`).

Le pagine `/varianti/*` hanno `noindex` e rispondono 404 quando `VERCEL_ENV=production`: non arrivano mai sul sito pubblicato.

## Cosa cambia rispetto alla homepage attuale

- **Apertura scura in tutte e tre**, con il libro **fotografato** (volume rilegato in tela corallo, `public/images/editorial-hero.webp`) al posto del libro disegnato in CSS. Il volume esce dal pannello; le sei fasi, la pausa e il clic sul libro che apre il preventivo restano quelli di oggi.
- **Sezioni alternate** scure, chiare e colorate, mai un solo fondo: carta con grana per correzione e servizi, tre fasce di colore per i percorsi, prugna per Kalamos, notte (A), petrolio (B) o corallo (C) per il preventivo, petrolio o verde bosco per il metodo, chiaro con foto per le consulenze, carta e inchiostro per le domande, notte o prugna per la chiusura.
- **Impaginazione editoriale asimmetrica**: titolo e foto da una parte, contenuto dall'altra; la tabella di Kalamos si sovrappone alla foto del pennino; la foto dei caratteri resta ferma mentre scorre il catalogo; numero di sezione come un folio (romano in B).
- **Fotografie vere** al posto delle forme: bozza corretta a mano da Balzac, pennino, caratteri mobili, schermata reale dell'area autore.

## Immagini

Vedi [FONTI_IMMAGINI.md](FONTI_IMMAGINI.md). Nessuna foto di persone presentate come membri del team; nessun cliente o progetto inventato; la schermata dell'area autore mostra un progetto di prova dichiarato come tale.

**Consiglio**: prima del lancio sostituire le due immagini illustrative dell'archivio (il volume rilegato e la scrivania con le bozze) con fotografie vere del vostro lavoro: bozze annotate, il tavolo, libri consegnati.

## Evoluzione del logo

Il logo attuale (monogramma P costruito come il segno di paragrafo ¶) resta in uso. Tre evoluzioni dello stesso segno, tutte leggibili a 16 px:

- **E1 · Monogramma affinato**: l'asta sottile sale oltre la traversa, come nel ¶ a stampa; l'occhiello si stringe.
- **E2 · Marca editoriale**: sigillo da colophon con «PROEMIOS · STUDIO EDITORIALE» in giro; per retro dei libri, dorso, documenti e consegne. Accompagna il logo, non lo sostituisce.
- **E3 · Il segnalibro**: l'occhiello corallo continua nel nastro che scende sotto la riga, come nei volumi rilegati.

## Riferimenti storici

- `proemios-editoriale.kalamos-stud-3258.chatgpt.site`: **non accessibile** (richiede l'accesso, risposta 401). Non ne è stato ricostruito il contenuto.
- `proemios-fgpplis70-…vercel.app`: è la PR 9 («identità editoriale corallo e avorio», commit `3a2f643`), resa in locale. Da lì vengono il libro fotografato dell'apertura, le fasce colorate dei percorsi e la sezione scura della piattaforma. La schermata di dashboard di quella versione è esclusa perché conteneva dati inventati.

## Stato

| | |
|---|---|
| Scritto nel codice | `app/varianti/layout.tsx`, `app/varianti/page.tsx`, `app/varianti/[v]/page.tsx`, `app/varianti/varianti.css`, `components/home/varianti-foto.ts`, prop `variante` di `HomePage` e `foto` di `HeroStudio`, `public/images/fase4/` |
| Verificato | typecheck; vitest 326/326 (compreso `tests/home-acceptance.test.ts`: niente prezzi nella homepage, niente rotazioni in `app/home.css`); build; axe senza violazioni su `/varianti`, `/varianti/a`, `/varianti/b`, `/varianti/c` e `/` a 1440 e 390 px; controllo visivo a 1440 e 390 px |
| Attivo in produzione | no: le varianti sono solo in anteprima e la homepage pubblica non cambia finché non viene scelta una variante |

## Schermate

1. `01-variante-a-apertura.jpg`, `02-variante-b-apertura.jpg`, `03-variante-c-apertura.jpg`: apertura a 1440 px
2. `04`–`06`: pagina intera a 1440 px (ridotta)
3. `07`–`09`: pagina intera su telefono (390 px)
4. `10-logo-e-fonti.jpg`: indice, logo e fonti
