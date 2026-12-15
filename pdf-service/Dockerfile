# ---- Build stage: install all deps and compile TypeScript ----
FROM node:24-slim AS build
WORKDIR /app

# Copy only manifests first so the npm install layer is cached
COPY package.json package-lock.json ./
COPY gateway/package.json gateway/
COPY recipe-service/package.json recipe-service/
COPY pdf-service/package.json pdf-service/
RUN npm ci

COPY pdf-service/ pdf-service/
RUN npm run build -w pdf-service

# ---- Runtime stage: production deps + compiled code only ----
FROM node:24-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
COPY gateway/package.json gateway/
COPY recipe-service/package.json recipe-service/
COPY pdf-service/package.json pdf-service/
RUN npm ci --omit=dev -w gateway && npm cache clean --force

COPY --from=build /app/pdf-service/dist pdf-service/dist


WORKDIR /app/pdf-service
USER node
EXPOSE 3002
CMD ["node", "dist/index.js"]