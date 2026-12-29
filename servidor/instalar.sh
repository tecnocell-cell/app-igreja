#!/usr/bin/env bash
# Rode uma vez, como root, no servidor: bash /opt/app-igreja/servidor/instalar.sh
# Liga a cópia de segurança diária e cria os comandos atualizar-igreja e restaurar-igreja. Pode rodar de novo sem problema.
set -euo pipefail
APP=/opt/app-igreja
USUARIO=igreja

[ "$(id -u)" = 0 ] || { echo "Rode como root."; exit 1; }
[ -f "$APP/api/dist/copia.js" ] || { echo "O app ainda não foi montado com a versão nova. Rode npm run build antes."; exit 1; }
grep -q '^DATABASE_URL=' "$APP/api/.env" || { echo "Falta DATABASE_URL em $APP/api/.env."; exit 1; }
command -v pg_dump >/dev/null || { echo "Falta o pg_dump. Instale com: apt install postgresql-client"; exit 1; }
NODE=$(su - "$USUARIO" -s /bin/bash -c 'command -v node') || { echo "Não achei o Node."; exit 1; }

install -d -o "$USUARIO" -g "$USUARIO" -m 700 /var/backups/app-igreja
# Cópias que são do root: o app não consegue mudar o que o root vai rodar.
install -m 755 "$APP/servidor/atualizar.sh" /usr/local/sbin/atualizar-igreja
install -m 755 "$APP/servidor/restaurar.sh" /usr/local/sbin/restaurar-igreja

cat > /etc/systemd/system/app-igreja-copia.service <<UNIDADE
[Unit]
Description=Cópia de segurança do App Igreja
After=network.target postgresql.service

[Service]
Type=oneshot
User=$USUARIO
WorkingDirectory=$APP/api
ExecStart=$NODE dist/copia.js
Nice=10
UNIDADE
cat > /etc/systemd/system/app-igreja-copia.timer <<'UNIDADE'
[Unit]
Description=Cópia de segurança do App Igreja, todo dia

[Timer]
OnCalendar=*-*-* 03:00:00
# Se o servidor estava desligado na hora, faz ao ligar.
Persistent=true

[Install]
WantedBy=timers.target
UNIDADE
systemctl daemon-reload
systemctl enable --now app-igreja-copia.timer

echo "Fazendo a primeira cópia..."
systemctl start app-igreja-copia.service || { journalctl -u app-igreja-copia -n 20 --no-pager; echo "A CÓPIA FALHOU. Mande esta tela."; exit 1; }
ls -lh /var/backups/app-igreja
echo "PRONTO: cópia todo dia às 3 da manhã. Para atualizar o app, use agora: atualizar-igreja"
