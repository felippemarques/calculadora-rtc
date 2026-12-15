#!/usr/bin/env bash
# Criação única da API do regime geral no Google Cloud (desenho em
# docs/superpowers/specs/2026-12-15-google-cloud-design.md). Cada subcomando pode rodar de novo sem
# duplicar nada. O projeto vem do `gcloud config`; segredos e e-mail vêm do ambiente e não são
# impressos. Nada do projeto fica no repositório (que é público).
#
#   gcp/criar.sh apis
#   gcp/criar.sh registro
#   API_TOKEN_WM10=... ORIGEM_CLOUDFLARE=... gcp/criar.sh segredos
#   gcp/criar.sh contas
#   gcp/criar.sh orcamento
#   CONEXAO=<conexão do GitHub> REPOSITORIO=<repositório na conexão> gcp/criar.sh gatilho
#     (primeiro build: gcloud builds triggers run calculadora-main --region=southamerica-east1 --branch=main;
#      gcloud builds submit deixa SHORT_SHA vazio e a tag da imagem sai inválida)
#   gcp/criar.sh agendador
#   ALERTA_EMAIL=... gcp/criar.sh alerta
set -euo pipefail

REGIAO=southamerica-east1
SERVICO=calculadora-regime-geral
PROJETO=$(gcloud config get-value project 2>/dev/null)
[ -n "$PROJETO" ] || { echo "Defina o projeto: gcloud config set project <ID>" >&2; exit 1; }
CONTA_RUN=calculadora-run@$PROJETO.iam.gserviceaccount.com
CONTA_BUILD=calculadora-build@$PROJETO.iam.gserviceaccount.com

valida_segredo() { # <nome da variável>
  local v=${!1:-}
  printf '%s' "$v" | grep -Eq '^[A-Za-z0-9]{32,100}$' ||
    { echo "$1 ausente ou inválida (letras e números, de 32 a 100)." >&2; exit 1; }
}

apis() {
  gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
    secretmanager.googleapis.com cloudscheduler.googleapis.com monitoring.googleapis.com \
    logging.googleapis.com billingbudgets.googleapis.com cloudbilling.googleapis.com iam.googleapis.com
}

registro() {
  # Repositório Docker com limpeza: guarda só as 3 versões mais novas de cada imagem, para caber na
  # cota grátis de armazenamento.
  if ! gcloud artifacts repositories describe calculadora --location=$REGIAO >/dev/null 2>&1; then
    gcloud artifacts repositories create calculadora --repository-format=docker --location=$REGIAO \
      --description="Imagens da calculadora RTC"
  fi
  local politica
  politica=$(mktemp)
  cat > "$politica" <<'JSON'
[
  {"name": "guardar-3-mais-novas", "action": {"type": "Keep"}, "mostRecentVersions": {"keepCount": 3}},
  {"name": "apagar-o-resto", "action": {"type": "Delete"}, "condition": {"tagState": "ANY"}}
]
JSON
  gcloud artifacts repositories set-cleanup-policies calculadora --location=$REGIAO \
    --policy="$politica" --no-dry-run
  rm -f "$politica"
}

segredo() { # <nome no Secret Manager> <variável de ambiente>
  valida_segredo "$2"
  if ! gcloud secrets describe "$1" >/dev/null 2>&1; then
    gcloud secrets create "$1" --replication-policy=user-managed --locations=$REGIAO
  fi
  printf '%s' "${!2}" | gcloud secrets versions add "$1" --data-file=- >/dev/null
  echo "Segredo $1: nova versão gravada."
}

segredos() {
  segredo api-token-wm10 API_TOKEN_WM10
  segredo origem-cloudflare ORIGEM_CLOUDFLARE
}

conta() { # <nome> <descrição>
  gcloud iam service-accounts describe "$1@$PROJETO.iam.gserviceaccount.com" >/dev/null 2>&1 ||
    gcloud iam service-accounts create "$1" --display-name="$2"
}

contas() {
  conta calculadora-run "Cloud Run da calculadora RTC"
  conta calculadora-build "Cloud Build da calculadora RTC"
  for s in api-token-wm10 origem-cloudflare; do
    gcloud secrets add-iam-policy-binding "$s" --member="serviceAccount:$CONTA_RUN" \
      --role=roles/secretmanager.secretAccessor --condition=None >/dev/null
  done
  for papel in roles/run.admin roles/artifactregistry.writer roles/logging.logWriter; do
    gcloud projects add-iam-policy-binding "$PROJETO" --member="serviceAccount:$CONTA_BUILD" \
      --role="$papel" --condition=None >/dev/null
  done
  gcloud iam service-accounts add-iam-policy-binding "$CONTA_RUN" \
    --member="serviceAccount:$CONTA_BUILD" --role=roles/iam.serviceAccountUser >/dev/null
  echo "Contas e permissões conferidas."
}

