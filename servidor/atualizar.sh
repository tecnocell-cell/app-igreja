#!/usr/bin/env bash
# atualizar-igreja: faz uma cópia de segurança, baixa a versão nova, monta e liga o app.
set -euo pipefail
APP=/opt/app-igreja
[ "$(id -u)" = 0 ] || { echo "Rode como root."; exit 1; }
trap 'echo "PAROU por causa do erro acima. O app não foi reiniciado. Mande esta tela."' ERR

echo "1 de 3: cópia de segurança"
systemctl start app-igreja-copia.service
echo "2 de 3: baixar e montar (demora um pouco)"
su - igreja -s /bin/bash -c "cd $APP && git pull --ff-only && npm install && npm run build"
echo "3 de 3: ligar"
systemctl restart app-igreja
trap - ERR
PORTA=$(sed -n 's/^API_PORT=\([0-9]*\).*/\1/p' "$APP/api/.env")
for _ in $(seq 30); do
  if curl -fs "http://127.0.0.1:${PORTA:-3400}/api/saude" >/dev/null; then echo "PRONTO: o app está no ar."; exit 0; fi
  sleep 1
done
journalctl -u app-igreja -n 20 --no-pager
echo "O app não respondeu. Mande esta tela."
exit 1
