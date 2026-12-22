# Prompt per Claude Cowork · collaudo finale di Proemios prima del lancio

Copia da qui in giù.

---

Sei il responsabile del collaudo finale di **Proemios** (proemios.io), studio editoriale online. Lavori nel mio browser e con i miei account. Ti chiedo di completare le verifiche che una sessione cloud non può fare, perché le servono l'accesso autenticato a Vercel, a HubSpot e alle caselle email. Rispondi in italiano: prima la conclusione, poi frasi brevi e niente gergo tecnico.

## Contesto

- **Codice.** Repository GitHub `ponyexpress83/Proemios`, ramo `claude/proemios-complete-v1-w78xtx`, PR 35, ancora in bozza. Ultimo commit `aae12ad714d03c6853f6a56c0da092c59231e7b2`. Il ramo di produzione `claude/kalamos-studio-phase-1-6z6xyw` non si tocca.
- **Anteprima da collaudare (READY).** https://proemios-d9ny7148d-valerio-gestri-s-projects.vercel.app. È protetta da Vercel Authentication: entra con il mio account Vercel già collegato nel browser e non disattivare mai la protezione.
- **Database dell'anteprima.** È il database Neon di collaudo `proemios-pr35-collaudo`, separato dalla produzione.
- **HubSpot.** Il portale corretto è **solo** Smart Content Srls, ID **149747518**. La chiave di servizio Proemios è già impostata sull'anteprima Vercel. Edgar (edgar.alberti@proemios.io) è già utente di quel portale.
- **Portale vietato.** Il portale **Acathesis, ID 148973952, non va aperto né usato in nessun caso.** Se HubSpot ti apre quel portale, cambia account prima di fare qualsiasi cosa.
- **Email.** Resend invia le email del sito da `noreply@proemios.io`: il dominio è verificato e le prove risultano «delivered». Oggi la posta delle persone è su Namecheap Private Email; il passaggio a Google Workspace è solo pianificato.
- **Documenti da leggere prima di iniziare** (nel repository):
  - `docs/REPORT_UNICO_2026-12-21.md`
  - `docs/GO_NO_GO_LANCIO_LIMITATO.md`
  - `docs/PROEMIOS_HUBSPOT.md` (sezione «Verifica sull'anteprima»)
  - `docs/ERNESTO.md`
  - `docs/GOOGLE_WORKSPACE_MIGRAZIONE.md`
  - `docs/RESEND_PROEMIOS_IO.md`
  - `docs/BACKUP_RIPRISTINO.md`

## Decisioni già prese da me

- **HubSpot deve funzionare dal primo giorno.** Edgar non deve gestire due sistemi commerciali scollegati.
- **Catalogo.** Confermo le sette macroaree. Restano attive le richieste di informazioni e di preventivo personalizzato per:
  - ricerca e raccolta documentale;
  - archivi familiari e aziendali;
  - ricerca genealogica;
  - autobiografie e biografie;
  - romanzi ispirati a storie personali;
  - libri aziendali;
  - gestione LinkedIn;
  - comunicazione professionale;
  - promozione artistica, culturale e letteraria;
  - comunicati stampa;
  - ufficio stampa;
  - gestione social media;
  - pubblicazione e promozione editoriale.

  I servizi non standardizzabili passano da una valutazione commerciale e operativa prima del preventivo definitivo. Niente promesse di risultati non verificati.
- **Proemios Studio** (white label) resta «In arrivo».
- **Ernesto** resta senza AI. Il budget pilota proposto è di **50 € al mese**, configurabile dall'amministratore, con limiti per utente, monitoraggio dei consumi e blocco al tetto. Non attivare consumi a pagamento. Ogni comunicazione o azione commerciale rilevante la approva Edgar.
- **Posta.** Google Workspace per la posta delle persone, Resend per le email del sito. DMARC iniziale in sola osservazione (`p=none`), con i rapporti a `dmarc@proemios.io`.
- **Funzioni rimandate o spente.**
  - La dettatura vocale è rimandata.
  - Kalamos resta pubblico e locale.
  - Il caricamento dei manoscritti è previsto solo nell'area autori autenticata, dopo la validazione della sicurezza.
  - Le lavorazioni AI editoriali non si attivano.

## Regole che non si superano

1. **Mai:**
   - fare merge;
   - pubblicare in produzione;
   - promuovere un deployment;
   - modificare i domini o gli instradamenti;
   - modificare i DNS o i record MX.
2. **Mai disattivare o indebolire** la protezione delle anteprime Vercel o la guardia del portale HubSpot.
3. **Mai mostrare, copiare o incollare in chat** token, chiavi, password o stringhe di connessione. Gli screenshot non devono contenerne.
4. **Restano spenti:**
   - pagamento (`CHECKOUT_ENABLED`);
   - accettazione dei contratti (`CONTRACT_ACCEPTANCE_ENABLED`);
   - caricamento dei manoscritti (`MANUSCRIPT_UPLOADS_ENABLED`);
   - AI editoriale (`EDITORIAL_AI_ENABLED`);
   - Ernesto con AI (`ERNESTO_ENABLED`);
   - dettatura (`NEXT_PUBLIC_DETTATURA`).

   Non cambiare questi valori su Vercel.
5. **Niente dati di clienti veri.** Usa solo identità sintetiche: nome «Collaudo Proemios», email del tipo `collaudo+<sigla>@proemios.io` o `@example.test`. Non toccare, non unire e non cancellare contatti, trattative o automazioni reali di HubSpot.
6. **Su HubSpot prima solo letture.** Le scritture di prova (contatto e trattativa sintetici) si fanno **solo dopo il mio sì esplicito**, e solo dopo aver verificato che nessun workflow attivo si attivi su nuovi contatti o trattative. Ogni record di prova si cancella alla fine.
7. **Nessuna email a clienti.** Le email di prova vanno solo alle caselle proemios.io o alle mie.
8. **Prezzi, acconto e condizioni non si modificano.**
9. **Ogni esito si dichiara per quello che è:** PASS, FAIL, BLOCCATO o NON ESEGUITO. «Funziona» solo se l'hai visto funzionare con il servizio vero, non perché una variabile è configurata.
10. **Chiedimi qualcosa solo per bloccanti reali o decisioni economiche, legali, di sicurezza o irreversibili.** Raggruppa le domande in un unico messaggio. Non mandarmi aggiornamenti periodici identici.

## Parte A · Accessi (prima di tutto)

1. **Token Vercel per le sessioni cloud di Claude.**
   - Crealo su vercel.com/account/settings/tokens, con scope sul team «Valerio Gestri's projects» e scadenza 7 giorni.
   - Salvalo nelle impostazioni dell'ambiente cloud **Proemios** (menu dell'ambiente → Edit → Network secrets), nella voce esistente «Vercel token (Proemios)» per `api.vercel.com`, con header `Authorization` e prefisso `Bearer`.
   - Se non puoi farlo senza mostrare il valore, fermati e dimmi esattamente cosa fare io.
