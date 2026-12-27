# ---- Build stage: install all deps, generate Prisma Client, compile TypeScript ----
FROM node:24-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY gateway/package.json gateway/
COPY recipe-service/package.json recipe-service/
COPY pdf-service/package.json pdf-service/
RUN npm ci

COPY gateway/ gateway/
RUN npm run db:generate -w gateway && npm run build -w gateway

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
RUN npm ci --omit=dev -w gateway && npm cache clean --force

COPY --from=build /app/gateway/dist gateway/dist
COPY gateway/public gateway/public
COPY gateway/prisma gateway/prisma
COPY gateway/prisma.config.ts gateway/

# Swagger reads the @openapi comments from the source files at startup (see src/swagger.ts)
COPY gateway/src/app.ts gateway/src/
COPY gateway/src/api/routes gateway/src/api/routes
COPY recipe-service/src/api/routes recipe-service/src/api/routes
COPY pdf-service/src/app.ts pdf-service/src/
COPY pdf-service/src/api/routes pdf-service/src/api/routes

WORKDIR /app/gateway
USER node
EXPOSE 3000
# Apply pending migrations, run the (idempotent) seed, then start.
# exec makes node PID 1 so it receives SIGTERM from docker stop.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/seed.js && exec node dist/index.js"]