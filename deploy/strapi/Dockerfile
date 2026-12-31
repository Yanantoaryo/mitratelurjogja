# syntax=docker/dockerfile:1

FROM node:22-alpine

RUN apk add --no-cache libc6-compat build-base gcc autoconf automake zlib-dev libpng-dev vips-dev git

WORKDIR /app

# Scaffold Strapi v5 secara non-interaktif dengan driver PostgreSQL
RUN npx --yes create-strapi@5.68.0 /app \
    --js \
    --use-npm \
    --install \
    --no-example \
    --no-git-init \
    --non-interactive \
    --no-run \
    --dbclient=postgres \
    --dbhost=strapi-db \
    --dbport=5432 \
    --dbname=strapi_mtj \
    --dbusername=strapi_user \
    --dbpassword=placeholder \
    --skip-db

# Pastikan driver PostgreSQL (`pg`) terpasang karena `--skip-db` melewatinya
RUN npm install pg --no-audit --no-fund

# Konfigurasi server (reverse proxy /admin) & PostgreSQL via env
COPY deploy/strapi/config/server.js /app/config/server.js
COPY deploy/strapi/config/database.js /app/config/database.js

# Generate 9 Content-Type otomatis
COPY deploy/bootstrap-strapi-schemas.mjs /tmp/bootstrap-strapi-schemas.mjs
RUN node /tmp/bootstrap-strapi-schemas.mjs /app && rm /tmp/bootstrap-strapi-schemas.mjs

ENV NODE_ENV=production

RUN NODE_OPTIONS="--max-old-space-size=2048" npm run build

EXPOSE 1337

CMD ["npm", "run", "start"]
