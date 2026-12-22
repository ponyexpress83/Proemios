# Backup e ripristino (Neon e file)

Data: 21/12/2026. Regola: **nessuna modifica al database di produzione** (migrazione, pulizia, import) senza un backup recuperabile verificato nella stessa giornata.

## Stato

| Voce | Stato |
|---|---|
| Neon, progetto `aged-grass-89652088` (Francoforte, PostgreSQL 18) | un solo ramo, `production`; conservazione della cronologia 6 ore; **nessun ramo di backup** |
| Script `scripts/backup-db.sh` (dump cifrato + prova di ripristino) | scritto · verificato in locale su dati sintetici (84 tabelle, righe identiche; rifiuta produzione, database non vuoto, file alterato) · **mai eseguito sulla produzione** |
| File caricati (Vercel Blob) | piano scritto, non eseguito |

## 1. Prima di ogni modifica alla produzione: ramo di Neon

È il ripristino più rapido (secondi) e non costa niente finché resta piccolo.

1. Neon → progetto → **Branches** → **Create branch**.
2. Nome `backup-pre-lancio-AAAAMMGG`; genitore `production`; **Current data**.
3. Non collegarlo a Vercel, non dargli un compute sempre acceso.
4. Verifica: SQL Editor sul ramo → `select count(*) from leads;` (stesso numero della produzione).

Ritorno indietro: Neon → ramo `production` → **Restore** → dal ramo di backup oppure da un istante delle ultime 6 ore. Il ripristino crea a sua volta un ramo di sicurezza dello stato precedente.

Limite: il ramo sta nello stesso progetto Neon. Per un disastro del progetto o dell'account serve anche il punto 2.

## 2. Copia esterna cifrata (settimanale e prima del lancio)

Una volta: Valerio genera una coppia di chiavi `age-keygen -o proemios-backup.key` sul proprio computer. La chiave privata resta lì e in una seconda copia offline. La chiave pubblica (`age1…`) è l'unica che serve per fare i backup.

```bash
# pg_dump 18 (deve essere >= della versione del server)
SOURCE_DATABASE_URL='<stringa di connessione in sola lettura>' \
AGE_RECIPIENT='age1…' \
scripts/backup-db.sh backup ./backup
```

Il risultato è `proemios-<data>.dump.age` (illeggibile senza la chiave privata), con `.righe` (numero di righe per tabella) e `.sha256`. Si conserva fuori da Neon e da Vercel, per esempio in una cartella di Google Drive aziendale con accesso solo al titolare.

Per la stringa di connessione si usa un ruolo Neon in sola lettura (Roles → nuovo ruolo, `GRANT pg_read_all_data`), non quello dell'app.

## 3. Prova di ripristino in isolamento (obbligatoria dopo ogni backup del punto 2)

```bash
createdb proemios_ripristino            # Postgres locale 18, oppure un ramo Neon vuoto con «restore» nel nome del database
RESTORE_DATABASE_URL='postgresql://localhost/proemios_ripristino' \
AGE_IDENTITY_FILE=./proemios-backup.key \
scripts/backup-db.sh verify ./backup/proemios-<data>.dump.age
```

Lo script controlla l'impronta, rifiuta un database non vuoto o non isolato, ripristina e confronta le righe tabella per tabella. Il backup vale solo se stampa «ripristino verificato». Dopo la prova il database di ripristino si cancella (contiene dati personali).

## 4. File caricati (Vercel Blob)

Manoscritti, consegne e contratti PDF stanno nello store Blob; il database tiene solo nome, impronta e chiave. Oggi in produzione il caricamento dei manoscritti è spento (`MANUSCRIPT_UPLOADS_ENABLED`), quindi i file reali sono pochi o nessuno.

Piano, da eseguire quando i caricamenti saranno attivi:
- copia settimanale con `vercel blob` (elenco + download) in una cartella cifrata con la stessa chiave `age`;
- verifica: per un campione di righe di `platform_project_files` il file scaricato ha la stessa impronta `hash` del database;
- i contratti firmati si conservano anche fuori dal Blob per tutta la durata prevista dalla legge.

## 5. Cosa serve da Valerio

- generare la coppia di chiavi `age` e custodire la privata;
- creare il ramo `backup-pre-lancio-AAAAMMGG` (o autorizzarmi a farlo con una chiave Neon);
- un ruolo Neon in sola lettura per il dump esterno;
- decidere dove conservare le copie (cartella aziendale con accesso ristretto).

Costi: il ramo di backup di Neon occupa solo i dati che cambiano dopo la sua creazione (piano attuale, di norma nessun costo aggiuntivo con questi volumi); `age` e `pg_dump` sono gratuiti.
