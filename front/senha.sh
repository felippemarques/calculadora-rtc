#!/bin/sh
# Roda na subida do nginx (docker-entrypoint.d). Gera, a partir de variáveis definidas no Coolify:
# - o arquivo de senha do front, de FRONT_USUARIO e FRONT_SENHA. Sem as duas, o arquivo fica vazio
#   e ninguém entra no front;
# - a linha do segredo do WM10 no map do nginx, de API_TOKEN_WM10. Sem ela (ou com valor inválido),
#   a API do regime geral (/api) só aceita a senha do front: o WM10 fica sem resposta.
set -eu

ARQUIVO=/etc/nginx/senha-front
TOKEN_MAP=/etc/nginx/token-wm10.map

if [ -n "${FRONT_USUARIO:-}" ] && [ -n "${FRONT_SENHA:-}" ]; then
  HASH=$(printf '%s' "$FRONT_SENHA" | openssl passwd -apr1 -stdin)
  printf '%s:%s\n' "$FRONT_USUARIO" "$HASH" > "$ARQUIVO"
else
  echo "AVISO: FRONT_USUARIO e FRONT_SENHA não definidas; o front fica bloqueado." >&2
  : > "$ARQUIVO"
fi

# Só letras e números, porque o valor entra sem aspas no map do nginx (front/nginx.conf). Até 100
# caracteres, porque um valor maior não cabe no map_hash_bucket_size e o nginx não sobe.
if [ -z "${API_TOKEN_WM10:-}" ]; then
  echo "AVISO: API_TOKEN_WM10 não definida; a /api só aceita a senha do front." >&2
  : > "$TOKEN_MAP"
elif printf '%s' "$API_TOKEN_WM10" | grep -Eq '^[A-Za-z0-9]{32,100}$'; then
  printf '%s ok;\n' "$API_TOKEN_WM10" > "$TOKEN_MAP"
else
  echo "AVISO: API_TOKEN_WM10 inválida (só letras e números, de 32 a 100); a /api só aceita a senha do front." >&2
  : > "$TOKEN_MAP"
fi

chown root:nginx "$ARQUIVO" "$TOKEN_MAP"
chmod 640 "$ARQUIVO" "$TOKEN_MAP"
