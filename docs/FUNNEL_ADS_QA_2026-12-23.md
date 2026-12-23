# Candidato operativo pre-Ads, 23 dicembre 2026

Branch isolato da collaudo/esiti-2026-12-21 (non dal ramo showcase congelato). No promozione o migrazioni automatiche. Git deployment disabilitato su questo branch.

## Codice
- Kalamos primo ingresso, preventivo alternativo; conteggio trasferito solo su conferma del manoscritto completo. Moduli e checkout visibili solo quando configurati.
- CTA email/WhatsApp Business e calendario configurato sopra soglia del catalogo. Non inventare rate, sconti o condizioni contrattuali.
- Sincronizzazione HubSpot server-side: eventi di checkout avviato, scaduto, fallito e sospeso da almeno 24 ore oltre all'incasso verificato. Proprietà proemios_checkout_stato e proemios_checkout_aggiornato, nessun cambio a vinto da eventi UI. Non sovrascrivere pagamenti già incassati con eventi obsoleti. Attribuzione UTM senza query arbitrarie o referrer completi.
- Ricevuta di servizio con avviso di festività, copia al titolare configurato senza doppioni, nessun invio promozionale automatico aggiunto. WhatsApp risposta automatica richiede configurazione esterna.
- Primo evento pubblico non saltato da sincronizzazione iniziale; impostare HUBSPOT_SYNC_FROM alla data di avvio autorizzata per assicurare copertura completa.

## Gate lancio: NO-GO finché non verificati
- Dominio pubblico effettivamente assegnato alla release operativa e raggiungibile; DB e migrazioni collaudati con backup.
- Resend mittente verificato, invio di prova, destinatari reali Edgar e Valerio, responsabile Alberto.
- HubSpot: token e ID *portale Proemios*, non Acathesis; autorizzazioni minime, pipeline, proprietà, owners, cron frequente, prova e riconciliazione end-to-end.
- Stripe/PayPal: disponibilità effettiva, checkout sandbox, webhook, contratto, ordine, operazioni. Non attivare pagamenti/AI/upload se non collaudati.
- Pixel HubSpot e Ads opzionali solo dopo verifica ID, consenso, informativa e configurazione del provider; non duplicare form o eventi; non trasmettere manoscritti. GA4 già predisposto.
- WhatsApp Business: attivare messaggio di assenza e verificare accesso condiviso Edgar/Valerio; calendario e disponibilità effettivi. Sconti/rate soltanto dopo autorizzazione economica e verifica provider.
- Ads: massimo 20 euro/giorno, massimo complessivo 100 euro iniziali; budget non sufficiente alla soglia pubblicizzata di 500 euro per il credito. Nessuna attivazione prima del GO e della verifica dell'account.

## Ripresa del collaudo serale (23/12/2026)
- Account Ads Proemios: logo completato, fatturazione ancora da impostare (la schermata indica preautorizzazione temporanea di 4,50 EUR); nessuna campagna attiva e nessuna sorgente di conversione. Non contabilizzare il credito pubblicitario finché non è visibile e applicabile.
- Portale HubSpot verificato nell'interfaccia: Smart Content Srls, utente `info@proemios.io`, ID `149747518`. Il codice di tracking del portale non è installato. Il CRM server-side non richiede questo script: non aggiungerlo globalmente senza revisione del consenso, dell'informativa e della CSP. Anche GA4 è predisposto ma la CSP corrente non consente i domini Google; da collaudare prima di attivare.
- Sincronizzazione: uno schema HubSpot incompleto o una risposta 401/403/412 arresta ora il cursore senza consumare l'evento. Serve verificare che tutte le proprietà `proemios_*` siano presenti; dopo la correzione il lavoro riprende dalla coda. Nessun aggiornamento automatico a vinto dal tracking del browser.
- La connessione Vercel deve essere riautenticata prima di verificare la preview, le variabili e gli alias. Non promuovere o attivare pagamenti/Ads in assenza dei gate sopra.

## Verifica successiva del portale
- HubSpot Smart Content Srls: chiave di servizio esistente «Proemios CRM», creata il 21/12/2026. Ambiti contatti, trattative, line items, owners e schemi presenti. Non creare una seconda chiave. Configurare il token sensibile nel progetto Vercel, solo anteprima del ramo operativo, con HUBSPOT_PORTAL_ID=149747518. Non copiare segreti in documentazione o codice. HUBSPOT_SYNC_PREVIEW rimane disattivato con dati reali.
- Il calendario è proposto sul risultato del preventivo secondo la soglia del catalogo, non sulla pagina contatti generica. Il preventivatore è il percorso principale; assistenza, progetti speciali e richieste generiche mantengono il form e il canale WhatsApp configurato.
- Il logo Ads risulta approvato. Fatturazione ancora richiesta e nessuna promozione attiva restituita dall'account alla verifica.
- PayPal Business: checkout non attivo nel ramo operativo; non sostituire i record Stripe con identificativi PayPal fittizi. Serve nuova implementazione Orders v2, verifica merchant/currency/amount, cattura idempotente, verifica firma webhook e migrazione schema. Nessun addebito o avvio campagna finché manca il collaudo.
