#!/bin/sh
# Roda na subida do nginx (docker-entrypoint.d). Gera o arquivo de senha do front a partir de
# FRONT_USUARIO e FRONT_SENHA, definidas no Coolify. Sem as duas, o arquivo fica vazio e ninguém
# entra no front. O segredo do WM10 (API_TOKEN_WM10) é gravado pelo token-wm10.sh.
set -eu

ARQUIVO=/etc/nginx/senha-front

if [ -n "${FRONT_USUARIO:-}" ] && [ -n "${FRONT_SENHA:-}" ]; then
  HASH=$(printf '%s' "$FRONT_SENHA" | openssl passwd -apr1 -stdin)
  printf '%s:%s\n' "$FRONT_USUARIO" "$HASH" > "$ARQUIVO"
else
  echo "AVISO: FRONT_USUARIO e FRONT_SENHA não definidas; o front fica bloqueado." >&2
  : > "$ARQUIVO"
fi

chown root:nginx "$ARQUIVO"
chmod 640 "$ARQUIVO"
