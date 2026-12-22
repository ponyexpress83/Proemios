# Gestione dei consensi e delle preferenze di contatto

> Bozza tecnica: i testi mostrati sono proposte da validare (`config/consent-texts.ts`). Non è una dichiarazione di conformità.

Stato: **scritto** · **verificato** in test (`tests/consent.integration.test.ts`, `tests/hubspot-sync.test.ts`) · **non attivo** in produzione (la produzione esegue ancora la demo).

## Principi

- Nessun «consenso privacy» generico obbligatorio: rispondere a una richiesta non si basa sul consenso. I moduli mostrano una nota informativa breve con il link all'informativa. Il campo `consensoPrivacy` resta accettato dalle API per compatibilità ma non è più richiesto; sul contatto significa «informativa resa».
- Leggere l'informativa non equivale a un consenso promozionale.
- Ogni scelta facoltativa è separata, mai preselezionata: promozioni via email, promozioni su WhatsApp (solo con un numero), ricontatto telefonico o WhatsApp **sulla richiesta** (canale preferito, non marketing).
- Chi rifiuta tutto riceve lo stesso servizio (verificato in test 1-2).
- L'analisi del manoscritto con AI chiede una conferma specifica dell'avvio dell'analisi (finalità G), non un consenso generico.

## Registro (`platform_consent_records`, migrazione `0017_consent_records.sql`)

Una riga per scelta, mai aggiornata: email (minuscolo), richiesta e utente se presenti, finalità (`contact_request` · `marketing` · `profiling` · `cookies_analytics` · `cookies_ads`), canale (`email` · `whatsapp` · `phone` · `sms` · `web` · `all`), stato (`granted` · `declined` · `revoked` · `opposed`), versione dell'informativa (`NOTICE_VERSION`), versione e testo mostrato, provenienza (preventivo, contatto, assistenza, preferenze, team, accettazione-proposta, link-email, richiesta-cancellazione), chi l'ha registrata (se il team), prova, data e ora.

Regole di lettura (`computeConsentState`, funzione pura):

- vale per la **persona** (email), su tutte le sue richieste;
- vince la riga più recente; a parità vince la scelta più restrittiva;
- un'opposizione blocca tutte le promozioni finché non c'è un nuovo consenso esplicito successivo;
- «Non contattatemi più» (`contact_request` su `all` revocato) blocca anche i contatti sulla richiesta;
- per le richieste precedenti al registro si leggono le colonne del contatto nel modo più prudente: una revoca più recente del consenso vince.

## Dove si applica il blocco

| Punto | Controllo |
|---|---|
| Recuperi automatici (`lib/platform/recovery.ts`) | permessi riletti dal registro **subito prima di ogni invio**; promozioni solo con consenso sul canale, assistenza solo se la persona non ha chiesto di non essere contattata |
| Attività manuali dal CRM (`leadActivity` in `lib/platform/crm.ts`) | contatto in uscita bloccato con «non contattare»; motivo «offerta o novità» bloccato senza consenso promozionale sul canale usato. Non si aggira dalla dashboard: il controllo è sul server |
| Compiti di recupero al venditore | canali ammessi dal registro, non dalla sola presenza del numero |
| HubSpot | proprietà calcolate dal registro al momento della sincronizzazione: un evento vecchio non riporta un consenso revocato. Nessuna iscrizione automatica a liste o «subscription types» |
| Brevo | solo consenso email non revocato (invariato) |

Telefonate promozionali: oltre al consenso esplicito registrato, prima di chiamare numeri non ottenuti con consenso va consultato il **Registro pubblico delle opposizioni** (procedura manuale, non nel codice). Nessun invio automatico su WhatsApp o SMS: esistono solo attività manuali registrate.

## Revoca e preferenze

- Ogni email alla persona porta il link alle preferenze (`/preferenze?t=…`): identificativo della richiesta, scadenza (365 giorni) e firma HMAC; nessun dato personale nell'URL, confronto a tempo costante. La pagina mostra solo l'email mascherata e le scelte.
- Dalla pagina: attivare o revocare le promozioni email e WhatsApp, il ricontatto telefonico, opporsi a tutte le promozioni, chiedere di non essere più contattati.
- Il vecchio link `/api/consensi/revoca` resta valido per le email già inviate e ora revoca per la persona (tutti i canali, tutte le richieste).
- Il team registra un consenso solo con una prova; una revoca dal team vale per la persona.
- Ogni cambio scrive l'attività sul contatto, l'evento `consent.changed` (HubSpot) e aggiorna Brevo.

## Cookie

Banner: «No, grazie» e «Accetto le statistiche» con lo stesso peso, nessuna preselezione, GA4 caricato solo dopo il consenso, revoca dalla pagina Cookie. C'è una sola categoria facoltativa (statistiche), quindi «personalizza» coincide con accetta/rifiuta. La scelta è salvata nel browser con data; **non** è registrata sul server (problema aperto: valutare se serve una prova lato server). La pagina Cookie ora distingue il caso con GA4 configurato (prima diceva che non c'era banner).

## Problemi aperti

- Validazione professionale dei testi di `config/consent-texts.ts` e dell'informativa.
- Cancellazione in HubSpot e Brevo: manuale (la risposta della richiesta di cancellazione elenca i passaggi).
- Registro dei consensi cookie lato server: non presente.
- Revisione periodica dei consensi promozionali (`marketingReviewMonths`): parametro previsto, processo non automatizzato.
