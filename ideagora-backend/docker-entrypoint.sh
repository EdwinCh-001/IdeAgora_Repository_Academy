#!/bin/sh
set -eu

if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
  echo "Applying database migrations..."
  ./node_modules/.bin/prisma migrate deploy

  echo "Applying outbox migrations..."
  node ./node_modules/@nestjs/outbox/dist/sql/cli.js migrate
fi

echo "Starting IdeAgora API..."
exec node dist/src/main.js
