#!/usr/bin/env bash
# Confere quem a calculadora deixa entrar: o segredo do WM10 (cabeçalho X-WM10-Token), a senha do
# front ou ninguém. Não imprime segredo: o curl recebe cabeçalho e senha pela entrada padrão
# (--config -), nunca pela linha de comando.
#
#   BASE=https://calc.wm10.cloud scripts/testar_acesso.sh
#   BASE=http://localhost:8081 TOKEN=... FRONT_USUARIO=... FRONT_SENHA=... scripts/testar_acesso.sh
#
# TOKEN_VALE=0 quando o TOKEN mandado deve ser recusado (servidor sem API_TOKEN_WM10 ou com outro
# valor). "recusado" aceita 401 (nginx) ou 403 (regra do Cloudflare). Atrás da regra do Cloudflare,
# o TOKEN só passa do IP do SQL Server: de outra máquina, use TOKEN_VALE=0.
set -u

BASE="${BASE:-http://localhost:8081}"
TOKEN="${TOKEN:-}"
TOKEN_VALE="${TOKEN_VALE:-1}"
FRONT_USUARIO="${FRONT_USUARIO:-}"
FRONT_SENHA="${FRONT_SENHA:-}"

VERSAO=/api/calculadora/dados-abertos/versao
API=/api/calculadora/dados-abertos/ufs
SPLIT="/api/split-payment/cnpj-cpf?dataOperacao=2027-01-01"
SIMPLES="/api/calculadora/simples-nacional/atividades?data=2027-01-01"

falhas=0

# Escapa \ e " para o formato do --config do curl.
escapa() {
  local s=${1//\\/\\\\}
  printf '%s' "${s//\"/\\\"}"
}

com_token() { printf 'header = "X-WM10-Token: %s"' "$(escapa "$TOKEN")"; }
com_senha() { printf 'user = "%s:%s"' "$(escapa "$FRONT_USUARIO")" "$(escapa "$FRONT_SENHA")"; }

# status <rota> [linhas extras do --config]: imprime o código HTTP.
status() {
  local rota=$1
  shift
  { printf 'url = "%s%s"\n' "$BASE" "$rota"; printf '%s\n' "$@"; } |
    curl -s -o /dev/null -w '%{http_code}' --max-time 30 --config -
}

# confere <nome> <esperado: código ou "recusado"> <obtido>
confere() {
  local nome=$1 esperado=$2 obtido=$3 ok=0
  if [ "$esperado" = recusado ]; then
    case "$obtido" in 401|403) ok=1 ;; esac
  elif [ "$obtido" = "$esperado" ]; then
    ok=1
  fi
  if [ $ok = 1 ]; then
    echo "OK      $nome ($obtido)"
  else
    echo "FALHOU  $nome: esperado $esperado, obtido $obtido"
    falhas=$((falhas + 1))
  fi
}

confere "versão aberta" 200 "$(status "$VERSAO")"
confere "api sem nada" recusado "$(status "$API")"
confere "token errado" recusado "$(status "$API" 'header = "X-WM10-Token: errado0000000000000000000000000000000"')"
confere "token vazio" recusado "$(status "$API" 'header = "X-WM10-Token;"')"
confere "split sem senha" recusado "$(status "$SPLIT")"
confere "simples sem senha" recusado "$(status "$SIMPLES")"
confere "front sem senha" recusado "$(status /)"

if [ -n "$TOKEN" ]; then
  if [ "$TOKEN_VALE" = 1 ]; then esperado=200; else esperado=recusado; fi
  confere "token" "$esperado" "$(status "$API" "$(com_token)")"
  confere "token não abre split" recusado "$(status "$SPLIT" "$(com_token)")"
  # O Cloudflare deixa passar de qualquer IP quem traz Authorization (o front). O segredo só pode
  # dispensar a senha sem esse cabeçalho; senão um segredo vazado fura a regra de IP.
  confere "token com Authorization falso" recusado "$(status "$API" "$(com_token)" 'header = "Authorization: Basic Og=="')"
fi

if [ -n "$FRONT_USUARIO" ] && [ -n "$FRONT_SENHA" ]; then
  confere "front na api" 200 "$(status "$API" "$(com_senha)")"
  confere "split com senha" 200 "$(status "$SPLIT" "$(com_senha)")"
  confere "simples com senha" 200 "$(status "$SIMPLES" "$(com_senha)")"
fi

if [ $falhas -gt 0 ]; then
  echo "$falhas verificação(ões) falharam em $BASE"
  exit 1
fi
echo "Tudo certo em $BASE"
