# Posta di proemios.io: passaggio a Google Workspace

Stato al 21/12/2026: **piano, niente eseguito**. Oggi la posta ordinaria arriva su Namecheap Private Email (MX personalizzati su Namecheap). Resend è verificato sul sottodominio `send` e funziona. Nessun record è stato cambiato da questo lavoro.

## Chi fa cosa

| Canale | Strumento | Cosa passa |
|---|---|---|
| Posta ordinaria delle persone (Valerio, Edgar, Alberto, info@) | Google Workspace | scrittura e risposta a mano |
| Email automatiche del sito (preventivi, notifiche, recupero password) | Resend, da `noreply@proemios.io` | solo messaggi transazionali; `reply-to` verso la casella della persona competente |
| Conversazioni commerciali | HubSpot, con la casella Google di Edgar collegata | storico dei contatti con i clienti |
| Lavoro operativo (fascicolo, versioni, approvazioni) | Proemios Studio | niente manoscritti in allegato email |

## Passi, in ordine

1. **Creare gli utenti in Workspace** con gli stessi indirizzi di oggi (`edgar.alberti@proemios.io`, …). Verificare il dominio in Workspace con un record **TXT** di verifica: è un record in più e non tocca la posta.
2. **Copiare la vecchia posta** con lo strumento di migrazione di Workspace (Console di amministrazione → Migrazione dei dati → IMAP, server `mail.privateemail.com`, porta 993). Le password delle caselle si inseriscono solo lì, mai in chat o nel repository.
3. **Lasciare attiva Private Email** fino a migrazione finita e controllata (almeno 30 giorni dopo il cambio degli MX), per i messaggi in transito.
4. **Cambiare gli MX della radice** verso Google (`smtp.google.com`, priorità 1, valore indicato dalla console al momento): solo con l'autorizzazione di Valerio, in un orario tranquillo. Prima si abbassa il TTL a 300 secondi, un giorno prima.
5. **SPF della radice**: un solo record, `v=spf1 include:_spf.google.com ~all`. Resend non va aggiunto qui, perché usa il sottodominio `send`.
6. **DKIM di Google**: si genera in Console → Gmail → Autentica email e si pubblica come `google._domainkey`. Non ha conflitti con `resend._domainkey`.
7. **DMARC**: si parte con `p=none` e una casella per i rapporti (decisione aperta), poi si passa a `quarantine` dopo qualche settimana di rapporti puliti.
8. **HubSpot**: si collega la casella Google di Edgar (Impostazioni → Posta in arrivo), solo sul portale Smart Content Srls (149747518).
9. **Prova**: una email da fuori verso ogni casella, una risposta, e un preventivo di prova dal sito con risposta a `reply-to`. Si controlla che arrivi in Posta in arrivo, non nello spam.

## Cosa non si tocca

- I record di Resend: `resend._domainkey` (TXT), MX e TXT su `send`, `rsend` (CNAME).
- Gli MX attuali, finché Valerio non autorizza il passo 4.
- Nessun secondo record SPF sulla radice.

## Rientro

Se dopo il cambio la posta non arriva: rimettere i vecchi MX di Namecheap (il TTL basso lo rende rapido). Private Email è ancora attiva, quindi non si perde niente. Resend non è coinvolto e continua a inviare.
