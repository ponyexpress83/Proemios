# 04 · Design e marchio

## Giudizio

Il sito pubblico nuovo (homepage D, 7 servizi, 5 percorsi, preventivatore, contatti) è coerente: un solo sistema di colori (notte, corallo, carta), due famiglie di caratteri, una sola azione principale per schermata («Calcola il tuo preventivo»), proposta di valore leggibile sopra la piega a 390 e a 1440 px. Le promesse sono prudenti e verificabili: nessun numero di clienti, nessuna testimonianza, nessuna garanzia di vendite, «Non promettiamo un bestseller». Va bene così.

## Problemi

| ID | Sev. | Dove | Cosa |
|---|---|---|---|
| D1 | P1 | `/servizi/valutazione-editoriale`, `revisione-e-pubblicazione`, `dal-diario-al-libro`, `libro-per-professionisti`, `copertina-e-impaginazione`, `partner-white-label`; `/dal-diario-al-libro`, `/libro-per-professionisti`, `/strumenti-ai` | Sono pagine del **vecchio sito**: impaginazione «§ 01», un difetto visibile «§ § · Servizio» in apertura, fasce di prezzo pubbliche (149–349 €, 3.000–15.000 €, 5.000–20.000 €) che la nuova linea non mostra, e su `/strumenti-ai` abbonamenti a 19 e 39 €/mese per strumenti che non esistono. Non sono nel menu ma sono nella sitemap e in `llms.txt`. **Serve una decisione** (vedi `REPORT.md`) |
| D2 | P3 | `config/legal.ts`, `lib/consultations.ts`, pagine vecchie | Qualche apostrofo dritto (') in mezzo a quelli tipografici (’) |
| D3 | P3 | `/chi-siamo` | La pagina dice chi coordina ma non perché fidarsi: una riga sulla formazione e sul mestiere del responsabile darebbe credibilità senza promettere niente |
| D4 | P3 | area autore | Usa ancora la barra corallo della fase 3, non i toni notte della D (già noto) |

## Correzione di bozze

Testo di 42 pagine pubbliche controllato per parole ripetute, spazi doppi o prima della punteggiatura, «E'», «perchè», «pò», virgolette dritte, ellissi e residui in inglese. Nessun errore reale. Le forme sbagliate della homepage («perchè», «cosi», «li») sono volute: sono l'esempio della correzione a matita rossa e blu. Corretto «il foro di Foro di Grosseto» nei termini (P1, vedi `06-legale.md`).
