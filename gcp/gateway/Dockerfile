FROM nginx:stable-alpine

# Porta de entrada da API do regime geral no Cloud Run (gcp/gateway/nginx.conf).
# Construir da raiz do repositório: docker build -f gcp/gateway/Dockerfile .
# (o Dockerfile.dockerignore ao lado deixa entrar só os arquivos abaixo)
COPY gcp/gateway/nginx.conf /etc/nginx/conf.d/default.conf
COPY front/token-wm10.sh /docker-entrypoint.d/41-token-wm10.sh
COPY gcp/gateway/origem.sh /docker-entrypoint.d/42-origem.sh
RUN chmod +x /docker-entrypoint.d/41-token-wm10.sh /docker-entrypoint.d/42-origem.sh

EXPOSE 8080
