# Stato del rilascio

Aggiornato: 12/12/2026, fine del ciclo di sviluppo.

**In breve.** Il codice per vendere è pronto e verificato nei test. Non è in produzione e nessun servizio esterno è stato collegato o provato: per aprire lunedì 14/12 servono le credenziali e la prova generale sulla beta.

## Rami e commit

| Cosa | Valore |
|---|---|
| Produzione | `claude/kalamos-studio-phase-1-6z6xyw` a `16fe696` (demo del 6 ottobre) |
| Rilascio | `release/team-demo-2026-10-14` a `1338bd6` |
| Sviluppo | `claude/proemios-complete-v1-w78xtx`, in PR verso il rilascio |
| PR di rilascio | #28 (rilascio → produzione), in bozza |
| Anteprima del rilascio | https://proemios-git-release-team-demo-2b2669-valerio-gestri-s-projects.vercel.app (richiede l'accesso a Vercel; al 12/11 senza Stripe, email e file) |
| Produzione verificata | nessuna: l'indirizzo pubblico mostra la demo |

## Fasi

| Fase | Stato |
|---|---|
| 1. Audit | fatto: `PROJECT_AUDIT.md` |
| 2. Piano | fatto: `PROJECT_AUDIT.md` §9, `LAUNCH_CHECKLIST.md` |
| 3. Implementazione P0 | fatta per ciò che non dipende da credenziali |
| 4. Test | 270 su 270 con servizi simulati: `TEST_REPORT.md` |
| 5. Correzioni | fatte: sicurezza di Next.js, analisi, punteggio |
| 6. Anteprima | build riuscita in locale; anteprima Vercel generata a ogni push |
| 7. Verifica delle integrazioni | **non eseguita**: mancano le credenziali |
| 8. Preparazione del rilascio | procedura e checklist pronte; nessun passo eseguito |
| 9. P1 non bloccanti | primo passo di MCP; il resto pianificato |
| 10. Documentazione | fatta |

## Fatto in questo ciclo

| Cosa | Livello |
|---|---|
| PR #30 unita nel rilascio (HubSpot, ruoli ritirati) | unita |
| Cartelle editoriali da 1.800 battute nel conteggio e nel preventivatore | test |
| Punteggio dei contatti configurabile, con motivi e ricalcolo | test |
| HubSpot: dati commerciali, provenienza, consenso, punteggio | test con HubSpot simulato |
| Analisi del manoscritto: output strutturato, criticità con prova, limiti, costo registrato | test con AI simulata |
| Robots per crawler AI, `llms.txt`, dati strutturati del sito | test |
| Server MCP in sola lettura, spento per impostazione | test con richieste reali del protocollo |
| Next.js 15.5.29 e aggiornamenti di sicurezza | build e test |
| Pagina di errore generale | nel codice |
| Posizionamento «Dall'idea al lettore» | nel codice |
| Migrazione `0015_lead_score_detail` (una colonna, additiva) | applicata solo nei test |

## Stato dei servizi

| Servizio | Nel codice | Test | Reale | Produzione | Cosa manca |
|---|---|---|---|---|---|
| Neon | sì | sì | beta al 12/11 | no | database di produzione, chiave API |
| Stripe | sì | sì | no | no | account e chiavi |
| Fatture in Cloud | sì | sì | no | no | collegamento, regole validate dal commercialista |
| Resend | sì | sì | no | no | dominio verificato, chiave |
| HubSpot | sì | sì | no | no | portale, token, email di Edgar |
| Analisi del manoscritto | sì | sì | no | no | chiave Anthropic, termini approvati, limiti |
| Archivio e controllo dei file | sì | sì | no | no | store Blob; antivirus o `UPLOAD_ALLOW_INSPECTED=1` |
| Sicurezza | sì | sì | — | — | zod 4 dopo il lancio; revisione legale dei testi |
| SEO | sì | sì | — | chiuso | apertura dell'indicizzazione, guide da pubblicare |

## Blocchi che richiedono il titolare

1. Token Vercel nuovo e chiave API di Neon.
2. Account Stripe e chiavi.
3. Portale HubSpot ed email HubSpot di Edgar e Alberto.
4. File dei clienti: antivirus, oppure scelta di accettare i file ispezionati (`UPLOAD_ALLOW_INSPECTED=1`).
5. Listino: conferma di quello attivo o approvazione delle tariffe nuove.
6. Commercialista: IVA e fatturazione. Legale: privacy, condizioni, cookie.
7. Visibilità del repository `Kalamos-AI` e uso del nome «Kalamos AI».
8. Sì all'unione della PR di questo ciclo nel rilascio.

## Approvazioni che ti chiederò

