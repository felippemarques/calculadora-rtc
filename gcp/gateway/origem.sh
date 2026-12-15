#!/bin/sh
# Roda na subida do nginx do Google (docker-entrypoint.d). Grava a linha do cabeçalho de origem
# (X-Origem-Cloudflare, que só o Worker do Cloudflare acrescenta) no map do nginx, a partir de
# ORIGEM_CLOUDFLARE. Sem ela (ou com valor inválido), a /api recusa tudo com 403; a versão continua.
set -eu

ORIGEM_MAP=/etc/nginx/origem.map

# Mesma regra do segredo do WM10 (token-wm10.sh): letras e números, de 32 a 100.
if [ -z "${ORIGEM_CLOUDFLARE:-}" ]; then
  echo "AVISO: ORIGEM_CLOUDFLARE não definida; a /api recusa todos os pedidos." >&2
  : > "$ORIGEM_MAP"
elif printf '%s' "$ORIGEM_CLOUDFLARE" | grep -Eq '^[A-Za-z0-9]{32,100}$'; then
  printf '%s ok;\n' "$ORIGEM_CLOUDFLARE" > "$ORIGEM_MAP"
else
  echo "AVISO: ORIGEM_CLOUDFLARE inválida (só letras e números, de 32 a 100); a /api recusa todos os pedidos." >&2
  : > "$ORIGEM_MAP"
fi

chown root:nginx "$ORIGEM_MAP"
chmod 640 "$ORIGEM_MAP"
