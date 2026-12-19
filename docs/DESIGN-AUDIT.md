# Audit di design · Proemios

Data: 16/12/2026. Fase 1 di 3: solo analisi, **nessuna modifica al codice**.
Versione esaminata: commit `6b262e2` (anteprima Vercel `FZKiQJC8Gb48rRm6CVSEWUx3Njjm`, ramo `claude/proemios-complete-v1-w78xtx`). La produzione su proemios.io è ancora quella del 6 ottobre e non è stata esaminata.

## In breve

Il sito funziona e il contenuto è onesto: niente prezzi in homepage, nessuna recensione inventata, testi legali prudenti. **Però sembra generato dall'AI.** Il motivo non è un singolo elemento ma la ripetizione dello stesso stampo: occhiello rosso con trattino, titolo serif con una parola in corsivo corallo, elenco numerato 01–05, tre card con icona. Si ripete in ogni sezione e in ogni pagina. A questo si sommano due sistemi visivi che convivono (homepage e pagine interne), una tavolozza senza regole (253 colori diversi nei fogli di stile) e fotografie da catalogo.

Le cinque cose da sistemare per prime:

1. **Titolo invisibile** nella sezione finale della homepage: testo blu notte su fondo blu notte (P0).
2. **Area autore su telefono senza menu**: l'autore non può raggiungere libri, pagamenti e messaggi (P0).
3. **Lo stesso stampo in ogni sezione**, che fa sembrare il sito un modello: è il punto centrale della direzione artistica (P1).
4. **Due linguaggi visivi** (homepage editoriale contro pagine interne a card bianche con ombra) e **logo diverso** fra sito pubblico e aree riservate (P1).
5. **Preventivatore**: due modi di inserire i dati nella stessa schermata, doppio indicatore di avanzamento, sesto passo con quattro domande (P1).

## Come è stato fatto

