FROM nginx:stable-alpine

# Front oficial da calculadora (front/html, extraído do pacote pelo scripts/atualizar_calculadora.py)
# e proxy para as três APIs. openssl gera o hash da senha do front na subida do container.
RUN apk add --no-cache openssl

COPY html/ /usr/share/nginx/html/
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY senha.sh /docker-entrypoint.d/40-senha-front.sh
COPY token-wm10.sh /docker-entrypoint.d/41-token-wm10.sh
RUN chmod +x /docker-entrypoint.d/40-senha-front.sh /docker-entrypoint.d/41-token-wm10.sh

EXPOSE 8080
