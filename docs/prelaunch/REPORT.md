# Proemios · Report pre-lancio (20 dicembre 2026)

Ramo `prelaunch/qa` da `8111c92` (anteprima `r39lf1ih6`). Nessun merge, nessun deploy, nessun dato reale, nessun pagamento, email o fattura vera.

## 1. Verdetto

**NO-GO per il lancio commerciale, GO per il sito vetrina.** Il sito pubblico regge: 71 pagine a 4 larghezze senza errori JavaScript, richieste fallite o scorrimento orizzontale, 34 percorsi su 34 superati sulla build di produzione, Lighthouse a 100 su accessibilità e buone pratiche nelle 4 pagine chiave. Mancano tre condizioni: (1) l'anteprima collegata a servizi di prova e il percorso di pagamento provato con Stripe test fino al progetto; (2) l'informativa privacy aggiornata con HubSpot, Fatture in Cloud e gli altri fornitori; (3) una decisione sul vecchio catalogo ancora pubblicato.

## 2. Problemi

| ID | Fase | Sev. | Descrizione | Stato | Prova |
|---|---|---|---|---|---|
| B1 | backend | P0 | CSP bloccava il caricamento diretto su Blob dei manoscritti oltre 4 MB | corretto | `tests/csp.test.ts`, header |
| L1 | legale | P0 | Piè di pagina senza sede, P. IVA, REA, capitale, PEC | corretto | `tests/footer-legal.test.ts`, schermata |
| L3 | legale | P0 | Privacy senza HubSpot, Fatture in Cloud, Google, posta, WhatsApp | **decisione** | bozza in `06-legale.md` |
| X1 | tutte | P0 | Pagamento, email, upload, HubSpot mai provati con i servizi reali; anteprima protetta e senza variabili | **aperto (accessi)** | `08-checklist-lancio.md` §A |
| B2 | backend | P1 | CSP bloccava GA4 anche dopo il consenso | corretto | `tests/csp.test.ts` |
| F1 | frontend | P1 | Numeri dei documenti legali a contrasto 1,76:1 | corretto | axe 0 violazioni |
| S1 | SEO | P1 | 56 pagine su 69 senza immagine di condivisione | corretto | `tests/seo.test.ts` |
| L2 | legale | P1 | «il foro di Foro di Grosseto» nei termini | corretto | testo della pagina |
| L4 | legale | P1 | Rimando alla piattaforma ODR, chiusa dal 20 luglio 2025 | **decisione** | bozza in `06-legale.md` |
| D1 | design/SEO | P1 | Vecchio catalogo (9 URL) con impaginazione vecchia, «§ § · Servizio», fasce di prezzo e abbonamenti inesistenti, in sitemap e `llms.txt` | **decisione** | `05-seo.md` |
| F2 | frontend | P2 | `/preferenze` senza link: 400 in console | corretto | crawler |
| L5 | legale | P2 | Data dei documenti ferma al 5 agosto | **decisione** (con L3/L4) | `config/legal.ts` |
| F3 | frontend | P2 | CLS 0,159 su `/analisi-manoscritto` da telefono | aperto | Lighthouse |
| Q1 | qualità | P2 | 4 avvisi di lint | corretto | `npm run lint` |
| Q2 | qualità | P2 | 6 avvisi di `npm audit` (zod, Blob, postcss), non sfruttabili oggi | backlog | `01-baseline.md` |
| S2 | SEO | P3 | «S.r.l.s..» in `llms.txt` | corretto | `tests/seo.test.ts` |
| D2–D4, F4 | vari | P3 | apostrofi, credibilità di Chi siamo, area autore, immagini e CSS della homepage | backlog | `07-backlog-post-lancio.md` |

## 3. Cosa non è stato verificato

- L'anteprima `r39lf1ih6`: protetta dal login di Vercel e non raggiungibile dalla rete del collaudo. Tutto è stato provato sulla build di produzione dello stesso commit, in locale.
- Stripe, Resend, Vercel Blob, HubSpot, Fatture in Cloud e Anthropic reali: coperti solo da test con servizi simulati.
- Lettore di schermo, telefono reale, Safari.
- Variabili su Vercel (`vercel env ls` non disponibile qui).

## 4. Giudizio da CEO

Il sito spiega l'offerta e ispira fiducia: tono sobrio, nessuna promessa gonfiata, il prezzo calcolato prima di lasciare i dati è un vantaggio vero sui concorrenti che chiedono la mail per un preventivo. Il rischio non è il sito, è ciò che succede dopo il clic. Le tre cose che spostano di più la conversione nella prima settimana:

1. **Il preventivo salvato deve arrivare a Edgar in minuti, non in ore.** Oggi la catena (email interna, HubSpot, WhatsApp) non è stata provata dal vivo: falla funzionare in anteprima e misura il tempo dalla richiesta alla prima risposta.
2. **Un solo catalogo.** Chi arriva da Google su una pagina vecchia vede «3.000–15.000 €» o un abbonamento a 19 €/mese che non esiste, poi un preventivatore che dice altro: è il modo più rapido di perdere fiducia. I 301 di `05-seo.md` costano un'ora.
3. **Il primo pagamento vero.** Finché un cliente non ha pagato un acconto e visto nascere il suo progetto nell'area autore, il percorso commerciale è un'ipotesi. Fallo con un servizio piccolo, anche con un cliente amico.

## 5. Backlog dopo il lancio

Vedi `07-backlog-post-lancio.md`: una sola fonte per i termini, vecchio catalogo, zod 4 e Blob 3, patch di Next, pulizia dei CSS, componenti giganti, immagini, CLS, apostrofi, area autore.

## File di fase

`00-mappa.md` · `01-baseline.md` · `02-backend.md` · `03-frontend.md` · `04-design-brand.md` · `05-seo.md` · `06-legale.md` · `07-backlog-post-lancio.md` · `08-checklist-lancio.md`
