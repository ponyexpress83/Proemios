# Identità di marca Proemios — Fase 2 (16/12/2026) e Fase 3 (17/12/2026)

> La **Fase 3** (sezione in fondo) aggiorna la tavolozza: corallo, avorio, blu notte e prugna con tinte lilla, salvia e pesca. La tabella «Colori» qui sotto descrive la Fase 2 e resta come storico.

Stato: **logo B (monogramma) scelto dal titolare il 16/12/2026**. L'identità è estesa a sito pubblico, preventivatore, analisi, accesso, area autore, area team e cabina di regia, ed email transazionali. Attiva solo nell'anteprima della PR 35.

File ufficiali del logo: `public/brand/proemios-{esteso,compatto,mono,negativo}.svg` (le tre proposte restano in `public/brand/proposte/` come archivio).

## Idea

La matita rosso-blu dell'editor italiano: il **rosso** segna la correzione (e l'azione), il **blu** l'editing, il **blu notte** è la voce autorevole della casa editrice, l'**avorio** è la carta. Il riferimento è la scuola modernista italiana (campi di colore pieni, geometria, cultura e tecnica insieme), non il mockup allegato, usato solo per la tavolozza.

## Caratteri (licenza OFL, ospitati in `public/fonts/brand/`)

Dal 20 dicembre 2026 (master prompt, approvato dal titolare; confronto in `docs/audit-master/tipografia-confronto.jpg`):

- **Source Serif 4** («Editorial»): titoli, testo editoriale, citazioni. Asse ottico, quindi regge sia i titoli grandi sia i corpi piccoli.
- **Manrope** («Interface»): interfaccia, menu, pulsanti, preventivatore, dashboard.
- **Bodoni Moda** («Marchio»): solo il logotipo e i titoli molto grandi della homepage (`.ar-display`). Bodoni è nato a Parma.
- Corsivo solo su una parola evidenziata o nelle citazioni, mai su un titolo funzionale intero (`.inner-hero h1 em` è diritto, solo colorato).
- Le email usano caratteri di sistema (Georgia per i titoli): i programmi di posta non caricano i font del sito.

Prima: Bodoni Moda per i titoli e Schibsted Grotesk per il testo; il Bodoni aveva aste troppo sottili ai corpi medi e piccoli.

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
- Il testo dimostrativo della homepage è dichiarato come tale; le misure di Kalamos sono calcolate davvero da `lib/local-stats.ts`.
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

## Fase 3 — «Elevare, non riprogettare» (17/12/2026)

Base approvata: la versione della Fase 2 (commit `45938bf`, copia di confronto in `docs/design-fase-3/01-home-prima.jpg`). Testi, struttura della homepage, servizi, navigazione, pulsanti, preventivatore, area autore e funzioni della piattaforma **non sono cambiati**. Nel markup sono stati aggiunti solo l'involucro del libro nell'apertura e gli attributi `data-famiglia` (servizi) e `data-area` (aree della piattaforma).

### Tavolozza (`app/design-system.css`, token `--pm-*`; Tailwind in `app/globals.css`)

| Ruolo | Token | Valore | Contrasto verificato |
|---|---|---|---|
| Primario, azione | rosso / corallo | #F16650 | testo blu notte 5,54 (il bianco darebbe 3,11: non usato) |
| Corallo come testo su chiaro | rosso-testo | #B93D27 | 5,27 su avorio |
| Corallo su scuro, hover | rosso-hover | #F58A76 | 7,2 su notte · 6,09 su prugna |
| Autorità, campi scuri | notte | #131936 (+ #1C2348, #2B3462) | — |
| Testo | inchiostro | #1A1F3A | — |
| Fondo, carta | avorio / carta | #FAF8F5 / #FFFDFA (+ #F2EDE6) | — |
| Secondario profondo | prugna | #382138 | nebbia-prugna #C9C0D6 su prugna 8,31 |
| Link, editing | blu | #2F45A8 | — |
| Testo secondario | grigio / nebbia | #545872 / #B5BAD3 | 6,57 su avorio · 8,96 su notte |
| Tinta: scrittura, in corso | lilla | #E3DAF2 (testo #5B3F86) | 6,2 |
| Tinta: pubblicazione, pagato | salvia | #DCE8D5 (testo #2F5A3A) | 6,3 |
| Tinta: forma del libro, in attesa | pesca | #F5DCCD (testo #8A4A2E) | 5,2 |

