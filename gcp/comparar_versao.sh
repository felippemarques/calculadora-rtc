#!/usr/bin/env bash
# Último passo do cloudbuild.yaml: confere que a Hostinger (Coolify) e o Google (Cloud Run)
# publicaram a mesma versão da calculadora e do banco. O mesmo pedido não pode dar resultado
# diferente conforme o servidor. Falha (código 1) se as versões não baterem dentro da espera; a
# falha aparece como check vermelho no commit do GitHub.
set -u

HOSTINGER=https://calc.wm10.cloud/api/calculadora/dados-abertos/versao
GOOGLE=${GOOGLE:-https://api-calc.wm10.cloud/api/calculadora/dados-abertos/versao}
ESPERA=${ESPERA:-360}
INTERVALO=${INTERVALO:-30}

# versao <url>: imprime "versaoApp versaoDb", ou nada se não respondeu JSON.
versao() {
  curl -s --max-time 20 "$1" |
    python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["versaoApp"], d["versaoDb"])' 2>/dev/null
}

# Antes de existir o Worker do Cloudflare, api-calc.wm10.cloud não resolve: não há o que comparar.
if ! curl -s -o /dev/null --max-time 20 "$GOOGLE"; then
  echo "AVISO: $GOOGLE não responde (o Worker do Cloudflare ainda não existe?); comparação pulada."
  exit 0
fi

fim=$((SECONDS + ESPERA))
while :; do
  h=$(versao "$HOSTINGER")
  g=$(versao "$GOOGLE")
  if [ -n "$h" ] && [ "$h" = "$g" ]; then
    echo "Versões iguais: $h"
    exit 0
  fi
  if [ $SECONDS -ge $fim ]; then
    echo "ERRO: versões diferentes depois de ${ESPERA}s. Hostinger: ${h:-sem resposta}. Google: ${g:-sem resposta}."
    exit 1
  fi
  echo "Aguardando: Hostinger ${h:-sem resposta}, Google ${g:-sem resposta}"
  sleep "$INTERVALO"
done
