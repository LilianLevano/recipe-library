# ---- Build stage: install all deps, generate Prisma Client, compile TypeScript ----
FROM node:24-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY gateway/package.json gateway/
COPY recipe-service/package.json recipe-service/
COPY pdf-service/package.json pdf-service/
RUN npm ci

COPY pdf-service/ pdf-service/
RUN npm run db:generate -w pdf-service && npm run build -w pdf-service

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
RUN npm ci --omit=dev -w pdf-service && npm cache clean --force

COPY --from=build /app/pdf-service/dist pdf-service/dist
COPY pdf-service/prisma pdf-service/prisma
COPY pdf-service/prisma.config.ts pdf-service/

WORKDIR /app/pdf-service
USER node
EXPOSE 3002
# Apply pending migrations, then start (no seed: API keys are created by the admin).
# exec makes node PID 1 so it receives SIGTERM from docker stop.
CMD ["sh", "-c", "npx prisma migrate deploy && exec node dist/index.js"]