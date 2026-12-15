# ---- Build stage: install all deps, generate Prisma Client, compile TypeScript ----
FROM node:24-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY gateway/package.json gateway/
COPY recipe-service/package.json recipe-service/
COPY pdf-service/package.json pdf-service/
RUN npm ci

COPY recipe-service/ recipe-service/
RUN npm run db:generate -w recipe-service && npm run build -w recipe-service

# ---- Runtime stage: production deps + compiled code + migrations ----
FROM node:24-slim AS runtime
ENV NODE_ENV=production
# Prisma's migration engine needs OpenSSL, which the slim image does not ship
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY package.json package-lock.json ./
COPY gateway/package.json gateway/
COPY recipe-service/package.json recipe-service/
COPY pdf-service/package.json pdf-service/
RUN npm ci --omit=dev -w recipe-service && npm cache clean --force

COPY --from=build /app/recipe-service/dist recipe-service/dist
COPY recipe-service/prisma recipe-service/prisma
COPY recipe-service/prisma.config.ts recipe-service/

WORKDIR /app/recipe-service
USER node
EXPOSE 3001
# Apply pending migrations, run the (idempotent) seed, then start.
# exec makes node PID 1 so it receives SIGTERM from docker stop.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/seed.js && exec node dist/index.js"]