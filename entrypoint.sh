#!/bin/sh

# O banco da imagem manda: copia para o volume quando falta ou quando é outro (imagem nova).
if ! cmp -s /backup/calculadora-pro.db /app/calculadora/db/calculadora-pro.db; then
  echo "Copiando o banco da imagem para o volume..."
  cp /backup/calculadora-pro.db /app/calculadora/db/calculadora-pro.db
fi

exec java -jar app.jar --spring.profiles.active=offline