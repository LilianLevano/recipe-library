# ---- Build stage: install all deps and compile TypeScript ----
FROM node:24-slim AS build
WORKDIR /app

# Copy only manifests first so the npm install layer is cached
COPY package.json package-lock.json ./
COPY gateway/package.json gateway/
COPY recipe-service/package.json recipe-service/
COPY pdf-service/package.json pdf-service/
RUN npm ci

COPY recipe-service/ recipe-service/
RUN npm run build -w recipe-service

# ---- Runtime stage: production deps + compiled code only ----
FROM node:24-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
COPY gateway/package.json gateway/
COPY recipe-service/package.json recipe-service/
COPY pdf-service/package.json pdf-service/
RUN npm ci --omit=dev -w gateway && npm cache clean --force

COPY --from=build /app/recipe-service/dist recipe-service/dist


WORKDIR /app/recipe-service
USER node
EXPOSE 3001
CMD ["node", "dist/index.js"]