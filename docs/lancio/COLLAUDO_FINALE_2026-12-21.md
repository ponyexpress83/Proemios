# Collaudo finale · 21 dicembre 2026, sera

Commit `e429ff3` (PR 35, ancora in bozza). Nessun merge, nessuna pubblicazione, nessuna scrittura su HubSpot, nessuna variabile o record DNS modificati.

**Verdetto: NO-GO al lancio con HubSpot dal primo giorno. GO CON LIMITI sul codice del sito.**

«Anteprima» = visto sull'anteprima Vercel protetta. «Locale» = stessa versione del codice, build con i flag di produzione, database di prova: non sostituisce la prova sull'anteprima.

## 1. Esiti

| Parte | Controllo | Esito | Dove e motivo |
|---|---|---|---|
| A1–A2 | Token Vercel e chiave HubSpot per le sessioni cloud | BLOCCATO | Creare e inserire chiavi spetta al titolare |
| A3 | Anteprima sul commit giusto | PASS | Deployment riuscito di `e429ff3` (il prompt citava `aae12ad`, superato) |
| B1 | Diagnostica del titolare | BLOCCATO | Serve l'accesso con password e codice del titolare |
| B1 | Interruttori spenti sull'anteprima | NON ESEGUITO | Pagamento, manoscritti e contratti seguono il flag solo in produzione (`lib/platform/launch.ts`): qui non sono verificabili. Ernesto, AI editoriale e analisi hanno la variabile, ma il valore non è leggibile senza un codice |
| B1 | Chiamate dirette senza accesso | PASS | Anteprima e locale: analisi 503, checkout 401. Nessun microfono nella homepage |
| B2 | Portale, pipeline, proprietà, utenti, automazioni | PASS (lettura) | Portale 149747518; difetti 1, 2 e 3 |
| B2 | Autenticazione e permessi della chiave, collegamento di Edgar | BLOCCATO | Si vedono solo dalla diagnostica del titolare |
| B3 | Scrittura di prova su HubSpot | NON ESEGUITO | Serve il sì del titolare; prima va risolto il difetto 1 |
| B4 | Edgar da capo a fondo | PASS in locale (18/18); BLOCCATO sull'anteprima | Servono password e verifica in due passaggi |
| B5 | Richieste su misura, 14 tipi, ufficio stampa compreso | PASS in locale; NON ESEGUITO sull'anteprima | Ogni richiesta arriva a Edgar e al cliente, senza prezzi e con la nota sulla valutazione. Sull'anteprima non ho inviato: non ho potuto dimostrare che `HUBSPOT_SYNC_PREVIEW` sia spenta |
| B5 | CTA della homepage e dei due percorsi nuovi | PASS | Anteprima: 45 pagine collegate e 6 moduli di destinazione, tutti 200. Nessun prezzo in homepage |
| B5 | Caso di riferimento | PASS | Anteprima: 1.877,00 € + IVA 412,94 € = 2.289,94 €; acconto 916,22 €, saldo 1.373,72 € |
| B5 | `/crediti` | PASS | Anteprima: autore, fonte, licenza e modifiche delle due foto |
| B5 | «Proemios Studio — In arrivo» | PASS | Anteprima |
| B5 | Controllo visivo a 390 e 1440 px | PASS in locale | 8 pagine × 2 larghezze: nessuno scorrimento orizzontale, nessuna immagine rotta, nessun errore. NON ESEGUITO sull'anteprima |
| B5 | Lighthouse | PASS in locale; NON ESEGUITO sull'anteprima | Tabella sotto. L'anteprima è protetta e non raggiungibile da Lighthouse |
| B6 | «Il tuo preventivo»: consegna, casella, intestazioni | PASS, salvo DMARC | Email di prova delle 13:13 a info@: Resend «Delivered», in Posta in arrivo, SPF pass, DKIM pass, **DMARC none** |
| B6 | Notifica a Edgar | PASS consegna; BLOCCATO casella | Resend «Delivered». Arrivo e intestazioni li controlla Edgar nella sua casella |
| B6 | Rimbalzo nel registro | FAIL | Difetto 4: su Resend non esiste nessun webhook e l'anteprima risponde 503 |
| B7 | Ripristino Neon sul progetto di collaudo | BLOCCATO | La console Neon chiede l'accesso |
| C | Test, typecheck, lint | PASS | 381/381; 0 errori |
| C | Percorsi F01–F36 | PASS in locale | 34 PASS, 0 FAIL, 2 NOT TESTED (pagamento, HubSpot reale) |

Lighthouse, build locale (prestazioni · accessibilità · buone pratiche · SEO). In locale non c'è la latenza di rete: le prestazioni sull'anteprima possono essere più basse.

| Pagina | Telefono | Desktop |
|---|---|---|
| Homepage | 88 · 100 · 96 · 100 | 100 · 100 · 96 · 100 |
| Preventivatore | 90 · 100 · 96 · 100 | 100 · 100 · 96 · 100 |
| Contatti | 95 · 100 · 96 · 91 | 100 · 100 · 96 · 91 |