Tavola: `docs/design-fase-3/00-tavolozza.png`.

### Dove vive ciascun colore

- **Homepage**: apertura avorio con il manoscritto che diventa libro (copertina corallo con il monogramma, blocco di pagine); Kalamos su prugna; catalogo con il punto di famiglia; preventivo su corallo con testo blu notte; metodo su pesca tenue; consulenze su lilla tenue; chiusura blu notte. Sezioni vicine non hanno mai lo stesso fondo.
- **Famiglie di servizi**: testo (correzione di bozze, editing, ghostwriting) = lilla · forma (impaginazione, copertina) = pesca · uscita (pubblicazione, promozione) = salvia. Valgono nel catalogo della homepage e nella pagina Servizi.
- **Aree della piattaforma** (`data-area` in `components/platform/workspace.tsx`): direzione corallo, commerciale pesca, operativa salvia, editoriale lilla, affiliati prugna rosata. Il colore segna solo la voce attiva, il filetto della testata e il bordo delle schede. Le tabelle e i dati non cambiano: le dashboard restano strumenti di lavoro.
- **Stati**: salvia per pronto, pagato e approvato; pesca per in attesa e stima; lilla per informativo; corallo scuro su rosa per scaduto o da guardare.
- **Area autore**: schede di riepilogo con il filetto di colore, progetto in evidenza su prugna (visibile solo quando l'autore ha un progetto) e barra di avanzamento corallo.
- **Marchio, icona, Open Graph, email, SVG in `public/brand/`**: solo i colori sono aggiornati. **La geometria del logo B non è cambiata**: non c'è ancora una proposta di evoluzione separata.

### Cosa è stato ripreso dalle versioni di ottobre 2026 (dalla storia git)

- Il corallo con testo blu notte e la prugna (PR 9, commit `3a2f643`, `app/editorial.css`).
- Le tinte pastello di stato (PR 15, branch `codex/proemios-production-20261008`), riportate sui nuovi valori.
- Il libro come racconto «dal manoscritto al libro» (apertura animata `e459956`), rifatto in CSS senza inclinazioni né rotazioni.
- **Non ripreso**: la barra laterale verde-ardesia della PR 15, il libro 3D con prospettiva e le foto di repertorio.
- **Non accessibili**: i tre indirizzi esterni (una pagina chatgpt.site e due anteprime vercel.app) sono stati bloccati dalla rete di questa sessione. Il loro contenuto non è stato ricostruito né immaginato: è stato usato solo ciò che esiste nella storia del repository.

### Note dai documenti Manus

Sono arrivati solo documenti (architettura, identità «L'apertura», README), non codice né testi del sito. Ripreso: verifica di accessibilità con axe, cifre tabellari, il rosso usato come segno e non come decorazione. Non ripreso senza autorizzazione: indicazioni su Klarna e prezzi in dollari, che sono politica commerciale, e la versione inglese, troppo ampia per questo intervento. Per riusare testi o configurazione di Manus serve l'esportazione del codice o del repository.

### Scritto · verificato · attivo (Fase 3)

- **Scritto**: `app/design-system.css`, `app/globals.css`, `app/home.css`, `app/identita.css`, `app/area-autore.css`, `components/home/home-page.tsx`, `components/platform/workspace.tsx`, `components/ui/bottone.tsx` e i componenti con il corallo su blu notte, oltre a icona, Open Graph, `lib/email.ts` e `public/brand/*.svg`.
- **Verificato in locale**: typecheck, lint e 326 test; axe WCAG 2 A/AA senza violazioni su 9 pagine (homepage a 1440 e 390 px, servizi, preventivo, analisi, come funziona, contatti, area autore e area team). Screenshot prima e dopo sono in `docs/design-fase-3/` (01–08).
- **Attivo**: solo nell'anteprima della PR 35, se Vercel la genera. Nessun rilascio in produzione.

## Fase 3b — Ripristino dei mockup di ottobre (17/12/2026)

Richiesta del titolare: restaurare i tre mockup di ottobre 2026 (apertura «Un libro prende forma», area autore con colonna corallo, dashboard) senza «la riga rosa sopra», e prendere il meglio dei materiali Manus.

### Cosa cambia

- **Apertura della homepage** (`components/home/hero-studio.tsx`): torna il pannello blu notte «Un libro prende forma» con le sei fasi (Manoscritto → Pubblicazione), icona, titolo, dettaglio e risultato di ogni fase, Pausa/Riproduci, e il libro corallo cliccabile «Clicca il libro · Il tuo preventivo comincia qui» che apre l'assistente al preventivo già esistente. Testi e fasi vengono dalla storia git (commit `16fe696`). Il titolo, il sottotitolo, le CTA e i tre fatti della testata restano quelli attuali. Avanzamento automatico ogni 6 secondi solo se visibile, non in pausa, senza puntatore sopra e senza «riduci movimento» (in quel caso il pulsante diventa «Avanti»).
- **Intestazione chiara** (`app/design-system.css`): carta avorio, logo e voci blu notte, pagina corrente sottolineata in corallo.
- **Area autore** (`app/area-autore.css`, `components/author/real-workspace.tsx`): colonna laterale corallo con testo blu notte e voce attiva su pillola bianca, schede bianche arrotondate, e il libro corallo nella scheda del progetto con **il titolo reale del progetto** (`Book` accetta ora `title`). Nessun dato inventato: senza progetto il libro non compare.
- **Area team** (`app/identita.css`): stessa colonna corallo; la voce attiva porta il colore dell'area (`data-area`) come filetto a sinistra; indicatori in griglia fluida.
- **Note a margine dai testi Manus** (`components/editorial/internal-pages.tsx`): blog, come funziona e chi siamo. Su richiesta del titolare («scegli tu i testi migliori») sono stati poi sostituiti i titoli di homepage, servizi, metodo e accesso del team, con una nota sulla pagina Editing e una frase sui contatti: scelte e motivi in `docs/design-fase-3/PROPOSTE_TESTI_MANUS.md`.

### Cosa non è stato ripreso

- **La «riga rosa»**: la fascia lilla «DEMO» e la testata lilla dei mockup non tornano. Resta solo la fascia «ANTEPRIMA», che è un avviso di sicurezza e sparisce in produzione con `PROEMIOS_PRODUCTION_READY=1`.
- I dati del terzo mockup (nomi, importi in dollari, copertine) sono illustrativi e non sono stati riprodotti: le dashboard mostrano solo dati reali.
- Le tariffe, Klarna e i dollari delle schermate Manus (politica commerciale, non approvata).
- Il logo non cambia.
- Il libro mantiene la leggera prospettiva già presente in `app/experience.css`; `app/home.css` resta senza rotazioni né inclinazioni (test A).

### Scritto · verificato · attivo (Fase 3b)

- **Scritto**: i file citati sopra, più `app/home.css` (testata avorio e pannello `hp-studio`) e `components/editorial/book.tsx`.
- **Verificato in locale**: typecheck, lint, 326 test; axe WCAG 2 A/AA senza violazioni su homepage (1440, 390), come funziona, chi siamo, servizi, preventivo, area autore (1440, 390) e area team. Immagini in `docs/design-fase-3/` (09–13).
- **Attivo**: solo nell'anteprima della PR 35. Nessun rilascio in produzione.
