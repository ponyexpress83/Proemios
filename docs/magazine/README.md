# Magazine Proemios (`proemios.io/blog`)

Stato al 21 dicembre 2026. Distinguo tre livelli:
- **scritto**: nel codice;
- **verificato**: nei test e nel browser in locale;
- **attivo**: in produzione. Nessuna pubblicazione nuova; la produzione non è stata toccata.

## Un solo sistema di contenuti

Prima del Prompt 10 c'erano due sistemi:
- **3 guide pubblicate**, scritte nel codice (`lib/editorial-content.ts`, `articles`);
- **12 tracce MDX** non pubblicate in `content/blog/`.

Una traccia aveva lo stesso indirizzo di una guida pubblicata: `editing-o-correzione-bozze`.

Ora il sistema è uno solo: i file `content/blog/*.mdx`, letti da `lib/blog.ts`. Li usano:
- l'elenco `/blog` e la pagina della guida;
- la homepage (sezione «Guide per chi scrive»);
- la sitemap;
- `llms.txt`;
- lo strumento MCP `publishedGuides`.

| Campo del frontmatter | Uso |
|---|---|
| `stato` | `bozza`, `revisione` o `pubblicato`. Solo un `pubblicato` con `dataPubblicazione` diventa pagina |
| `dataPubblicazione`, `aggiornato` | date reali (AAAA-MM-GG). Vanno nella pagina, nella sitemap (`lastModified`) e nei dati strutturati (`datePublished`, `dateModified`) |
| `autore`, `revisore` | chi ha scritto e chi ha approvato |
| `categoria` | filtro dell'elenco e guide correlate |
| `servizioCollegato` | link al servizio (`/servizi/<slug>`) in fondo alla guida |

Comportamento:
- **Bozze e revisioni:** non generano pagine (404, anche in anteprima: `dynamicParams = false`) e non entrano nella sitemap né negli strumenti.
- **Minuti di lettura:** calcolati dal testo reale, a 200 parole al minuto, senza i commenti di lavoro.
- **Elenco `/blog`:** ricerca nel titolo e nella descrizione, filtro per categoria, conteggio annunciato agli screen reader, paginazione da 9 (compare oltre le 9 guide).
- **Pagina della guida:** date, minuti, link al servizio, fino a tre guide correlate (prima la stessa categoria), dati strutturati `Article` e `BreadcrumbList`.

Verificato:
- `tests/blog.test.ts`: ogni file è letto, gli slug sono unici, si pubblicano solo testi datati e senza «Da scrivere», nessuna bozza nella sitemap, minuti, correlati;
- `seo` e `mcp` restano verdi;
- nel browser: `/blog` e le 3 guide rispondono 200, una bozza (`/blog/come-ottenere-un-isbn`) risponde 404;
- axe 0 violazioni a 390 e 1440; 0 errori di console;
- canonical, `og:title` e `Article` presenti nell'HTML;
- homepage senza «€».

Schermate: `docs/audit-master/magazine-telefono.png`, `docs/audit-master/guida-desktop.png`.

La data delle 3 guide pubblicate (5 ottobre 2026) è quella del commit che le ha aggiunte (`git log`), non una data scelta a caso.

## Inventario

| Guida | Stato | Categoria | Note |
|---|---|---|---|
| Editing o correzione bozze: da dove cominciare? | pubblicata | Cura del testo | testo breve (circa 1 minuto). La traccia più lunga è conservata in `traccia-editing-o-correzione-bozze.mdx.txt` per un futuro ampliamento |
| Come preparare il manoscritto per un editor | pubblicata | Prima di iniziare | breve |
| Dalla bozza ai file finali: le approvazioni che contano | pubblicata | Produzione | breve |
| Come impaginare un libro | bozza (traccia) | Produzione | |
| Come ottenere un ISBN | bozza (traccia) | Pubblicazione | |
| Come pubblicare su Amazon KDP | bozza (traccia) | Pubblicazione | |
| Come pubblicare un memoir | bozza (traccia) | Memoir | |
| Come trasformare un diario in un libro | bozza (traccia) | Memoir | |
| Il formato EPUB spiegato | bozza (traccia) | Produzione | |
| ISBN di Amazon o ISBN proprio | bozza (traccia) | Pubblicazione | |
| Quanto costa pubblicare un libro | bozza (traccia) | Costi | i prezzi citati vanno presi da `config/pricing.ts` e approvati |
| Quanto costa un editor | bozza (traccia) | Costi | come sopra |
| Quanto costa un ghostwriter | bozza (traccia) | Memoir | come sopra |
| Scrivere un libro per la propria professione | bozza (traccia) | Professionisti | |

Il Prompt 10 parlava di «12 outline». Sono 12 file, ma uno coincideva con una guida già pubblicata: restano **11 tracce da scrivere**.

## Flusso redazionale (Ilaria e collaboratori)

Il flusso usa Git e le PR. Non serve un CMS nuovo, e i permessi stanno su GitHub, non nel codice.

1. **Idea:** una riga nel calendario (sotto).
2. **Brief:** intento di ricerca, lettore, fonti da verificare, scaletta, CTA e link interni (modello sotto). Si salva come commento in testa al file MDX.
3. **Bozza:** si scrive nel file su un ramo `magazine/<slug>`, con `stato: "bozza"`.
4. **Revisione:** `stato: "revisione"` e una PR. Ilaria può aprirla e modificarla, ma non unirla: il ramo principale è protetto e il merge spetta all'amministratore.
5. **Approvazione e pubblicazione:** l'amministratore (Valerio) controlla con la checklist, imposta `stato: "pubblicato"` e `dataPubblicazione`, e unisce. Il deploy pubblica.
6. **Distribuzione:** riuso manuale per newsletter e social, senza profili nuovi né pubblicazioni automatiche.
7. **Misura:** visite e richieste nate dalla guida, solo con il consenso e senza testi né dati personali.

