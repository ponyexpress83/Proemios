# Integrazione con ChatGPT e altri assistenti

Data: 12/12/2026. Stato: **primo passo fatto e spento per impostazione**. Niente è pubblicato né sottoposto a OpenAI. Non è un requisito del lancio del sito.

Aggiornamento del 21/12/2026 (Prompt 11): strumenti invariati; `get_publishing_guidance` legge ora l'unica fonte del Magazine. La documentazione ufficiale corrente resta da leggere (rete non consentita da questa sessione). Audit completo in `docs/TRACKING_KPI_11.md`.

## Cosa c'è

Un server MCP pubblico e in sola lettura su `/api/mcp`, costruito con l'SDK ufficiale (`@modelcontextprotocol/sdk` 1.32.2), trasporto Streamable HTTP, senza sessioni. Si accende con `MCP_ENABLED=1`.

| Strumento | Cosa fa | Dati in ingresso |
|---|---|---|
| `get_editorial_services` | servizi con descrizione, cosa includono, fascia di prezzo pubblicata e link | nessuno |
| `estimate_editorial_quote` | stima a listino con tre pacchetti a confronto e le voci di costo | tipo di opera, stato del testo, numero di parole, servizi, tempi |
| `get_publishing_guidance` | guide pubblicate, filtrate per argomento | argomento (facoltativo) |

Regole rispettate:
- **Stesso motore dei prezzi del sito** (`computeQuote`): un test confronta i due risultati. Nessun prezzo è scritto negli strumenti.
- **Solo lettura.** Non salvano dati, non creano contatti, non ricevono manoscritti: per la stima basta il numero di parole.
- Ogni strumento dichiara schema di ingresso, schema di uscita e annotazioni (`readOnlyHint`).
- La stima dichiara di non essere vincolante e rimanda al preventivo del sito.
- Limite: 120 richieste l'ora per indirizzo. Corpo della richiesta fino a 64 KB.
- Il listino riservato alle agenzie non viene esposto.

## Cosa non c'è, e perché

| Strumento previsto | Stato | Perché |
|---|---|---|
| `analyze_manuscript_excerpt` | non fatto | riceve testo dell'autore: servono accesso autenticato, consenso e limiti di costo |
| `save_editorial_project`, `request_editorial_consultation` | non fatti | creano dati e contatti: servono autenticazione e conferma esplicita dell'utente |
| `get_project_status` | non fatto | dati personali: serve l'accesso del cliente (OAuth) |
| `compare_editorial_packages` | coperto | la stima restituisce già i tre pacchetti a confronto |
| `find_compatible_publishers`, `analyze_book_market` | non fatti | dipendono da moduli non ancora costruiti e da fonti verificate |
| Pagamenti dentro ChatGPT | non previsti | il pagamento resta sul sito |

## Cosa non ho potuto verificare

Da questo ambiente la documentazione di MCP e dell'Apps SDK di OpenAI non è raggiungibile. Il protocollo è garantito dall'SDK ufficiale e provato con richieste reali (inizializzazione, elenco degli strumenti, chiamate). **Non ho verificato** le regole correnti di OpenAI su: pubblicazione nel Directory, requisiti di revisione, raccolta di contatti, link esterni, componenti di interfaccia dell'Apps SDK. Vanno lette prima di qualsiasi invio.

## Per provarlo

1. Sulla beta: `MCP_ENABLED=1` e redeploy.
2. Le anteprime richiedono l'accesso a Vercel: per collegare un client esterno serve un dominio di staging o la produzione.
3. Collega l'indirizzo `https://<dominio>/api/mcp` come connettore MCP personalizzato in un client che lo supporta, e prova: «quali servizi offre Proemios?», «quanto costa l'editing di un romanzo di 60.000 parole?».

## Prima di pubblicare

| Cosa | Stato |
|---|---|
| Server su HTTPS con dominio definitivo | dopo il lancio |
| Informativa privacy e condizioni che citano l'uso tramite assistenti | da scrivere e far rivedere |
| Icona, descrizione e materiali del prodotto | da preparare con i materiali di marca esistenti |
| Scenari di prova e account dimostrativo, se richiesto | da preparare |
| Lettura delle regole correnti di OpenAI (Directory, Apps SDK) | **da fare** |
| Autenticazione (OAuth) per gli strumenti che scrivono o leggono dati personali | da progettare |

## Profili aziendali e pubblicità OpenAI

Directory di ChatGPT, profili aziendali, pubblicità e agenti aziendali sono prodotti diversi, con regole e disponibilità proprie: da verificare uno per uno. Materiali riusabili già pronti: descrizione aziendale e catalogo (`/llms.txt`, `get_editorial_services`), politiche (`/privacy`, `/termini`), identità visiva. Non ho creato profili, acquistato pubblicità né accettato condizioni.
