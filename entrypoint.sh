#!/bin/sh
# Sobe uma das APIs da calculadora: o argumento é o nome do jar, sem a extensão.
# Os bancos vêm da imagem (somente leitura para regime geral e Simples Nacional).

API="${1:-api-regime-geral}"

# Mesmas opções do start.sh oficial (pacote de 28/11/2026). -XX:-UseBASE64Intrinsics contorna a
# CVE-2026-114938 (decodificador Base64 do OpenJDK em processadores com AVX-512 VBMI); retirar quando
# a imagem base trouxer o OpenJDK corrigido.
JAVA_OPTS="-Djava.net.preferIPv4Stack=true -XX:-UseBASE64Intrinsics"

case "$API" in
  api-regime-geral|api-simples-nacional) PERFIL="--spring.profiles.active=offline" ;;
  api-split-payment-simplificado) PERFIL="" ;;  # configuração única, sem perfil
  *) echo "API desconhecida: $API" >&2; exit 1 ;;
esac

# shellcheck disable=SC2086
exec java $JAVA_OPTS -jar "$API.jar" $PERFIL