Da configurare su GitHub, decisione di Valerio:
- protezione del ramo principale;
- accesso di Ilaria con il ruolo «write» senza permesso di bypass.

### Checklist di pubblicazione

- [ ] Ogni dato, prezzo o procedura è verificato su una fonte ufficiale, con la data della verifica nella PR.
- [ ] I prezzi vengono da `config/pricing.ts`, approvati; nessuna promessa di vendite o risultati.
- [ ] Niente citazioni, testimonianze, casi o immagini inventati. Copertine e foto autentiche o con licenza, fonte in `docs/`.
- [ ] Sui testi scritti con l'AI si parla di qualità e autenticità; mai di aggirare i rilevatori.
- [ ] Titolo e descrizione unici; un solo H1 (lo mette la pagina); H2 in ordine.
- [ ] Link interni al servizio collegato e al preventivatore o a Kalamos, senza CTA aggressive.
- [ ] `stato`, `dataPubblicazione`, `revisore` compilati.
- [ ] `npm test` verde, compreso `tests/blog.test.ts`.

### Modello di brief

```
Intento di ricerca: (cosa cerca chi arriva, in una frase)
Lettore: (autore esordiente, professionista, chi ha già pubblicato…)
Fonti da verificare: (siti ufficiali, norme, guide dei distributori, con il link)
Scaletta: H2 e H3
CTA: (servizio o strumento pertinente)
Link interni: (2–4 pagine)
Da evitare: (garanzie, prezzi non approvati, affermazioni non verificabili)
```

## Cluster e collegamenti

| Cluster | Collegamento | Guide esistenti o tracce |
|---|---|---|
| Scrittura e voce | ghostwriting, percorso «idea da sviluppare» | — |
| Bozze ed editing | editing, correzione bozze, Kalamos | editing o correzione bozze; preparare il manoscritto |
| Ghostwriting e memoir | ghostwriting, «dal diario al libro» | memoir, diario, costo del ghostwriter |
| Self-publishing e KDP | pubblicazione | KDP, ISBN, ISBN Amazon o proprio |
| Produzione | impaginazione, copertina | impaginare, EPUB, dalla bozza ai file finali |
| Promozione | promozione (richiesta dedicata) | — |
| AI e scrittura | «ho scritto con il supporto dell'AI», Kalamos | — |
| Concorsi e case editrici | valutazione editoriale | — |
| Professione autore | «libro per professionisti» | scrivere per la propria professione |
| Costi | preventivatore | costi di pubblicazione, editor, ghostwriter |

## Priorità e calendario iniziale (proposta, niente pubblicato)

I gap: i cluster AI, Promozione e Scrittura non hanno guide; Pubblicazione ha solo tracce.

| Ordine | Guida | Perché | Fonti da verificare prima |
|---|---|---|---|
| 1 | Come ottenere un ISBN (traccia esistente) | domanda frequente, chiude un gap di Pubblicazione | agenzia ISBN per l'Italia, condizioni di KDP |
| 2 | Come pubblicare su Amazon KDP (traccia esistente) | cluster self-publishing | guida ufficiale di KDP, regole sui contenuti generati con l'AI |
| 3 | Ho scritto con l'AI: come rendere il testo davvero mio (nuova) | cluster AI, collegata al percorso dedicato | regole dei distributori sui contenuti AI; nessuna promessa sui rilevatori |
| 4 | Ho pubblicato ma non vendo: da dove ripartire (nuova) | collegata a promozione e al percorso «non vende» | nessuna garanzia di vendita |
| 5 | Come impaginare un libro (traccia esistente) | produzione | specifiche di stampa del canale scelto |
| 6 | Quanto costa un editor (traccia esistente) | intento commerciale forte | solo prezzi approvati da `config/pricing.ts` |

Ritmo proposto: una guida ogni due settimane, solo se passa la revisione. Niente produzione in serie.

## Audit SEO tecnico

| Voce | Stato |
|---|---|
| Sitemap | solo pagine pubbliche e guide pubblicate, `lastModified` reale. Vuota finché `PROEMIOS_PRODUCTION_READY` non è attivo in produzione (voluto) |
| Robots e `noindex` in anteprima | invariati |
| Canonical, title, description, Open Graph | `metadatiPagina`, verificati nell'HTML della guida |
| Dati strutturati | `Article` (con `dateModified`) e `BreadcrumbList` solo con dati reali |
| Indirizzi | invariati: le 3 guide hanno lo stesso URL, nessun redirect necessario |
| Lighthouse (Prompt 09) | accessibilità 100. SEO 66–69 solo per il `noindex` dell'anteprima |
| Prestazioni | LCP al telefono 4,4–4,9 s con rete lenta simulata. Da migliorare: CSS che blocca il rendering, circa 1,2 s stimati sulla home |

## Monetizzazione futura (solo ipotesi)

All'inizio il Magazine serve a portare richieste a Proemios. Più avanti, previa approvazione:
- articoli sponsorizzati dichiarati, con `rel="sponsored"`;
- newsletter;
- promozione di libri;
- affiliazioni.

Niente siti satellite solo per la SEO. I percorsi B2B (ProntoSito) entrano con CTA contestuali, senza togliere traffico alle pagine B2C.

## Rischi

- **Contenuti:** le guide pubblicate sono brevi (circa 1 minuto) e vanno ampliate con fonti verificate.
- **Prezzi:** le tracce sui costi rischiano di citare prezzi non approvati.
- **Persone:** chi scrive deve conoscere la checklist. Il test blocca solo «Da scrivere», non verifica i fatti.