Il 91 di Contatti è la descrizione della pagina, che c'è ma arriva in streaming e Lighthouse non la vede.

Schermate, senza dati di clienti: `docs/lancio/collaudo-finale/`.

## 2. Difetti, dal più grave

**1. Bloccante: la sincronizzazione non regge il piano gratuito di HubSpot.**
Il portale è sul piano gratuito, che secondo il catalogo HubSpot ammette 10 proprietà personalizzate in tutto. Il codice ne crea 40, prima le 15 dei contatti: per le trattative non resta posto e `proemios_deal_id` non nasce. Gli errori di creazione finiscono solo nei log.
- Riproduzione: in `tests/hubspot-sync.test.ts`, far rispondere 400 al simulatore dopo la decima proprietà; emettere `lead.created`, poi `deal.stage_changed` con `lost: true`.
- Risultato ottenuto: 10 proprietà sui contatti, 0 sulle trattative; l'evento di perdita risulta «elaborato» ma la trattativa resta aperta; se la prima trattativa è chiusa e la sincronizzazione riparte, ne nasce una seconda.
- Anche le riassegnazioni a Edgar usano lo stesso collegamento e vengono saltate.

**2. Bloccante: l'informativa privacy non cita HubSpot.** Verificato in `config/legal.ts` e `app/privacy/page.tsx`. Già nel fascicolo legale, §3.

**3. Alto: le richieste nuove finiscono nella colonna sbagliata.** Il codice usa `appointmentscheduled`, che nel portale è «Appuntamento pianificato». «Nuovi lead» è `6611107035`. Anche `contractsent` («contratto accettato» per il codice) nel portale è «Preventivo inviato». Si correggono con `HUBSPOT_DEAL_STAGE_LEAD` e `HUBSPOT_DEAL_STAGE_ACCEPTED`.

**4. Alto: i rimbalzi non vengono registrati.** Manca il webhook su Resend e `RESEND_WEBHOOK_SECRET` non compare tra le variabili di nessun ambiente. Sull'anteprima la protezione Vercel fermerebbe comunque Resend: la prova va fatta con il bypass per automazioni o in produzione.

**5. Alto: in produzione mancano le variabili dell'email e di HubSpot.** Tra le variabili di Production ci sono solo database, accesso, indirizzo, titolare, cron e `UPLOAD_ALLOW_INSPECTED`.

**6. Medio: due soli utenti HubSpot, già occupati** (titolare ed Edgar). Alberto non può ricevere le attività di produzione.

**7. Medio: DMARC assente** su `proemios.io`.

**8. Basso: titolo dell'email sbagliato.** Con un solo servizio l'email dice «Tre percorsi per il tuo libro» (`lib/platform/public-forms.ts`, riga 221).

**9. Basso: «Acconto da pagare ora»** nel preventivatore (`components/preventivo/costi.tsx`), mentre al lancio online non si paga niente. È un testo sull'acconto: lo decide il titolare.

## 3. Istruzioni per Claude Code

1. **HubSpot entro 10 proprietà.** In `lib/platform/hubspot.ts` ridurre `CUSTOM_PROPERTIES` a 10 in tutto e creare per prime quelle delle trattative. Indispensabile `proemios_deal_id`; sui contatti almeno `proemios_lead_id` e lo stato dei permessi. Il resto va nel testo dell'attività «Primo contatto». Se `proemios_deal_id` manca, fermare la sincronizzazione con un errore in diagnostica, senza consumare eventi. Test: il simulatore rifiuta l'undicesima proprietà; perdita, riassegnazione e ripartenza funzionano senza doppioni.
2. **Titolo dell'email:** «La stima per il tuo libro» quando `stime.length === 1`, con un test.
3. **Diagnostica:** mostrare le proprietà mancanti e verificare che le fasi configurate esistano nella pipeline.
4. Non cambiare prezzi, acconto o interruttori.

## 4. Parte C

| Punto | Stato |
|---|---|
| Tipi su misura, nota, test, riga in `AGENTS.md` | Già fatto in `8f49c5a`; verificato con i test e con i 14 invii |
| Tetto di Ernesto: 50 € proposti, tetto per persona, consumi, blocco | Già fatto in `fbebb5e`; coperto da `tests/studio.integration.test.ts`; la parte AI non è stata accesa |
| Fascicolo per l'avvocato | Già fatto in `e429ff3`; le differenze con l'informativa restano bloccanti |
| Checklist A–F | Già fatta in `e429ff3`; sezioni B e D aggiornate con questo collaudo |
| Report e GO/NO-GO | Aggiornati con questo collaudo |

## 5. Procedure per la produzione, solo dopo l'autorizzazione

- **Backup Neon:** ramo `backup-pre-lancio-AAAAMMGG`, `docs/BACKUP_RIPRISTINO.md` §1.
- **Invito di Edgar:** `docs/ERNESTO.md`, «Account di Edgar». Dopo il rilascio e prima dell'apertura al pubblico; richiede l'email già funzionante in produzione.