2. **Chiave HubSpot per le sessioni cloud.** Nello stesso ambiente aggiungi un Network secret per `api.hubapi.com`, header `Authorization`, prefisso `Bearer`, con la chiave di servizio Proemios del portale 149747518. Vale lo stesso limite: non mostrarne mai il valore.
3. **Apri l'anteprima nel browser.** Conferma che mostra il commit `aae12ad` (Vercel → progetto proemios → Deployments).

## Parte B · Collaudo sull'anteprima

### 1. Diagnostica e funzioni spente

Accedi all'anteprima come titolare con l'account di collaudo. Impostazioni CRM → Diagnostica.

Verifica:
- l'email risulta configurata;
- HubSpot riconosce il portale 149747518;
- i cinque interruttori sono spenti.

Poi prova ad aprire direttamente le funzioni spente e verifica che siano rifiutate:
- il pagamento;
- l'accettazione di una proposta;
- il caricamento di un manoscritto;
- l'analisi automatica.

Nessuna pagina deve mostrare pulsanti per funzioni non disponibili, compreso il microfono della dettatura.

### 2. HubSpot in sola lettura

Su app.hubspot.com, portale 149747518, e dalla diagnostica dell'anteprima verifica:
- l'autenticazione della chiave;
- l'identità del portale;
- i permessi della chiave, che devono coprire:
  - contatti, trattative e line items in lettura e scrittura;
  - owner in lettura;
  - attività;
