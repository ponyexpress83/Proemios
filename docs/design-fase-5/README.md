# Fase 5 — «The Art of Publishing» (proposta D)

Dicembre 2026. Una nuova direzione artistica per la homepage, in prova su
`/varianti/d`. La homepage pubblica (`/`) **non cambia** finché la proposta
non viene approvata; nessuna altra pagina è toccata.

## Cosa è stato chiesto e cosa è stato fatto

| Richiesta | Nella proposta D |
|---|---|
| Hero cinematografica con un libro fotorealistico, al posto di manoscritto e copertina in HTML/CSS | Tre oggetti fotografici sullo stesso tavolo: le bozze di *Eugénie Grandet* corrette da Balzac, un libro impaginato aperto, il volume rilegato. A ogni fase del percorso («Un libro prende forma», sei fasi) si accende l'oggetto giusto e gli altri arretrano; luce calda che si sposta, profondità leggera al passaggio del mouse, e allo scorrimento il manoscritto arretra mentre il libro viene avanti. Restano il clic sul libro che apre l'assistente del preventivo, il pulsante Pausa/Avanti e la scelta manuale delle fasi |
| Segni dell'editor come firma | Sottolineatura a mano libera sotto «storia» e «il tuo», parentesi a margine accanto al foglio, cerchio e richiamo sulle bozze (fase Editing), spunta (fase Revisione). Tracciati una volta, quando entrano in vista |
| Correzione o editing su fogli realistici con annotazioni | Foglio di carta con margine rosso e note a margine scritte in corsivo; nella correzione di bozze la parola giusta è scritta **sopra la riga**, come sulle bozze di stampa. La correzione tocca solo errori oggettivi (tempo verbale, concordanza, accenti); ritmo e stile restano all'editing |
| Percorsi con immagini e identità di colore diverse | Tre ingressi con fotografia: bordeaux (Ho già scritto un libro), salvia (Voglio scrivere un libro), sabbia (Mi serve un solo servizio) |
| Servizi in griglia asimmetrica da rivista | Tavola scura «Dal testo al libro» con il libro aperto e indice numerato dei sette mestieri; al passaggio scende un segnalibro corallo |
| Calamo in un ambiente scuro con anteprima autentica | Fondo inchiostro e prugna; la finestra dello strumento mostra il paragrafo dimostrativo e le misure calcolate dallo stesso motore di Calamo (`lib/local-stats.ts`) |
| Anteprima interattiva del configuratore | Quattro scelte vere del preventivatore (tipo di libro, stato del testo, lunghezza, tempi) che si portano dietro nel link a `/preventivo` (`tipo`, `stato`, `parole`, `tempi`, letti da `quotePrefill`). **Nessun prezzo** nel browser: la stima la calcola il server nel preventivatore |
| Metodo con dimostrazione concreta | Area autore esplorabile: Panoramica, Avanzamento, Messaggi, Approvazioni. Schermate reali della piattaforma con i dati dimostrativi di un progetto di prova («La casa sul fiume», autrice di prova), dichiarati in didascalia |
| Consulenze più eleganti e umane | Elenco editoriale su salvia, senza schede, con la fotografia della scrivania (dichiarata illustrativa). Nessun importo finché il catalogo non è pubblicato |
| FAQ sobria | Carta e inchiostro, domande in serif, «+» e «−» al posto delle frecce ruotate |
| CTA finale emozionale su blu notte | La biblioteca di Görlitz in duotono blu notte e sabbia |
| Tavolozza | Blu notte #131936, inchiostro #202331, corallo #F16650, bordeaux #692F40, carta #F8F5EF, salvia #B9C9BA, sabbia #E5D6C1, prugna #382138; il corallo resta il colore dell'azione e dei segni dell'editor |

Testi, ordine delle sezioni, percorsi commerciali e collegamenti sono gli stessi
della homepage attuale: i testi stanno in un solo file
(`components/home/home-copy.ts`) usato da entrambe, così l'anteprima non può
divergere da quanto approvato. Le aggiunte sono solo etichette di servizio
(numeri di sezione, «Il preventivatore, in breve», le didascalie delle fonti e
dei dati di prova, una frase che ricorda la differenza fra correzione ed editing).

### Sulla versione indicata come riferimento

L'anteprima citata nell'analisi (deployment `3lerkci31`) corrisponde al commit
`12346d3` del 15 dicembre 2026 («Vercel: funzioni a Francoforte»), cioè una
versione precedente di questo stesso ramo, prima delle fasi 2, 3 e 4 e dei
titoli scelti in seguito. Per questo la proposta D tiene i testi e l'ordine
**attuali**, non quelli di quella versione (per esempio «Da dove parti?» e non
«Tre ingressi, un percorso su misura»).

