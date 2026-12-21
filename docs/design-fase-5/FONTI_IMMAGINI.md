# Fonti delle immagini — fase 5

Ogni immagine nuova ha fonte, autore e licenza verificati sulla pagina del
file. Le immagini già in uso nelle fasi precedenti sono elencate in
[../design-fase-4/FONTI_IMMAGINI.md](../design-fase-4/FONTI_IMMAGINI.md).

| File | Cosa mostra | Autore | Fonte | Licenza | Lavorazione |
|---|---|---|---|---|---|
| `public/images/fase5/manoscritto-dettaglio.webp` | Dettaglio della bozza di *Eugénie Grandet* corretta a mano da Balzac (1833) | Honoré de Balzac | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Balzac_autograph_manuscript_of_the_novel_Eug%C3%A9nie_Grandet_-_1833.jpg) | Pubblico dominio | Ritaglio (da `public/images/fase4/manoscritto-balzac.webp`) |
| `public/images/fase5/pagina-impaginata.webp` | Un dizionario latino aperto, pagine su due colonne, taglio rosso | Dr. Marcus Gossler | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Latin_dictionary.jpg) | CC BY-SA 3.0 (anche GFDL) | Scontornata dallo sfondo. Opera derivata: resta sotto la stessa licenza CC BY-SA 3.0, con attribuzione nella pagina `/crediti` |
| `public/images/fase5/biblioteca.webp` | Gli archi della biblioteca di Görlitz (Oberlausitzische Bibliothek der Wissenschaften) | Ralf Roletschek | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:13-11-02-olb-by-RalfR-03.jpg) | CC BY 3.0 (anche FAL e GFDL) | Ricolorata in duotono blu notte e sabbia |
| `public/images/fase5/area-panoramica.webp`, `area-avanzamento.webp`, `area-messaggi.webp`, `area-approvazioni.webp` | L'area autore di Proemios | — | schermate della piattaforma in locale | — | Dati dimostrativi di un progetto di prova («La casa sul fiume», autrice e titolare di prova, messaggi marcati «[Messaggio di prova]»): nessun cliente vero |

Già in uso e riprese nella proposta D: `public/images/editorial-hero.webp`
(volume «La forma delle storie», immagine illustrativa dell'archivio del
progetto), `public/images/editor-desk.webp` (scrivania, illustrativa, non una
foto del team), `public/images/fase4/penna.webp` (Petar Milošević, CC BY-SA 4.0),
`public/images/fase4/caratteri-mobili.webp` (Willi Heidelbach, CC BY 2.5).

Scaricate e non usate: due fotografie di un atlante aperto di Dietmar Rabich
(CC BY-SA 4.0), non entrate nel repository.

## Attribuzioni sul sito (dal 21/12/2026)

Le didascalie tecniche non compaiono più nell'apertura né nella CTA finale. Ogni foto con licenza CC ha un collegamento discreto «Foto: autore, licenza» verso la pagina **Crediti e licenze** (`/crediti`, collegata dal piè di pagina), che riporta autore, titolo, fonte, licenza con collegamento, modifiche e, per CC BY-SA, l'obbligo di distribuire l'opera derivata con la stessa licenza. L'elenco vive in `lib/image-credits.ts`: un'immagine nuova con licenza si aggiunge lì, e la pagina e il collegamento la seguono.

Sulle pagine pubbliche oggi ci sono due foto con licenza (`pagina-impaginata`, `biblioteca`), verificate di nuovo su Commons il 21/12. Penna e caratteri mobili compaiono solo nelle varianti di prova (`/varianti`, 404 in produzione). Le altre immagini sono del progetto.