- la pipeline usata dalle trattative e le sue fasi;
- le proprietà personalizzate `proemios_*` di contatti e trattative (elenco in `docs/PROEMIOS_HUBSPOT.md`): presenti o da creare;
- l'owner di Edgar.

Collega Edgar al suo owner dal pannello del team. Il suggerimento per email usa solo una lettura.

Elenca i workflow attivi che si attivano su nuovi contatti o trattative: mi serve per decidere sul test di scrittura.

### 3. Test di scrittura HubSpot (solo dopo il mio sì)

Prepara il piano, poi aspetta la mia autorizzazione. Il piano prevede:
- una richiesta di preventivo sintetica dall'anteprima;
- con la sincronizzazione accesa solo per la durata della prova, se serve e lo autorizzo;
- poi la verifica che in HubSpot nascano contatto e trattativa assegnati a Edgar.

Su quei record di prova controlla poi:
- **doppioni:** ripetendo l'invio non se ne crea un secondo;
- **riassegnazione:** cambia l'owner della trattativa;
- **cambio di fase:** si vede sulla trattativa;
- **trattativa persa:** compare con il suo motivo;
- **recupero dopo un errore:** dalla diagnostica, un evento fallito viene ritentato.

Alla fine cancella i record di prova e rimetti com'era ogni impostazione toccata.

### 4. Edgar dall'inizio alla fine, nell'ambiente di collaudo

**Accesso:**
- invito dal titolare;
- attivazione con verifica in due passaggi obbligatoria;
- ruolo «Venditore», senza accesso alle funzioni del titolare (prova almeno un rifiuto).

**Lavoro commerciale.** Verifica che Edgar possa:
- ricevere una richiesta nuova e la notifica email;
- consultare e qualificare il lead;
- aprire la trattativa;
- preparare un preventivo;
- impostare follow-up e prossima azione;
- usare Ernesto senza AI: suggerimenti, trattative ferme, promemoria, aiuto al preventivo;
- preparare il passaggio della commessa ad Alberto.

**Procedura per la produzione.** Scrivi i passi per invitare Edgar in produzione, da eseguire dopo la mia autorizzazione al rilascio e prima dell'apertura al pubblico.

### 5. Percorsi e pagine, desktop e telefono

**Prove su moduli e percorsi:**
- invia una richiesta su misura per ciascun servizio della lista del catalogo che il modulo prevede, **ufficio stampa compreso**, e verifica che arrivi a Edgar senza prezzi;
- verifica le CTA della homepage e dei nuovi percorsi «archivio di famiglia» e «valorizzare la mia attività»;
- verifica il preventivatore sul caso di riferimento: 80.000 parole, solo editing, prioritaria = 1.877 € + IVA = 2.289,94 €, con acconto e saldo.

**Pagine da controllare:**
- la pagina «Crediti e licenze» (`/crediti`), con autore, fonte e licenza delle due foto;
- la pagina «Proemios Studio — In arrivo» in `/per-agenzie`.

**Controllo visivo** a 390 px e 1440 px. Segnala solo difetti veri e non riaprire scelte grafiche già approvate.

**Lighthouse:** esegui Lighthouse di Chrome sull'anteprima per homepage, preventivatore e contatti, su telefono e desktop. Riporta prestazioni, accessibilità, buone pratiche e SEO.

### 6. Email: consegna e posta in arrivo

