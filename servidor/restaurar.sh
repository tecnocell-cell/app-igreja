#!/usr/bin/env bash
# restaurar-igreja: põe uma cópia num banco NOVO. O banco atual não é tocado.
# Uso: restaurar-igreja            (a cópia mais nova)
#      restaurar-igreja arquivo    (uma cópia escolhida)
set -euo pipefail
APP=/opt/app-igreja
[ "$(id -u)" = 0 ] || { echo "Rode como root."; exit 1; }
ARQUIVO=${1:-$(ls /var/backups/app-igreja/app-igreja-*.dump 2>/dev/null | tail -n 1)}
[ -f "$ARQUIVO" ] || { echo "Não achei a cópia. Veja as que existem em /var/backups/app-igreja"; exit 1; }
URL=$(sed -n 's/^DATABASE_URL=//p' "$APP/api/.env" | tr -d "\"'\r")
DONO=$(node -p 'decodeURIComponent(new URL(process.argv[1]).username)' "$URL")
NOVO="igreja_restaurada_$(date +%Y%m%d_%H%M%S)"
cd /

echo "Restaurando $ARQUIVO no banco novo $NOVO..."
su postgres -s /bin/bash -c "createdb --owner=\"$DONO\" \"$NOVO\""
su postgres -s /bin/bash -c "pg_restore --exit-on-error --no-owner --role=\"$DONO\" --dbname=\"$NOVO\"" < "$ARQUIVO"
su postgres -s /bin/bash -c "psql -d \"$NOVO\"" <<'SQL'
SELECT (SELECT count(*) FROM usuarios) AS contas, (SELECT count(*) FROM mensagens) AS pregacoes, (SELECT count(*) FROM site_paginas) AS paginas_do_site;
SQL
echo "PRONTO: a cópia abre e está completa em $NOVO. O app continua usando o banco de sempre."
echo "Para o app passar a usar a cópia, troque o nome do banco na linha DATABASE_URL de $APP/api/.env por $NOVO e rode: systemctl restart app-igreja"