orcamento() {
  # Alerta (não bloqueia) a 50%, 90% e 100% de R$ 20 no mês, para os administradores da conta de
  # faturamento.
  local conta_fat
  conta_fat=$(gcloud billing projects describe "$PROJETO" --format='value(billingAccountName)')
  conta_fat=${conta_fat#billingAccounts/}
  if gcloud billing budgets list --billing-project="$PROJETO" --billing-account="$conta_fat" --format='value(displayName)' |
    grep -qx "calculadora-rtc"; then
    echo "Orçamento calculadora-rtc já existe."
    return
  fi
  gcloud billing budgets create --billing-project="$PROJETO" --billing-account="$conta_fat" --display-name=calculadora-rtc \
    --budget-amount=20BRL --filter-projects="projects/$PROJETO" \
    --threshold-rule=percent=0.5 --threshold-rule=percent=0.9 --threshold-rule=percent=1.0
}

gatilho() {
  # A conexão com o GitHub (2ª geração) é criada pelo autor no console do Cloud Build, na região
  # southamerica-east1, com o repositório ligado.
  : "${CONEXAO:?defina CONEXAO (nome da conexão do GitHub no Cloud Build)}"
  : "${REPOSITORIO:?defina REPOSITORIO (nome do repositório ligado na conexão)}"
  if gcloud builds triggers describe calculadora-main --region=$REGIAO >/dev/null 2>&1; then
    echo "Gatilho calculadora-main já existe."
    return
  fi
  gcloud builds triggers create github --name=calculadora-main --region=$REGIAO \
    --repository="projects/$PROJETO/locations/$REGIAO/connections/$CONEXAO/repositories/$REPOSITORIO" \
    --branch-pattern='^main$' --build-config=cloudbuild.yaml \
    --service-account="projects/$PROJETO/serviceAccounts/$CONTA_BUILD"
}

agendador() {
  # Aquecimento: GET na versão a cada 5 min, segunda a sábado, das 6h às 19h55 (Brasília). Nada de
  # madrugada nem domingo.
  local url
  url=$(gcloud run services describe $SERVICO --region=$REGIAO --format='value(status.url)')
  local args=(--location=$REGIAO --schedule="*/5 6-19 * * 1-6" --time-zone=America/Sao_Paulo
    --uri="$url/api/calculadora/dados-abertos/versao" --http-method=GET --attempt-deadline=120s)
  if gcloud scheduler jobs describe aquecer-regime-geral --location=$REGIAO >/dev/null 2>&1; then
    gcloud scheduler jobs update http aquecer-regime-geral "${args[@]}"
  else
    gcloud scheduler jobs create http aquecer-regime-geral "${args[@]}"
  fi
}

# Canal de e-mail pela API REST: o gcloud desta máquina não tem o grupo beta (monitoring channels), e
# ele não instala em modo não interativo.
canal_email() {
  : "${ALERTA_EMAIL:?defina ALERTA_EMAIL}"
  printf '%s' "$ALERTA_EMAIL" | grep -Eq '^[^"[:space:]]+@[^"[:space:]]+$' || { echo "ALERTA_EMAIL inválido." >&2; exit 1; }
  local api="https://monitoring.googleapis.com/v3/projects/$PROJETO/notificationChannels" auth nome
  auth="Authorization: Bearer $(gcloud auth print-access-token)"
  nome=$(curl -s -H "$auth" "$api?filter=displayName%3D%22calculadora-rtc%22" |
    grep -o '"name": *"[^"]*"' | head -1 | sed 's/.*"\(projects[^"]*\)"/\1/')
  if [ -z "$nome" ]; then
    nome=$(curl -s -X POST -H "$auth" -H "Content-Type: application/json" "$api" \
      -d "{\"type\": \"email\", \"displayName\": \"calculadora-rtc\", \"labels\": {\"email_address\": \"$ALERTA_EMAIL\"}}" |
      grep -o '"name": *"[^"]*"' | head -1 | sed 's/.*"\(projects[^"]*\)"/\1/')
  fi
  [ -n "$nome" ] || { echo "Não consegui criar nem achar o canal de e-mail." >&2; exit 1; }
  printf '%s' "$nome"
}

politica_log() { # <nome> <filtro de log> <canal>
  if gcloud monitoring policies list --filter="displayName=\"$1\"" --format='value(name)' | grep -q .; then
    echo "Política '$1' já existe."
    return
  fi
  local arquivo
  arquivo=$(mktemp)
  cat > "$arquivo" <<JSON
{
  "displayName": "$1",
  "combiner": "OR",
  "conditions": [{"displayName": "$1", "conditionMatchedLog": {"filter": $(printf '%s' "$2" | sed 's/\\/\\\\/g; s/"/\\"/g; s/^/"/; s/$/"/')}}],
  "alertStrategy": {"notificationRateLimit": {"period": "3600s"}, "autoClose": "86400s"},
  "notificationChannels": ["$3"]
}
JSON
  gcloud monitoring policies create --policy-from-file="$arquivo"
  rm -f "$arquivo"
}

alerta() {
  # E-mail quando o aquecimento falha (o job só roda no horário comercial) e quando um build falha,
  # inclusive pela comparação de versão com a Hostinger (gcp/comparar_versao.sh).
  local canal
  canal=$(canal_email)
  politica_log "Aquecimento da calculadora falhou" \
    'resource.type="cloud_scheduler_job" AND resource.labels.job_id="aquecer-regime-geral" AND severity>=ERROR' "$canal"
  politica_log "Build da calculadora falhou" \
    'resource.type="build" AND textPayload=~"^(ERROR|ERRO:)"' "$canal"
}

case "${1:-}" in
  apis|registro|segredos|contas|orcamento|gatilho|agendador|alerta) "$1" ;;
  *) echo "uso: $0 {apis|registro|segredos|contas|orcamento|gatilho|agendador|alerta}" >&2; exit 2 ;;
esac
