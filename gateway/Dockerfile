# ---- Build stage: install all deps and compile TypeScript ----
FROM node:24-slim AS build
WORKDIR /app

# Copy only manifests first so the npm install layer is cached
COPY package.json package-lock.json ./
COPY gateway/package.json gateway/
COPY recipe-service/package.json recipe-service/
COPY pdf-service/package.json pdf-service/
RUN npm ci

COPY gateway/ gateway/
RUN npm run build -w gateway

# ---- Runtime stage: production deps + compiled code only ----
FROM node:24-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
COPY gateway/package.json gateway/
COPY recipe-service/package.json recipe-service/
COPY pdf-service/package.json pdf-service/
RUN npm ci --omit=dev -w gateway && npm cache clean --force

COPY --from=build /app/gateway/dist gateway/dist
COPY gateway/public gateway/public

WORKDIR /app/gateway
USER node
EXPOSE 3000
CMD ["node", "dist/index.js"]