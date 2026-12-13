FROM eclipse-temurin:25-jre-jammy

# Imagem das três APIs da calculadora; o docker-compose.yml escolhe qual cada serviço sobe.
WORKDIR /app

# Caminhos relativos que cada API espera a partir do diretório de trabalho
COPY calculadora/db/calculadora-pro.db calculadora/db/calculadora-pro.db
COPY calculadora/db/split.db db/db/split.db

COPY api-regime-geral.jar api-split-payment-simplificado.jar api-simples-nacional.jar ./
COPY entrypoint.sh entrypoint.sh
RUN chmod +x entrypoint.sh

EXPOSE 8080 8081 8082
ENV TZ=America/Sao_Paulo

ENTRYPOINT ["./entrypoint.sh"]
CMD ["api-regime-geral"]