Unione della PR nel rilascio; ogni passo in produzione (database, migrazioni, variabili, dominio, PR #28); apertura dell'indicizzazione; attivazione di AI, fatture allo SdI e strumenti per assistenti.

## Costi ricorrenti o potenziali

Stime da verificare sui listini ufficiali: non ho attivato né acquistato nulla.

| Voce | Costo |
|---|---|
| Vercel | piano attuale. Da verificare: se il progetto è sul piano gratuito, i termini di Vercel lo riservano all'uso non commerciale e per vendere serve il piano a pagamento. I cron più frequenti di uno al giorno si evitano con un pianificatore esterno gratuito |
| Neon | piano attuale; un secondo database per la produzione |
| Stripe | commissione per transazione, secondo il metodo di pagamento |
| Resend | piano gratuito entro i limiti di invio |
| Scanner dei file | da preventivare secondo il servizio scelto |
| Anthropic | a consumo: circa 0,08–0,15 $ per analisi di un estratto; AI editoriale entro i tetti approvati (proposta: 15 $ per lavorazione, 300 $ al mese) |
| HubSpot | piano attuale; nessun upgrade richiesto dal codice |
| Fatture in Cloud | abbonamento esistente |

## Rischi residui

1. Nessuna prova con servizi reali: i primi giorni vanno seguiti dalla Diagnostica.
2. File dei clienti: senza antivirus si accettano solo TXT, oppure DOCX e PDF dopo il controllo dei contenuti attivi (`UPLOAD_ALLOW_INSPECTED=1`), che non riconosce malware noto.
3. Testi legali e regole fiscali non validati.
4. Avvisi di sicurezza aperti su zod 3 e dipendenze collegate: mitigati, correzione dopo il lancio.
5. Dodici guide non pubblicate: poca superficie per la ricerca all'apertura.
6. Tariffe ipotizzate molto diverse dal listino per il ghostwriting: da decidere prima delle campagne.

## Prossime attività

| Quando | Cosa |
|---|---|
| Subito | credenziali, beta completa, prova generale |
| 14–16/12 | produzione, primo acquisto reale, indicizzazione, campagne |
| Dopo il lancio | catalogo modificabile dall'amministrazione; report dell'analisi in PDF; pagine dei servizi nuovi approvati; pixel e conversioni; zod 4; strumenti per assistenti con accesso autenticato; Publisher Match e Amazon Intelligence con fonti verificate; referral |

## 13 dicembre 2026 · Anteprima per autori

Il ramo `codex/mvp-autori` parte dalla modifica ai controlli dei file (#32). Non modifica il ramo di produzione. La beta è destinata al collaudo interno con dati di fantasia.

- Se l’analisi online è spenta, la pagina di lettura misura solo il brano nel browser (30–8.000 parole, massimo 80.000 caratteri). Il passaggio alla stima usa unicamente il numero complessivo dichiarato. Il report si può stampare. Nessun giudizio narrativo o modello remoto.
- La stima utilizza il listino esistente. Si può salvare in PDF tramite la finestra di stampa del browser. Se il server non riceve richieste, non viene presentato un modulo di raccolta dati.
- Con `PROEMIOS_INTAKE_ONLY=1` solo in Preview, database migrato e configurazione di autenticazione valida, contatti e preventivi di prova vengono registrati in Postgres. La proposta è sempre una stima. Il codice non mette in coda email per queste richieste, non emette token di collegamento e non attiva acquisti. Il riferimento mostrato corrisponde ai primi otto caratteri dell’ID del preventivo o del contatto.
- Verificare su un database isolato con `npm run db:migrate` oppure una singola build con `RUN_MIGRATIONS_ON_PREVIEW=1`. Riportare la variabile a 0 e verificare la tabella delle migrazioni. Nessuna modifica automatica in produzione.
- Per tornare indietro ripristinare il deployment precedente del ramo di prova. Disattivare la modalità di raccolta e ridistribuire. Non cancellare i dati durante il ripristino.
- Verifica locale con 275 test e servizi esterni simulati. La configurazione e il collaudo di Stripe, HubSpot, Resend, Fatture in Cloud e dell’analisi IA restano separati. La prova locale non certifica alcuna consegna reale.

### Prove della beta e limiti

Su un telefono simulato a 390 px, nella prima anteprima del ramo, la lettura del brano di esempio ha contato 60 parole e il preventivo ha usato 50.000 parole dichiarate per il romanzo completo. La stima del solo editing standard è risultata pari a 950 € IVA esclusa. Nessun caricamento del brano. L'invio online era disattivato.

La prova HTTP locale con database temporaneo ha dato 201 su preventivo, ripetizione del preventivo con la stessa chiave e modulo di contatto. Sono risultati un preventivo, due richieste, una trattativa e zero email in coda. Per il server temporaneo di collaudo sono stati usati separatamente PGlite 0.5.8 e pglite-socket 0.2.11. Le dipendenze del progetto non sono cambiate.

Quando il server è scollegato, la proposta include un messaggio copiabile, senza recapiti o testo del libro. Il riepilogo del servizio singolo è deduplicato. Non è stato attivato alcun canale di invio.
