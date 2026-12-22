# SEO, GEO e AEO

Data: 12/12/2026. Cosa fa il sito per essere trovato dai motori di ricerca e citato dagli assistenti AI. Nessuna promessa di posizionamento o di citazione.

## Stato

| Voce | Stato |
|---|---|
| Pagine pubbliche renderizzate sul server, HTML leggibile | nel codice |
| Titolo e descrizione unici, canonical su `https://proemios.io` | nel codice, verificato nei test |
| Open Graph e scheda social, immagine generata | nel codice |
| Sitemap dinamica senza pagine private | verificato nei test |
| `robots.txt` chiuso su anteprime, demo e prima del lancio | verificato nei test |
| Aree private, checkout, proposte personali e API escluse e `noindex` | verificato nei test |
| Dati strutturati: Organization, WebSite, Service, FAQ, Article, Breadcrumb | nel codice; Organization e WebSite verificati nei test |
| `/llms.txt` con servizi, fasce di prezzo, strumenti e guide pubblicate | verificato nei test |
| Crawler AI di ricerca distinti da quelli di addestramento | verificato nei test |
| Pagina 404 | nel codice |
| Indicizzazione | **chiusa**: si apre con `PROEMIOS_PRODUCTION_READY=1` sul dominio definitivo |
| Search Console | da collegare dopo il lancio |

`noindex` e `robots.txt` non proteggono nulla: le aree private sono protette dall'accesso e dai permessi sul server.

## Crawler degli assistenti AI

| Gruppo | Crawler | Regola |
|---|---|---|
| Ricerca e citazione | OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User | come i motori di ricerca: pagine pubbliche sì, aree private no |
| Addestramento | GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot | ammessi; `ROBOTS_BLOCK_AI_TRAINING=1` li esclude senza toccare la ricerca |

La scelta sull'addestramento è tua: oggi sono ammessi. `robots.txt` è una richiesta, non un blocco: i crawler corretti la rispettano.

## Contenuti

| Tipo | Quanti | Stato |
|---|---|---|
| Pagine di servizio | 13 | pubbliche: valutazione, revisione e pubblicazione, dal diario al libro, libro per professionisti, copertina e impaginazione, agenzie, correzione bozze, editing, ghostwriting, impaginazione, copertina, pubblicazione, promozione |
| Percorsi | 5 | pubblici |
| Guide pubblicate | 3 | editing o correzione di bozze, preparare il manoscritto, dalla bozza ai file finali |
| Guide scritte ma **non pubblicate** | 12 | in `content/blog`, con `pubblicato: false`: costi, ISBN, KDP, EPUB, impaginazione, memoir, ghostwriting, libro professionale |

**Le 12 guide in redazione sono il contenuto più utile per la ricerca e sono ferme.** Rispondono a domande precise («quanto costa un editor», «come ottenere un ISBN»). Vanno rilette da te o da un editor, perché contengono prezzi e indicazioni operative, e poi pubblicate cambiando `pubblicato: true` e la data.

## Pagine richieste e non presenti

Il prompt di lancio elenca pagine che il sito non ha: traduzione letteraria, adattamento cinematografico, schede editoriali, ricerca di case editrici, ufficio stampa, marketing editoriale, social media, siti per autori, servizi per case editrici, portfolio, FAQ generale.

Non le ho create: descrivono servizi senza tariffa approvata e senza conferma che siano erogabili. Una pagina commerciale con prezzo, tempi e limiti inventati sarebbe falsa. Quando approvi tariffe e contenuti (vedi `PRICING_RULES.md`), ogni pagina si aggiunge come voce in `config/services.ts` e compare da sola in sitemap, `llms.txt` e strumenti per assistenti.

## Per ogni pagina importante

Schema da seguire, già applicato alle pagine di servizio:

1. risposta breve in apertura: cosa è il servizio e per chi;
2. cosa include e cosa no;
3. come si svolge, in passi;
4. fascia di prezzo e cosa la fa variare;
5. domande frequenti reali;
6. invito al preventivo o all'analisi.

Da aggiungere dopo il lancio: autore e data di aggiornamento sulle guide, collegamenti tra guide e servizi, tabelle comparative.

## Cosa non si fa

Recensioni, valutazioni o premi inventati nei dati strutturati; testi in serie senza valore; link artificiali; istruzioni nascoste rivolte agli assistenti. Un test controlla che nei dati strutturati non ci siano valutazioni o recensioni.

## Misurazione

- GA4 si carica solo dopo il consenso, senza dati personali (`NEXT_PUBLIC_GA4_MEASUREMENT_ID`). Prima va aggiornata la pagina cookie e aggiunto il dominio di Google alla Content-Security-Policy.
- Eventi del percorso registrati sul server: preventivo generato, salvato, accettato, pagamento avviato e confermato.
- Meta Pixel, Conversions API e conversioni Google Ads: non presenti. Servono gli account e il consenso; nessun testo di manoscritto o report va a questi strumenti.
