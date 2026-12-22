#!/usr/bin/env bash
# Backup cifrato del database e prova di ripristino in un database isolato.
#
#   scripts/backup-db.sh backup  <cartella>          legge SOURCE_DATABASE_URL, AGE_RECIPIENT
#   scripts/backup-db.sh verify  <file.dump.age>     legge RESTORE_DATABASE_URL, AGE_IDENTITY_FILE
#
# Il backup è cifrato con age (chiave pubblica): chi fa il backup non può leggerlo.
# Il ripristino rifiuta qualunque database che non sia locale o non abbia «ripristino»/«restore» nel nome,
# così non si può sovrascrivere la produzione per errore. Nessuna variabile viene stampata.
# pg_dump deve avere una versione >= di quella del server (Neon di Proemios: PostgreSQL 18).
set -euo pipefail

die() { echo "errore: $*" >&2; exit 1; }
need() { [ -n "${!1:-}" ] || die "manca la variabile $1"; }
counts() { # righe per tabella dello schema public, ordinate
  psql "$1" -At -v ON_ERROR_STOP=1 -c "select string_agg(format('select %L as t, count(*) as n from public.%I', tablename, tablename), ' union all ') from pg_tables where schemaname='public'" \
    | { read -r q; [ -n "$q" ] && psql "$1" -At -F' ' -v ON_ERROR_STOP=1 -c "$q order by 1" || true; }
}

case "${1:-}" in
  backup)
    need SOURCE_DATABASE_URL; need AGE_RECIPIENT
    out="${2:?cartella di destinazione}"; mkdir -p "$out"
    stamp="$(date -u +%Y%m%dT%H%M%SZ)"; file="$out/proemios-$stamp.dump.age"
    pg_dump --format=custom --no-owner --no-privileges "$SOURCE_DATABASE_URL" | age -r "$AGE_RECIPIENT" -o "$file"
    counts "$SOURCE_DATABASE_URL" > "$file.righe"
    sha256sum "$file" > "$file.sha256"
    echo "backup: $file ($(du -h "$file" | cut -f1)), $(wc -l < "$file.righe") tabelle"
    ;;
  verify)
    need RESTORE_DATABASE_URL; need AGE_IDENTITY_FILE
    file="${2:?file .dump.age}"
    case "$RESTORE_DATABASE_URL" in
      *@localhost[:/]*|*@127.0.0.1[:/]*|*ripristino*|*restore*) ;;
      *) die "il database di ripristino deve essere locale o avere «ripristino»/«restore» nel nome" ;;
    esac
    sha256sum -c "$file.sha256" >/dev/null || die "impronta del file diversa: backup alterato o incompleto"
    [ "$(psql "$RESTORE_DATABASE_URL" -At -c "select count(*) from pg_tables where schemaname='public'")" = 0 ] || die "il database di ripristino non è vuoto"
    age -d -i "$AGE_IDENTITY_FILE" "$file" | pg_restore --no-owner --no-privileges --exit-on-error -d "$RESTORE_DATABASE_URL"
    counts "$RESTORE_DATABASE_URL" > "$file.ripristino"
    diff -u "$file.righe" "$file.ripristino" >&2 || die "il ripristino non ha le stesse righe del backup"
    echo "ripristino verificato: $(wc -l < "$file.righe") tabelle, righe identiche"
    ;;
  *) sed -n 2,10p "$0"; exit 2 ;;
esac
