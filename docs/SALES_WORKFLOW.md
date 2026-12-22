# Flusso commerciale

Data: 12/12/2026. Come un contatto diventa cliente con il minimo intervento del titolare. Dettagli: `PROEMIOS_HUBSPOT.md`, `PERCORSO_DI_ACQUISTO.md`, `CRM_OPERATIVO.md`.

## Chi fa cosa

| Dove | Cosa |
|---|---|
| **HubSpot** (Edgar e i commerciali) | contatti, trattative, attività, chiamate, email commerciali, marketing |
| **Proemios** | richieste dal sito, preventivi con prezzo di listino, contratti, pagamenti, fatture, produzione, provvigioni |

Il commerciale lavora in HubSpot e apre Proemios solo per preparare una proposta con prezzo o per controllare un pagamento.

## Percorso

| Passo | Chi | Cosa succede | In HubSpot |
|---|---|---|---|
| 1. Richiesta | cliente | preventivatore, analisi del manoscritto, modulo contatti o inserimento a mano | contatto con origine, UTM e consenso; trattativa nella prima fase con servizi, lunghezza, totale e punteggio; attività «Primo contatto» entro 4 ore lavorative |
| 2. Qualifica | commerciale | legge punteggio e motivi, contatta il cliente | note e attività del commerciale |
| 3. Proposta | commerciale | i servizi singoli a prezzo fisso si comprano da soli; editing, correzione e percorsi completi diventano acquistabili quando il commerciale conferma la proposta | — |
| 4. Contratto | cliente | scheda d'ordine, condizioni, accettazioni; contratto in PDF via email | fase «contratto accettato», importo, prossima azione «seguire il pagamento» |
| 5. Acconto | cliente | checkout Stripe; conferma dal webhook firmato; nasce il progetto | trattativa vinta, righe d'ordine, attività per la produzione |
| 6. Produzione | Alberto e gli editor | passaggio, assegnazione, lavorazione, consegne, revisioni | stato della produzione sulla trattativa |
| 7. Saldo | cliente | checkout del saldo; poi la consegna definitiva | incasso registrato |

### Con o senza videocall

Il preventivatore decide il primo passo e lo dice al cliente e al commerciale (`MVP_COMMERCIALE.md`):

- **Senza videocall**: progetto standard con imponibile sotto la soglia (proposta: 2.000 €). Il commerciale verifica la fattibilità e manda la proposta da confermare. La call resta disponibile se il cliente la chiede.
- **Colloquio di approfondimento**: ghostwriting, memoir e biografie, bozze incomplete, oppure imponibile dalla soglia in su.

In HubSpot il percorso è nella descrizione della trattativa e nel prossimo passo; l'attività «Primo contatto» lo riporta insieme a valore, servizi aggiuntivi e lavorazione richiesta.

Se il cliente ha chiesto «solo lavorazione umana», sul progetto le lavorazioni AI non partono.

## Punteggio dei contatti

Ogni richiesta ha un punteggio da 0 a 100, una fascia e i motivi (Impostazioni CRM → Punteggio contatti; regola `lead-score-rules`, versionata).

| Fascia | Punti | Cosa fare |
|---|---|---|
| Priorità alta | 80–100 | chiamare o scrivere oggi |
| Priorità media | 50–79 | scrivere entro la scadenza e proporre il passo successivo |
| Da qualificare | 0–49 | capire progetto, tempi e budget |

Pesi proposti (da approvare): richiesta ricevuta 10; telefono 10; chiede di essere ricontattato 15; progetto completo 10; testo consistente 10; più servizi 10; tempi prioritari 10; nota dettagliata 5; preventivo generato 10; budget compatibile 15; preventivo accettato 20; pagamento avviato 20.

- Il punteggio si ricalcola quando il cliente accetta il preventivo o avvia il pagamento.
- Un budget più basso del preventivo non toglie punti: il motivo suggerisce una configurazione più contenuta, non uno sconto.
- Non usa età, genere, luogo o altri dati personali irrilevanti.
- Il budget dichiarato oggi non è un campo del preventivatore: il segnale si attiva quando lo si raccoglierà.

## Consulenze e chiamate

Regole proposte nel prompt di lancio, **da approvare**: oggi il sistema non le applica in automatico.

| Caso | Regola proposta |
|---|---|
| Ordini standard di piccolo importo | acquisto diretto dal sito |
| Preventivi sotto 2.000 € | assistenza scritta e ricontatto; chiamata solo con una concreta intenzione di acquisto |
| Preventivi da 2.000 € | chiamata commerciale gratuita |
| Progetti complessi (ghostwriting, memoir, bozze) | il team legge i materiali prima della proposta definitiva: già applicato |
| Consulenza editoriale approfondita | servizio a pagamento, non a listino oggi |
| Riunione di avvio | dopo l'acconto e il contratto: già applicato |

Il link per prenotare una chiamata si imposta con `NEXT_PUBLIC_CALENDAR_URL`.

## Provenienza dei contatti

| Fonte | Come entra |
|---|---|
| Sito, preventivatore, analisi | automatico, con UTM, pagina di arrivo e referrer |
| Campagne Meta e Google | parametri UTM e link tracciati |
| Email, telefono, fiere, referral | inserimento a mano in Proemios o in HubSpot |
| Marketplace (Addlance) | inserimento a mano, con riferimento esterno per non importare due volte. Nessuno scraping |
| ChatGPT | gli strumenti per assistenti sono informativi e portano al preventivo del sito: non creano contatti |
| Elenchi esistenti | importazione autorizzata da CSV |

Se HubSpot non risponde il contatto resta comunque in Proemios e si sincronizza al giro successivo.

## Provvigioni

- Maturano solo sugli incassi verificati, mai sui preventivi. Rimborsi e contestazioni generano storni.
- Il commerciale vede previste, maturate, trattenute e pagate in «Le mie vendite».
- La percentuale si approva in Regole economiche. Il 15% ipotizzato non è impostato.

## Cosa manca per Edgar

1. Portale HubSpot di Proemios, oppure pipeline dedicata in quello di ProntoSito.
2. Edgar invitato in HubSpot e in Proemios **con la stessa email**: così le trattative gli si assegnano da sole.
3. `HUBSPOT_SALES_OWNER_EMAIL` con la sua email. Alberto non usa HubSpot: riceve il passaggio in Proemios.
4. Percentuale di provvigione approvata.
