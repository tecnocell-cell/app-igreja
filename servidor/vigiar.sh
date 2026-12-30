#!/usr/bin/env bash
# Avisa no celular quando o app cai, quando a cópia de segurança falha ou quando o disco enche.
# Roda no Proxmox, fora do container do app: se o container parar, o aviso ainda sai.
#   vigiar-igreja instalar [número do container]   liga a vigia, de 5 em 5 minutos
#   vigiar-igreja testar                           manda um aviso de teste
#   vigiar-igreja                                  confere uma vez
# O aviso sai pelo ntfy.sh, num canal com nome sorteado. Não leva nome de pessoa nem endereço.
set -uo pipefail
CONFIG=${CONFIG:-/etc/vigiar-igreja}
PASTA=${PASTA:-/var/lib/vigiar-igreja}
UNIDADES=${UNIDADES:-/etc/systemd/system}
COPIAS=/var/backups/app-igreja

avisar() { # título, texto, prioridade
  curl -fsS -m 20 -o /dev/null -H "Title: $1" -H "Priority: $3" -d "$2" "https://ntfy.sh/$CANAL"
}
no_ct() { timeout 30 pct exec "$CT" -- "$@" 2>/dev/null </dev/null; }

if [ "${1:-}" = instalar ]; then
  [ "$(id -u)" = 0 ] || [ -n "${TESTE:-}" ] || { echo "Rode como root, no Proxmox."; exit 1; }
  command -v pct >/dev/null || { echo "Este comando é para o Proxmox, não para dentro do container."; exit 1; }
  CT=${2:-112}
  [[ $CT =~ ^[0-9]+$ ]] || { echo "O número do container tem de ser só números."; exit 1; }
  pct status "$CT" >/dev/null || { echo "Não achei o container $CT."; exit 1; }
  CANAL=$(sed -n 's/^CANAL=//p' "$CONFIG" 2>/dev/null)
  [ -n "$CANAL" ] || CANAL="igreja-$(od -An -N12 -tx1 /dev/urandom | tr -d ' \n')"
  (umask 077; printf 'CT=%s\nCANAL=%s\n' "$CT" "$CANAL" > "$CONFIG")
  mkdir -p "$PASTA"
  printf '%s\n' '[Unit]' 'Description=Vigia do App Igreja' '' '[Service]' 'Type=oneshot' 'ExecStart=/usr/local/sbin/vigiar-igreja' > "$UNIDADES/vigiar-igreja.service"
  printf '%s\n' '[Unit]' 'Description=Vigia do App Igreja, de 5 em 5 minutos' '' '[Timer]' 'OnBootSec=5min' 'OnUnitActiveSec=5min' '' '[Install]' 'WantedBy=timers.target' > "$UNIDADES/vigiar-igreja.timer"
  systemctl daemon-reload && systemctl enable vigiar-igreja.timer && systemctl restart vigiar-igreja.timer || { echo "Não consegui ligar a vigia."; exit 1; }
  echo "PRONTO. No celular, instale o aplicativo ntfy e assine este canal:"
  echo "    $CANAL"
  echo "Quem souber este nome recebe os avisos: não publique."
  echo "Depois rode: vigiar-igreja testar"
  exit 0
fi

[ -r "$CONFIG" ] || { echo "Rode antes: vigiar-igreja instalar"; exit 1; }
CT=$(sed -n 's/^CT=//p' "$CONFIG"); CANAL=$(sed -n 's/^CANAL=//p' "$CONFIG")
if [ "${1:-}" = testar ]; then
  avisar "App da igreja: teste" "Se você leu isto no celular, os avisos funcionam." default && echo "Aviso enviado. Olhe o celular." || { echo "O aviso não saiu. Confira a internet do Proxmox."; exit 1; }
  exit 0
fi

mkdir -p "$PASTA"
problemas=()
ip=$(no_ct hostname -I | awk '{print $1}')
if [ -z "$ip" ]; then
  problemas+=("O container do app está parado ou não responde.")
else
  curl -fsS -m 15 -o /dev/null "http://$ip:3400/api/saude" 2>/dev/null || problemas+=("O app está fora do ar.")
  # A cópia sai às 3 da manhã. Com mais de 27 horas, uma falhou.
  recente=$(no_ct find "$COPIAS" -name 'app-igreja-*.dump' -size +0 -mmin -1620)
  [ -n "$recente" ] || problemas+=("A cópia de segurança de hoje não foi feita.")
  uso=$(no_ct df --output=pcent / | tr -dc '0-9')
  [ "${uso:-0}" -lt 90 ] || problemas+=("O disco do app está ${uso}% cheio.")
fi
uso=$(df --output=pcent / | tail -n 1 | tr -dc '0-9')
[ "${uso:-0}" -lt 90 ] || problemas+=("O disco do Proxmox está ${uso}% cheio.")

agora=$(printf '%s\n' "${problemas[@]:-}")
visto=$(cat "$PASTA/visto" 2>/dev/null)      # o que a conferência passada achou
avisado=$(cat "$PASTA/avisado" 2>/dev/null)  # o que já foi avisado
printf '%s' "$agora" > "$PASTA/visto"
# Só avisa do que apareceu em duas conferências seguidas: uma atualização leva um minuto e não é queda.
[ "$agora" = "$visto" ] || exit 0
if [ -z "$agora" ]; then
  [ -z "$avisado" ] || { avisar "App da igreja: tudo certo de novo" "O problema avisado antes passou." default && rm -f "$PASTA/avisado"; }
elif [ "$agora" != "$avisado" ] || [ -z "$(find "$PASTA/avisado" -mmin -1440 2>/dev/null)" ]; then
  # Se o problema continua, lembra uma vez por dia. Se o aviso não sair, tenta de novo daqui a 5 minutos.
  avisar "App da igreja: problema" "$agora" high && printf '%s' "$agora" > "$PASTA/avisado"
fi
exit 0