## Cosa non c'è, e perché

- **Portfolio, prima/dopo di progetti veri, recensioni, foto del team:** non
  ci sono materiali reali e autorizzati nel repository, e non si inventano. La
  struttura è pronta per accoglierli; servono:
  1. copertine e pagine impaginate di libri pubblicati, con l'autorizzazione
     scritta degli autori;
  2. un estratto prima/dopo di un testo lavorato, autorizzato dall'autore;
  3. recensioni verificabili (con nome e consenso, o da una piattaforma);
  4. ritratti dei professionisti del team, con il loro consenso.
- **Volti generati:** nessuno. La scrivania delle consulenze è un'immagine
  illustrativa dell'archivio del progetto e lo dice in didascalia.
- **Il volume corallo «La forma delle storie»** è un'immagine illustrativa
  dell'archivio del progetto, non un libro pubblicato: lo dichiara la
  didascalia della scena.

## Accessibilità, movimento, prestazioni

- «Riduci movimento»: niente avanzamento automatico, niente profondità al
  mouse, niente animazioni allo scorrimento; i segni compaiono già tracciati.
- La profondità segue solo il mouse (mai il tocco); gli effetti allo
  scorrimento usano `animation-timeline` dove il browser lo supporta e
  altrimenti restano fermi.
- Nessuna rotazione né inclinazione decorativa.
- Le fotografie passano da `next/image` (formati e misure per schermo); le
  nuove immagini pesano 1,2 MB in tutto come originali.
- Schede (confronto, area autore) navigabili con le frecce; pulsanti del
  configuratore con `aria-pressed`; riepilogo annunciato con `aria-live`.

## Correzione nell'area autore

Durante la preparazione delle schermate è emerso un difetto reale: nella
scheda «Consegne da approvare» i pulsanti Approva / Chiedi una revisione
uscivano dalla colonna stretta e il titolo «Attività» toccava il contenuto
sopra. Corretto in `app/author-real.css` (i pulsanti vanno a capo, spazio sopra
i titoli successivi). Vale per l'area autore vera, non solo per l'anteprima.

## File

| Cosa | Dove |
|---|---|
| Composizione della proposta D | `components/home/arte.tsx` |
| Parti interattive (anteprima del preventivatore, area autore esplorabile) | `components/home/arte-client.tsx` |
| Scena fotografica e segni dell'editor (prop `scena`) | `components/home/hero-studio.tsx` |
| Correzione sopra la riga (`.hp-rb__fix`, invisibile nella homepage pubblica) | `components/home/rosso-blu.tsx` |
| Testi condivisi con la homepage pubblica | `components/home/home-copy.ts` |
| Stile (solo `.hp-arte`) | `app/varianti/arte.css`, importato da `app/varianti/layout.tsx` |
| Immagini | `public/images/fase5/`, fonti in [FONTI_IMMAGINI.md](FONTI_IMMAGINI.md) |
| Pagina | `/varianti/d` (indice in `/varianti`); `noindex`, 404 in produzione |

## Confronto

- `01-confronto-apertura-1440.jpg`, `02-confronto-apertura-390.jpg`: apertura attuale e proposta D.
- `03-confronto-pagina-intera-1440.jpg`, `04-confronto-pagina-intera-390.jpg`: pagina intera.
- `05-scena-fasi.jpg`: la scena nelle fasi Editing, Revisione, Impaginazione, Copertina.
- `06-area-autore-esplorabile.jpg`, `07-preventivo-anteprima.jpg`, `08-correzione-o-editing.jpg`, `09-mestieri-rivista.jpg`.

## Stato

- **Scritto nel codice:** proposta D su `/varianti/d`, testi condivisi, scena
  fotografica, segni dell'editor, anteprima del preventivatore, area autore
  esplorabile, correzione dell'area autore.
- **Verificato in locale:** typecheck, lint dei file toccati, 326 test su 326
  (compreso il collaudo della homepage pubblica), axe senza violazioni su
  `/varianti/d` a 1440, 820 e 390 px e su `/`; nessun importo nell'HTML della
  pagina; il link del configuratore porta a `/preventivo` con le scelte;
  schede e frecce da tastiera; profondità al mouse; nessun errore in console.
- **Attivo in produzione:** no. La homepage pubblica resta quella attuale
  finché la proposta non viene approvata; il logo (E1/E2/E3 della fase 4,
  anche come favicon) è ancora da scegliere.