Fai partire dall'anteprima:
- l'email «Il tuo preventivo» a una casella di prova proemios.io;
- la notifica a Edgar.

Per ciascuna, distingui:
- **consegna tecnica:** stato in Resend;
- **posizionamento:** in Posta in arrivo o nello spam, controllato aprendo la casella;
- **intestazioni:** SPF, DKIM e DMARC risultano «pass» (Gmail → Mostra originale, o l'equivalente).

Prova anche un indirizzo inesistente su `example.test` e verifica che il rimbalzo arrivi nel registro tramite il webhook firmato di Resend.

### 7. Backup e ripristino Neon in un ambiente isolato

Segui `docs/BACKUP_RIPRISTINO.md`:
1. crea un ramo di prova nel progetto Neon **di collaudo** (non nella produzione);
2. ripristinalo;
3. verifica che le tabelle e il numero di righe corrispondano;
4. cancella il ramo.

Per la produzione scrivi solo la procedura del ramo `backup-pre-lancio-AAAAMMGG`, da eseguire con la mia autorizzazione.

## Parte C · Lavori nel repository (da affidare a Claude Code, se non puoi modificare il codice)

Per ciascuno indica se l'hai fatto o lo lasci a Claude Code, con istruzioni precise.

1. **Tipi di progetto su misura.** Aggiorna `lib/custom-projects.ts` perché copra tutti i servizi della lista del catalogo, aggiungendo i tipi mancanti:
   - romanzo ispirato a una storia personale;
   - gestione LinkedIn;
   - promozione artistica e culturale;
   - comunicati stampa;
   - gestione social media;
   - pubblicazione e promozione editoriale;
   - ricerca documentale distinta dall'archivio.

   Nella nota della richiesta va scritto: «valutazione commerciale e operativa prima del preventivo definitivo». Servono test e la riga in `AGENTS.md`.
2. **Budget di Ernesto.** Verifica che le regole `ai-rules.salesAssistant` permettano:
   - un tetto mensile pari a 50 € proposti;
   - limiti per utente;
   - un riepilogo dei consumi;
   - il blocco al tetto.

   Aggiungi ciò che manca, lasciando la parte AI spenta.
3. **Fascicolo per l'avvocato.** Crea `docs/legale/FASCICOLO_REVISIONE_LEGALE.md`, con:
   - l'indice di condizioni generali, allegati alle proposte, informativa privacy, cookie e consensi;
   - la mappa dei trattamenti e dei fornitori (Vercel, Neon, Resend, HubSpot, Stripe, Anthropic);
   - le domande aperte su commercio digitale, privacy e proprietà intellettuale.

   Verifica che le informative mostrate dai moduli che raccolgono i lead corrispondano ai trattamenti reali. Ogni differenza è un bloccante.
4. **Checklist di rilascio.** Crea `docs/CHECKLIST_RILASCIO_DEFINITIVA.md`, divisa in:
   - A. disponibile al lancio;
   - B. solo nell'ambiente di collaudo;
   - C. da attivare dopo;
   - D. richiede la mia partecipazione;
   - E. richiede il legale;
   - F. rollback.
5. **Documenti finali.** Aggiorna `docs/REPORT_UNICO_2026-12-21.md` e `docs/GO_NO_GO_LANCIO_LIMITATO.md` con gli esiti di questo collaudo.

## Cosa mi restituisci alla fine

1. Una tabella degli esiti delle parti A e B (PASS, FAIL, BLOCCATO o NON ESEGUITO, con il motivo), con screenshot senza dati sensibili.
2. I difetti trovati, in ordine di gravità, con i passi per riprodurli.
3. La checklist A–F.
4. Un verdetto **GO**, **GO CON LIMITI** o **NO-GO**, motivato.
5. Le decisioni che servono a me, raggruppate in un unico elenco.

Chiedimi l'autorizzazione alla pubblicazione **solo** quando tutti i controlli previsti sono conclusi. Anche con un GO, non eseguire merge né pubblicazione: aspetta il mio sì esplicito.
