<!-- impeccable:product-schema 1 -->
# Product

Proemios: studio editoriale italiano con una piattaforma propria. Editor e grafici veri lavorano sul libro dell'autore (correzione bozze, editing, scrittura e ghostwriting, impaginazione, copertina, pubblicazione); la piattaforma gestisce preventivo, contratto, pagamento, consegne, revisioni e il progetto fino all'uscita.

Fonte: brief del fondatore (fase 2, dicembre 2026), `AGENTS.md`, `docs/DESIGN-AUDIT.md`, `docs/MVP_COMMERCIALE.md`. I fatti segnati «(dedotto)» vengono dal codice e dai documenti, non da un'intervista.

## Platform

web

## Stack

Next.js 15 (App Router, React 19, TypeScript), CSS globale a strati (`app/*.css`, token in `app/design-system.css`), Tailwind 4 per le utilità, componenti server per default. Postgres con Drizzle, Better Auth, Stripe Checkout, Vercel.

## Users

- Autori italiani con un manoscritto finito o quasi: romanzo, memoir, saggio, manuale (dedotto dai percorsi del preventivatore).
- Persone che vogliono scrivere un libro ma partono da appunti o ricordi (ghostwriting).
- Professionisti e piccole case editrici che chiedono un solo servizio, anche in modo ricorrente (pagina per agenzie).
- Lo scenario: sera, a casa, spesso dal telefono; il testo è personale e prezioso, e la persona teme di essere giudicata o di perdere la propria voce (dedotto dal tono dei testi esistenti).
- Dentro la piattaforma lavorano anche il team commerciale, gli editor in produzione e l'amministrazione.

## Product Purpose

Portare un autore da «ho un testo» o «ho un'idea» a un libro pubblicato, con persone competenti e un percorso chiaro. Le due azioni che aprono il rapporto sono «Calcola il tuo preventivo» e «Analizza il tuo testo» (Kalamos, analisi statistica gratuita nel browser).

## Positioning

Un livello sopra le agenzie di servizi editoriali: competenza letteraria di una casa editrice, lavoro umano riconoscibile, tecnologia che rende il processo trasparente (stato del progetto, consegne, approvazioni). Non un listino, non un generatore automatico.

## Operating Context

Sito pubblico (persuadere e orientare), preventivatore e checkout (completare un compito con fiducia), area autore (seguire il proprio progetto, approvare, chiedere revisioni), dashboard commerciale, operativa e amministrativa (lavoro quotidiano del team).

## Capabilities and Constraints

- Nessun prezzo pubblico nella homepage; i prezzi li calcola solo il server nel preventivatore. Listino, acconto e percentuali non si toccano senza autorizzazione.
- Il pagamento vale solo dal webhook Stripe firmato; il contratto precede il pagamento.
- Kalamos misura il testo nel browser: non è una valutazione editoriale né una verifica dell'uso di AI.
- Le consulenze non mostrano importi finché il catalogo non è approvato.
- WhatsApp solo con il numero confermato.
- Niente recensioni, testimonianze, clienti, pubblicazioni, premi o dati aziendali inventati.
- Nessun dato personale negli URL o negli eventi analytics.

## Brand Commitments

- Palette di riferimento scelta dal fondatore: blu notte profondo, blu editoriale, avorio e carta naturale, inchiostro, un accento caldo (terracotta o ottone).
- Il mockup blu del fondatore è un riferimento cromatico e atmosferico, non un modello da replicare.
- Vietati: libri aperti stilizzati, piume, penne, calamai, scrivanie, biblioteche, scintille AI, foto stock stereotipate, eyebrow ripetute, corsivi colorati sistematici, numerazioni decorative, card e icone generiche, gradienti superflui.
- Dominio ed email: proemios.io.

## Evidence on Hand

- Nessuna fotografia autentica dello studio o del team; nessun libro pubblicato da mostrare. Le immagini attuali sono stock (da togliere).
- Testo dimostrativo per il confronto correzione/editing già presente nel sito, dichiarato come tale.
- Catalogo servizi, fasi di lavoro, FAQ e consulenze reali nel codice (`lib/editorial-content.ts`, `lib/home-faq.ts`, `lib/consultations.ts`).

## Product Principles

- Il testo resta dell'autore: ogni modifica è una proposta, la decisione è sua.
- Mostrare il lavoro vero (segni di correzione, misure reali del testo, fasi del progetto) invece di promesse.
- Due ingressi chiari; tutto il resto aiuta a scegliere, non a disperdere.

## Accessibility & Inclusion

WCAG 2.2 AA: contrasto 4.5:1 per il testo, focus visibile, navigazione da tastiera, `prefers-reduced-motion` rispettato, testo leggibile a 200%. Lingua italiana, pubblico anche anziano (memoir): corpo del testo generoso.
