# 05 · SEO

Dominio di produzione: `https://proemios.io` (`config/brand.ts`). Verificato con una build `VERCEL_ENV=production PROEMIOS_PRODUCTION_READY=1`.

| Controllo | Esito |
|---|---|
| Canonical | sempre su `https://proemios.io`, anche da `*.vercel.app` e con parametri (`/preventivo?servizio=editing` → `/preventivo`) |
| Anteprima | `noindex, nofollow`, `robots.txt` chiuso, sitemap vuota, `llms.txt` 404 |
| Produzione | `index, follow`, sitemap con 37 URL, `robots.txt` aperto con le aree riservate escluse, `/varianti` e `/presentazione` 404 |
| `lang` | `it` ovunque |
| Title | unici; si ripetono solo sulle varianti con parametri, che hanno lo stesso canonical |
| Description | presente su tutte le pagine |
| H1 | uno per pagina |

## Corretto

| ID | Sev. | Problema | Prova |
|---|---|---|---|
| S1 | P1 | 56 pagine su 69 senza `og:image`: ogni pagina con metadata propri perdeva l'immagine di `app/opengraph-image` (condivisioni su WhatsApp, LinkedIn, Facebook senza anteprima) | `tests/seo.test.ts` |
| S2 | P3 | `llms.txt`: «Smart Content S.r.l.s..» | `tests/seo.test.ts` |

## Da sapere al lancio

- **`PROEMIOS_PRODUCTION_READY=1` va impostata prima di un nuovo deploy di produzione, non dopo.** Homepage, sitemap e fascia «Anteprima» sono generate al build: impostare la variabile senza ridistribuire lascia la homepage in `noindex` con la fascia visibile, mentre `robots.txt` (dinamico) apre già il sito.
- **Due cataloghi nella sitemap.** Oltre ai 7 servizi nuovi, la sitemap e `llms.txt` pubblicano 6 schede del vecchio catalogo e 3 pagine vecchie (`/dal-diario-al-libro`, `/libro-per-professionisti`, `/strumenti-ai`), con prezzi e offerte che la nuova linea non mostra. Proposta di reindirizzamento 301, da approvare:

| Vecchia | Nuova |
|---|---|
| `/dal-diario-al-libro`, `/servizi/dal-diario-al-libro` | `/percorsi/memoir` |
| `/libro-per-professionisti`, `/servizi/libro-per-professionisti` | `/percorsi/libro-professionale` |
| `/servizi/revisione-e-pubblicazione` | `/percorsi/libro-gia-scritto` |
| `/servizi/copertina-e-impaginazione` | `/servizi/impaginazione` |
| `/servizi/valutazione-editoriale` | `/contatti?motivo=consulenza&tipo=manoscritto` |
| `/servizi/partner-white-label` | `/per-agenzie` |
| `/strumenti-ai` | `/analisi-manoscritto` |

- Dati strutturati presenti (Organization, WebSite, Service, FAQ, Breadcrumb) e coperti da `tests/seo.test.ts`; da passare una volta al Rich Results Test di Google sul dominio vero.
