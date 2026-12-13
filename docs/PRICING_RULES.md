# Regole dei prezzi

Data: 12/12/2026. Il prezzo lo calcola solo il server, con codice deterministico: `lib/pricing.ts` applica i numeri di `config/pricing.ts`. Il browser, l'AI e gli strumenti per gli assistenti non decidono né trasmettono prezzi.

**Nessuna tariffa è stata modificata in questo ciclo.** Le tariffe a cartella del prompt di lancio sono ipotesi: sotto sono confrontate con il listino attivo e aspettano la tua approvazione.

## Listino attivo

Importi in euro, IVA esclusa.

| Voce | Regola |
|---|---|
| Editing | a parola, per fasce: 0,022 fino a 40.000 parole; 0,019 fino a 80.000; 0,016 fino a 120.000; 0,014 oltre |
| Correzione di bozze | a parola: 0,010 / 0,009 / 0,008 / 0,007 sulle stesse fasce |
| Sconto volume (editing e correzione) | 5% da 80.000 parole, 8% da 120.000 |
| Impaginazione | a scaglioni di pagine (300 parole per pagina): 250 fino a 120 pagine; 400 fino a 250; 600 fino a 400; 850 oltre |
| EPUB | 120 |
| Copertina | 350 |
| Pubblicazione su Amazon KDP | 200 |
| Assistenza ISBN | 90 (il costo dell'ISBN è a parte) |
| Scheda Amazon | 150 |
| Ghostwriting | 0,16 a parola finale; ×0,85 con molto materiale, ×1,2 con poco; minimo 3.000 |
| Extra del pacchetto Signature | strategia di lancio 900; assistenza dopo la pubblicazione 350; giro di revisione aggiuntivo 300 |
| Urgenza | +30% sul totale dei servizi |
| Minimo di progetto | 149 |
| Acconto | 40% del totale (`DEPOSIT_RATE`) |

## Come nasce un preventivo

1. Il cliente indica tipo di opera, stato del testo, lunghezza, servizi e tempi.
2. Il server valida i dati (`pricingInputSchema`) e calcola tre pacchetti: Essenziale, Consigliato, Signature. Con «solo un servizio» calcola quella sola lavorazione.
3. Il preventivo salvato registra la versione del listino. Prima del checkout il server ricalcola l'importo: un prezzo modificato dal browser viene rifiutato (verificato nei test).
4. IVA e condizioni di pagamento vengono dalla regola fiscale approvata, non dal listino.
5. Gli sconti esistono solo entro la regola d'acquisto (`purchase-rule`): oggi 0% per il venditore senza approvazione, 20% al massimo con approvazione.

## Lunghezza del testo

Il sito mostra quattro unità: parole, battute spazi inclusi, cartelle editoriali e pagine (`lib/length.ts`).

- **Cartella editoriale: 1.800 battute, spazi inclusi.** Non è una pagina di Word.
- Dal file o dal testo incollato il conteggio è esatto.
- Dal solo numero di parole è una stima dichiarata («circa»): 6 battute per parola, cioè 300 parole per cartella.
- Il prezzo si calcola ancora sulle parole. Passare a un prezzo per cartella è una modifica del listino e richiede approvazione.

## Confronto con le tariffe ipotizzate

Per confrontare, il listino a parola è convertito a 300 parole per cartella.

| Servizio | Ipotesi del prompt | Listino attivo | Differenza |
|---|---|---|---|
| Correzione di bozze | 2,50 €/cartella | 2,10–3,00 €/cartella secondo la lunghezza | in linea |
| Editing leggero | 3,50 €/cartella | non esiste come voce: il listino ha un solo editing | servizio nuovo |
| Editing approfondito | 6,00 €/cartella | 4,20–6,60 €/cartella | in linea sui testi brevi, più alto sui lunghi |
| Ghostwriting | 18 €/cartella | circa 41–58 €/cartella, minimo 3.000 € | **l'ipotesi è meno della metà** |
| Copertina | da 249 € | 350 € | −101 € |
| Impaginazione | da 199 € | da 250 € | −51 € |
| eBook | da 99 € | 120 € | −21 € |
| Assistenza KDP | da 199 € | 200 € | in linea |
| Ricerca editori, ufficio stampa, piano social, book trailer, landing page, sito autore, identità visiva, consulenza editoriale | da 69 a 799 € | **non a listino** | servizi nuovi |

## Cosa serve per attivare tariffe o servizi nuovi

1. La tua approvazione scritta di ogni tariffa, con unità di misura e prezzo minimo.
2. Per ogni servizio nuovo: chi lo eroga, in quanto tempo, quante revisioni include e quanto costa a noi. Senza questi dati non si calcola il margine.
3. Per ghostwriting, ufficio stampa e campagne: i limiti del servizio da scrivere in pagina (nessuna garanzia di pubblicazione, vendite o copertura).
4. Il trattamento IVA di ogni servizio, validato dal commercialista.

Solo dopo si aggiornano `config/pricing.ts`, le pagine dei servizi e i test.

## Catalogo modificabile dall'amministrazione

Dall'amministrazione si gestiscono:

- i **servizi aggiuntivi** del preventivatore (Impostazioni CRM → Servizi aggiuntivi, regola `service-catalog`): nome, descrizione, prezzo IVA esclusa a forfait o a cartella, visibilità, e la soglia oltre la quale il percorso prevede un colloquio. Un servizio senza prezzo compare «su preventivo». La proposta iniziale non contiene prezzi: vanno inseriti e approvati dal titolare;
- i pacchetti dei link di vendita (Impostazioni CRM → Catalogo), le regole d'acquisto, gli sconti e le provvigioni.

Il calcolo dei servizi aggiuntivi è in `lib/service-catalog.ts`: forfait, oppure prezzo a cartella per le cartelle stimate del testo; IVA dalla regola fiscale in vigore. Ogni preventivo salva righe, prezzi e versione del catalogo di quel momento (`quotes.request_details`).

I prezzi unitari dei servizi principali (editing, correzione, impaginazione, copertina, EPUB, KDP, ISBN, scheda Amazon) stanno ancora nel codice.

Portarli nel database con storico e approvazione richiede 3–4 giorni e tocca il motore dei prezzi: è pianificato dopo il lancio (P1), per non mettere a rischio preventivi e checkout a due giorni dall'apertura.

## Provvigioni

- La provvigione matura solo sugli incassi verificati da Stripe, mai sui preventivi.
- Rimborsi e contestazioni generano storni.
- Percentuale e base si impostano in Regole economiche (`commission-rule`). Il 15% ipotizzato per il commerciale va approvato lì: nessun valore predefinito è stato cambiato.
