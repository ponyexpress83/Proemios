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
