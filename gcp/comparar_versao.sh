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

# campo <nome>: lê o JSON da entrada e imprime o valor texto do campo. Sem python3 nem jq: a
# imagem cloud-sdk:slim do cloudbuild.yaml não traz nenhum dos dois.
campo() {
  sed -n "s/.*\"$1\" *: *\"\([^\"]*\)\".*/\1/p" | head -1
}

# versao <url>: imprime "versaoApp versaoDb", ou nada se a resposta não trouxer os dois campos.
versao() {
  local json app db
  json=$(curl -s --max-time 20 "$1")
  app=$(printf '%s\n' "$json" | campo versaoApp)
  db=$(printf '%s\n' "$json" | campo versaoDb)
  [ -n "$app" ] && [ -n "$db" ] && echo "$app $db"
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