- **Strumenti.** Le skill Impeccable, Taste, UI/UX Pro Max e Graphify **non sono installate in questa sessione**. Ho usato Playwright (Chromium), axe-core 4 per l'accessibilità e Lighthouse 12, con i criteri di quelle discipline applicati a mano: gerarchia, ritmo, tipografia, coerenza, segnali da modello generato, conversione.
- **Pagine pubbliche** (anteprima Vercel, 20 percorsi): homepage, preventivatore, analisi gratuita, servizi (indice, editing, ghostwriting, correzione bozze), percorsi (indice, memoir), come funziona, chi siamo, contatti, consulenza, per agenzie, guide (indice e un articolo), accedi, registrati, privacy, pagina 404. Larghezze 390, 768, 1280 e 1440 px, schermate a pagina intera e misure sul DOM (caratteri, dimensioni, colori, card, gradienti, ombre, animazioni, aree di tocco, scorrimento orizzontale).
- **Flussi e aree riservate**: in locale, con la stessa versione del codice, un database Postgres di prova e due account di prova (un'autrice e il titolare con verifica in due passaggi). Ho percorso il preventivatore fino al salvataggio, l'analisi gratuita con un testo d'esempio, l'area autore, l'area team e la cabina di regia, a 390 e 1440 px. Nessun servizio esterno è stato chiamato e nessuna email è partita: la posta finisce in una cartella locale.
- **Differenza fra anteprima e locale.** In anteprima gli account non sono attivi, quindi il preventivo chiude con la «vendita assistita». In locale sono attivi e compare «Crea l'account». Le schermate delle aree riservate vengono dal locale.
- Gli screenshot sono in `docs/design-audit/` (JPEG compressi, 21 file, 1,3 MB).

## Priorità

| Livello | Significato |
|---|---|
| **P0** | Rompe una funzione o rende illeggibile un contenuto. Da correggere prima del lancio. |
| **P1** | Abbassa la fiducia o la conversione in modo visibile; è il cuore della direzione artistica. |
| **P2** | Rifinitura, coerenza, debito tecnico. |

### P0 · Bloccanti

| # | Problema | Prova | Proposta |
|---|---|---|---|
| P0-1 | **Titolo invisibile nella chiusura della homepage.** «Il prossimo capitolo» è `rgb(32,35,49)` su fondo `rgb(32,35,49)`: si legge solo «è il tuo.». axe non lo rileva perché il fondo è un gradiente. Il bagliore radiale finisce poi con un bordo netto rettangolare. | [03](design-audit/03-home-cta-finale-1440.jpg) | Colore chiaro per `#hp-final-title` sul fondo scuro e niente bagliore. Aggiungere un controllo automatico (Playwright) che confronti colore del testo e fondo dei titoli. |
| P0-2 | **Area autore su telefono senza navigazione.** Sotto i 760 px una regola di `app/experience.css` (riga 1739) nasconde `.author-sidebar`, a meno che non abbia la classe `is-open`. L'area vera (`components/author/real-workspace.tsx`) non ha il pulsante che la apre: c'è solo nella versione dimostrativa (`workspace.tsx`). L'autore vede la panoramica e non può andare a «I miei libri», «Preventivi», «Pagamenti», «Messaggi». | [20](design-audit/20-area-autore-390.jpg) | Barra di navigazione in basso o pulsante menu nell'area vera, con test a 390 px che apra ogni sezione. |
| P0-3 | **Guide a 768 px escono dallo schermo.** Le card degli articoli (`a.article-card`) arrivano a 790 px su 768: scorrimento orizzontale, con titoli in grassetto spezzati a una parola per riga. | [12](design-audit/12-blog-768.jpg) | Griglia a una colonna sotto i 900 px e titoli in serif come nel resto del sito. |

### P1 · Fiducia, conversione, direzione artistica

**Segnali da sito generato dall'AI** (dettaglio nella sezione dedicata più sotto)

| # | Problema | Prova | Proposta |
|---|---|---|---|
| P1-1 | **Uno stampo unico per ogni sezione.** In homepage ci sono 20 occhielli `hp-kicker` (trattino rosso + maiuscoletto spaziato) e 9 titoli su 14 con la parola finale in corsivo corallo. Le pagine interne ripetono lo schema con 2–4 titoli in corsivo ciascuna. | [01](design-audit/01-home-hero-1440.jpg), [04](design-audit/04-home-fasce-colore-1440.jpg), [07](design-audit/07-servizi-1440.jpg) | Il corsivo una volta per pagina, nel titolo principale. Occhielli solo dove servono a orientarsi, cioè 3–4 in homepage. Variare la composizione delle sezioni invece di ripetere titolo a sinistra e lista a destra. |
| P1-2 | **Elenchi numerati ovunque**: servizi 01–07, Kalamos 01–03, fattori del preventivo 1–5 (numerazione diversa), metodo 01–05, tre ingressi 01–03. I numeri non portano informazione. | [04](design-audit/04-home-fasce-colore-1440.jpg), [06](design-audit/06-home-tre-ingressi-1440.jpg) | Numeri solo dove c'è una sequenza reale (le fasi del metodo). Per i servizi usare un indice tipografico o un sommario. |
| P1-3 | **Icone generiche** (lucide-react in 18 componenti): lucchetto, scudo, spunta, persone; la stessa matita per Editor, Project manager, Grafico e Publishing specialist; icone in un quadrato rosa nelle card di testata. | [06](design-audit/06-home-tre-ingressi-1440.jpg), [11](design-audit/11-chi-siamo-1440.jpg), [08](design-audit/08-editing-1440.jpg) | Togliere le icone decorative. Per i ruoli usare nome, foto o almeno iniziali. Le uniche illustrazioni ammesse sono quelle editoriali proprie: pagine, bozze, segni di correzione. |
| P1-4 | **Fotografie da catalogo.** Il tavolo con caffè, eucalipto e libro corallo è il cliché più diffuso nelle immagini generate. La stessa foto è in homepage e in Chi siamo. Il libro in 3D «La forma delle storie» con marchio Proemios sembra un prodotto pubblicato, ma non lo è. La provenienza delle due immagini non è documentata (`docs/REDESIGN_HOMEPAGE.md`). | [01](design-audit/01-home-hero-1440.jpg), [11](design-audit/11-chi-siamo-1440.jpg) | Foto vere del lavoro (bozze corrette a mano, tavolo dello studio, persone del team) oppure niente foto e più tipografia. Confermare licenza e provenienza prima del lancio. |
| P1-5 | **Fasce di colore senza regola**: bordeaux (Kalamos), sabbia (preventivo), salvia (consulenze), blu notte (chiusura), lilla (agenzie, fascia anteprima), pesca e pervinca (percorsi), viola-bordeaux con bagliore (area autore dimostrativa), petrolio (barra del team). I fogli di stile contengono 253 codici colore diversi, 35 ombre diverse e 26 gradienti. | [04](design-audit/04-home-fasce-colore-1440.jpg), [09](design-audit/09-percorsi-1440.jpg), [13](design-audit/13-per-agenzie-1440.jpg), [21](design-audit/21-area-team-1440.jpg) | Una tavolozza di 5–6 colori con ruoli fissi: fondo, testo, accento, stato. È il punto da ricostruire sul mockup blu approvato dal fondatore. |
| P1-6 | **Testi a due battute**: «Tutto ciò che serve. Solo ciò che serve.», «Le storie contano. La cura, anche.», «Un percorso chiaro. Dall'inizio alla fine.», «Il tuo libro. Tutto sotto controllo.», «Il tuo cliente. Il tuo brand. Un percorso coordinato.», «Fare un libro. Capire il percorso.», «Non lavori con una piattaforma. Lavori con persone.». È la cadenza tipica dei testi generati. | pagine interne | Titoli che dicono una cosa concreta e verificabile (cosa fa il servizio, per chi, in quanto tempo), con la voce dello studio. |
| P1-7 | **Finti cruscotti e cornici da browser** nelle pagine memoir, come funziona e per agenzie: interfaccia simulata con dati d'esempio, gradiente viola e bagliore. È il repertorio delle landing SaaS, non di uno studio editoriale. | [10](design-audit/10-memoir-1440.jpg), [13](design-audit/13-per-agenzie-1440.jpg) | Una sola schermata reale dell'area autore, piccola e dichiarata, solo quando l'area è attiva. |

**Coerenza e fiducia**

| # | Problema | Prova | Proposta |
|---|---|---|---|
| P1-8 | **Due linguaggi visivi.** La homepage è editoriale (filetti, serif, niente card). Le pagine interne usano card bianche arrotondate con ombra, titoli in Nimbus Sans grassetto, frecce «^» che sembrano fisarmoniche ma non lo sono, FAQ con il triangolo nativo del browser. | [07](design-audit/07-servizi-1440.jpg), [08](design-audit/08-editing-1440.jpg) | Un solo sistema di componenti (titolo, elenco, FAQ, chiusura) usato da tutte le pagine, sui token di `design-system.css`. |
| P1-9 | **Logo diverso**: nel sito pubblico il marchio «P» con «Proemios» in sans grassetto; nell'area autore e nel team «proemios» minuscolo in serif, senza marchio. | [01](design-audit/01-home-hero-1440.jpg), [19](design-audit/19-area-autore-1440.jpg) | Il nuovo logo in SVG (positivo, negativo, monocromatico) dappertutto, come chiesto nel brief della direzione artistica. |
| P1-10 | **«Accedi all'area autore»** compare nelle pagine memoir e come funziona anche in anteprima, dove gli account non sono attivi e il footer lo nasconde già. | [10](design-audit/10-memoir-1440.jpg) | Stessa condizione del footer (`accountsReady`) o togliere il link. |
| P1-11 | **Persone senza volto.** «Lavori con persone» viene presentato con quattro ruoli anonimi e un solo nome. Non ci sono foto, biografie o esperienza. | [11](design-audit/11-chi-siamo-1440.jpg) | Nomi, ruoli e una riga di esperienza verificabile per chi lavora davvero ai libri, con il loro consenso. Senza inventare nulla. |
| P1-12 | **Pagina agenzie**: il titolo principale è ripetuto due volte («Il tuo cliente. Il tuo brand.»). Le finestre simulate si sovrappongono e vengono tagliate. Fra il contenuto e il modulo c'è la chiusura per gli autori («Quanto costa il tuo progetto?»), che parla al pubblico sbagliato. | [13](design-audit/13-per-agenzie-1440.jpg) | Togliere il doppione e la chiusura per autori; collegare direttamente al modulo partner. |

**Conversione**

| # | Problema | Prova | Proposta |
|---|---|---|---|
| P1-13 | **Preventivatore, primo passo**: nella stessa schermata convivono «Raccontaci il tuo libro» (dettatura o testo libero) e la procedura guidata. Ci sono due indicatori di avanzamento (le pillole 1–3 e «Passo 1 di 6»). La colonna «La tua stima anonima» resta vuota. Il titolo della domanda passa al sans grassetto. | [14](design-audit/14-preventivo-passo1-390.jpg) | Una sola via d'ingresso, la procedura guidata, con la dettatura come opzione secondaria dentro il primo passo. Un solo indicatore. La colonna della stima compare solo quando c'è un numero. |
| P1-14 | **Sesto passo sovraccarico**: nove servizi aggiuntivi, tutti «su preventivo», più modalità di lavoro, livello di editing e genere. Sono quattro domande in un passo: 5.500 px su telefono. L'etichetta «PASSO 6 DI 6EXTRA E LAVORAZIONE» è incollata (manca lo spazio). | [15](design-audit/15-preventivo-passo6-390.jpg) | Dividere il passo in due: modalità e livello in uno, servizi extra facoltativi e chiusi per categoria nell'altro. Correggere l'etichetta. |
| P1-15 | **Proposta su telefono**: tre pacchetti, il riepilogo dei costi, un modulo da sette campi e, in fondo, di nuovo i tre prezzi nella «stima anonima». Le cifre stanno in maiuscoletto spaziato («ACCONTO 856 € · TOTALE CON IVA…»), faticoso da leggere. | [16](design-audit/16-preventivo-proposta-390.jpg) | Pacchetto consigliato aperto, gli altri due chiusi. Niente ripetizione in fondo. Importi in cifre normali, grandi. |
| P1-16 | **Troppi inviti all'azione e con nomi diversi.** In homepage ci sono 9 link a /preventivo; su telefono, nella prima schermata, due pulsanti quasi uguali portano allo stesso posto (hero e barra fissa in basso), mentre «Analizza il tuo testo» resta in secondo piano. Nel sito circolano almeno 14 formule: «Calcola il preventivo», «Calcola il tuo preventivo», «Scopri quanto costa il tuo progetto», «Parliamo del tuo progetto», «Parla con noi», «Parla con un editor», «Richiedi una proposta», «Inizia da qui», «Scegli questo percorso», «Esplora il percorso», «Iniziamo dal tuo progetto», «Parliamo di partnership», «Richiedi il listino riservato», «Descrivilo a parole». | [02](design-audit/02-home-hero-390.jpg) | Due inviti con nome fisso, «Calcola il tuo preventivo» e «Analizza il tuo testo», più «Scrivici» per il contatto. Niente barra fissa mentre il pulsante dell'hero è ancora visibile. |
| P1-17 | **Homepage lunghissima**: 14.400 px su telefono (circa 17 schermate), 10 sezioni e 15 domande frequenti. | [02](design-audit/02-home-hero-390.jpg) | Tenere ingressi, dimostrazione, analisi gratuita, metodo e chiusura; spostare FAQ e servizi nelle loro pagine. |
| P1-18 | **Analisi gratuita**: il campo file è quello nativo del browser e appare in inglese («Choose File / No file chosen»). Titolo e sottotitolo ripetono lo stesso concetto con due titoli enormi. | [17](design-audit/17-analisi-gratuita-1440.jpg) | Pulsante file in italiano disegnato come gli altri; un solo titolo. |

### P2 · Rifiniture

- **Pulsanti di tre forme**: rettangolo con raggio piccolo (hero), pillola (contatti, «Invia il messaggio»), pillola chiara (filtri). Nei CSS ci sono 12 raggi diversi (6, 7, 8, 10, 12, 14, 16, 18, 20, 22, 24, 999 px).
- **Scelte non selezionate che sembrano disattivate**: «Telefonata» e «WhatsApp» nel modulo contatti hanno un contrasto troppo basso ([18](design-audit/18-contatti-1440.jpg)).
- **Didascalia attaccata**: «Testo dimostrativo, creato per questo confronto.» tocca la card dell'editing su telefono ([05](design-audit/05-home-dimostrazione-390.jpg)).
- **Dimostrazione dell'editing su telefono**: la versione editata è quasi tutta barrata e si legge male; mostrare un paragrafo più corto o la vista «prima / dopo» a schede. Il confronto della pagina editing usa un testo diverso da quello della homepage: meglio uno solo.
- **Area team**: titolo «Oggi» ripetuto due volte; sei riquadri con un grande «0»; il nome dell'utente ha un contrasto bassissimo sulla barra scura ([21](design-audit/21-area-team-1440.jpg)).
- **Caratteri**: Nimbus Sans e P052 (cloni di Helvetica e Palatino, URW base35) danno un aspetto da carattere di sistema. La licenza è AGPL con eccezione pensata per i PDF: per l'uso come web font serve una verifica, oppure un carattere con licenza web chiara.
- **Corpo e colori del testo**: per pagina si misurano 20–26 dimensioni di carattere e 12–22 colori del testo. Serve una scala di 6–7 dimensioni.
- **Animazioni**: 5 keyframe (`orbit-float`, `paper-compose`, `reveal`…) e da 17 a 27 elementi con transizioni per pagina. Vanno ridotte a comparsa e stato di pulsanti e campi, nel rispetto di `prefers-reduced-motion`.
- **Ordine dei titoli** saltato (h3 senza h2) in percorsi, come funziona e guide (axe `heading-order`).

## Perché sembra generato dall'AI: i segnali e cosa fare

| Segnale | Dove | Cosa fare |
|---|---|---|
| Occhiello con trattino e maiuscoletto spaziato sopra ogni titolo | 20 volte in homepage, in ogni pagina interna | Solo dove orienta davvero |
| Parola finale del titolo in corsivo colorato | 9 titoli su 14 in homepage, 2–4 per pagina interna | Una volta per pagina |
| Elenchi 01–05 senza sequenza reale | 5 sezioni in homepage | Numeri solo per le fasi |
| Tre card con icona, titolo, testo e freccia | tre ingressi, consulenze, percorsi, chi siamo | Composizioni diverse: indice, tabella, testo lungo |
| Icone lucide decorative in quadrati pastello | testate delle pagine interne, chi siamo | Toglierle |
| Foto «flat lay» con caffè e piante; libro in 3D | homepage, chi siamo | Foto reali del lavoro o niente foto |
| Gradienti e bagliori radiali su fondi scuri | chiusura homepage, area autore dimostrativa | Fondi pieni |
| Finte interfacce in cornice da browser | memoir, come funziona, agenzie | Una schermata reale e dichiarata |
| Titoli a due battute «X. Y.» | quasi tutte le pagine | Titoli concreti |
| Stessa chiusura «Il prossimo capitolo / Quanto costa il tuo progetto?» | tutte le pagine interne | Chiusura specifica per pagina, o nessuna |
| Fasce pastello di colori diversi | homepage, percorsi, agenzie | Tavolozza con ruoli fissi |

Cosa invece funziona e va tenuto: la dimostrazione «correzione o editing» sullo stesso paragrafo (è un'idea propria e utile), l'analisi gratuita che lavora nel browser, la trasparenza sulle stime, i filetti sottili e l'impaginazione da libro della homepage, i link a domande concrete nelle FAQ.

## Accessibilità

axe-core su 20 pagine a 390 e 1440 px. Fuoco da tastiera visibile su 25 elementi su 25 in homepage, preventivatore e contatti.

| Regola | Gravità | Dove | Dettaglio |
|---|---|---|---|
| color-contrast | grave | privacy | 11 numeri delle sezioni `#f5ac99` su `#f8f5ef`: contrasto 1,71 (minimo 3) |
| color-contrast | grave | homepage | occhiello `.hp-kicker--light` `#f16650` su `#692f40`: 3,24 (minimo 4,5) |
| color-contrast | grave | percorsi | testo su foto `.path-photo`: 3,87 |
| color-contrast | grave | memoir, come funziona, agenzie | barra delle finte finestre `#747587` su `#f5f2ef`: 4,06 |
| heading-order | moderata | percorsi, come funziona, guide | h3 senza h2 |
| (non rilevato da axe) | grave | homepage | P0-1, titolo invisibile su gradiente |

Lighthouse (telefono, anteprima): accessibilità 96 (homepage), 100 (preventivatore, editing).

## Prestazioni

Lighthouse 12, profilo telefono, anteprima `6b262e2`:

| Pagina | Prestazioni | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|
| Homepage | 90 | 1,3 s | 2,8 s | 280 ms | 0 |
| Preventivatore | **77** | 2,0 s | **4,1 s** | 360 ms | 0 |
| Editing | 93 | 1,1 s | 2,9 s | 140 ms | 0,02 |

Il preventivatore è la pagina più importante per la conversione ed è la più lenta: l'elemento più grande arriva a 4,1 s. Va controllato il peso del configuratore e della dettatura caricati all'apertura.

## Errori funzionali trovati

- P0-1, P0-2, P0-3 sopra.
- Etichetta del sesto passo incollata (P1-14).
- Nessun errore JavaScript nelle pagine pubbliche né nelle aree riservate. L'unico errore in console in anteprima è lo script della barra Vercel bloccato dalla Content Security Policy: è normale e non riguarda il sito.
- Pagina 404: risponde 404 e ha il ritorno alla home.

## Proposte concrete per la fase 2

1. **Partire dal mockup blu approvato dal fondatore** (non ancora ricevuto in questa sessione): tavolozza di 5–6 colori con ruoli fissi, una scala tipografica, logo SVG nuovo. Sono i token di `design-system.css`.
2. **Un solo sistema di componenti** per homepage e pagine interne: titolo di pagina, sezione testo, indice dei servizi, FAQ, chiusura, modulo. Le pagine interne smettono di usare le card con ombra di `editorial.css` e `modern.css`.
3. **Togliere prima di aggiungere**: occhielli, corsivi in serie, icone decorative, finte interfacce, gradienti, fasce pastello, chiusura ripetuta.
4. **Fotografie**: reali e con licenza, oppure nessuna.
5. **Preventivatore**: un ingresso, un indicatore, il sesto passo diviso in due, la proposta con un pacchetto aperto, niente ripetizioni.
6. **Area autore**: navigazione su telefono e stesso logo e tavolozza del sito.
7. **Controlli automatici** da aggiungere: contrasto dei titoli su fondi scuri, nessuno scorrimento orizzontale a 390/768/1280/1440, navigazione dell'area autore a 390 px.

## Cosa non è stato verificato

- La produzione su proemios.io (ferma al 6 ottobre).
- Le aree riservate in anteprima (account non attivi lì): sono state viste in locale con la stessa versione del codice.
- Le schede del team oltre «Oggi» e «Cabina di regia», e le pagine Studio e Produzione con progetti veri: il database di prova ha un solo preventivo.
- Le email: non ne è partita nessuna, quindi il loro aspetto non è stato giudicato.
- Lettori di schermo reali (VoiceOver, TalkBack): solo controlli automatici e tastiera.

## Indice degli screenshot

| File | Contenuto |
|---|---|
| [01-home-hero-1440](design-audit/01-home-hero-1440.jpg) | Homepage, prima schermata, desktop |
| [02-home-hero-390](design-audit/02-home-hero-390.jpg) | Homepage, prima schermata, telefono: due inviti allo stesso preventivo |
| [03-home-cta-finale-1440](design-audit/03-home-cta-finale-1440.jpg) | Chiusura con titolo invisibile (P0-1) |
| [04-home-fasce-colore-1440](design-audit/04-home-fasce-colore-1440.jpg) | Fasce bordeaux e sabbia, elenchi numerati |
| [05-home-dimostrazione-390](design-audit/05-home-dimostrazione-390.jpg) | Correzione o editing su telefono |
| [06-home-tre-ingressi-1440](design-audit/06-home-tre-ingressi-1440.jpg) | Tre colonne con numero, icona e link |
| [07-servizi-1440](design-audit/07-servizi-1440.jpg) | Servizi: card bianche con ombra, secondo linguaggio visivo |
| [08-editing-1440](design-audit/08-editing-1440.jpg) | Pagina editing |
| [09-percorsi-1440](design-audit/09-percorsi-1440.jpg) | Percorsi: card pesca e pervinca |
| [10-memoir-1440](design-audit/10-memoir-1440.jpg) | Memoir: finta area autore con gradiente, «Accedi all'area autore» |
| [11-chi-siamo-1440](design-audit/11-chi-siamo-1440.jpg) | Chi siamo: stessa foto, stessa icona per ogni ruolo |
| [12-blog-768](design-audit/12-blog-768.jpg) | Guide a 768 px: card fuori schermo (P0-3) |
| [13-per-agenzie-1440](design-audit/13-per-agenzie-1440.jpg) | Agenzie: titolo ripetuto, chiusura per autori |
| [14-preventivo-passo1-390](design-audit/14-preventivo-passo1-390.jpg) | Preventivatore, primo passo: due ingressi, due indicatori |
| [15-preventivo-passo6-390](design-audit/15-preventivo-passo6-390.jpg) | Sesto passo con quattro domande |
| [16-preventivo-proposta-390](design-audit/16-preventivo-proposta-390.jpg) | Proposta su telefono |
| [17-analisi-gratuita-1440](design-audit/17-analisi-gratuita-1440.jpg) | Analisi gratuita con risultati; campo file in inglese |
| [18-contatti-1440](design-audit/18-contatti-1440.jpg) | Contatti |
| [19-area-autore-1440](design-audit/19-area-autore-1440.jpg) | Area autore, desktop (locale, account di prova) |
| [20-area-autore-390](design-audit/20-area-autore-390.jpg) | Area autore, telefono: nessun menu (P0-2) |
| [21-area-team-1440](design-audit/21-area-team-1440.jpg) | Area team, «Oggi» (locale, titolare di prova) |
