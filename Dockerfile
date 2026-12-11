# syntax=docker/dockerfile:1
# KezaLearn: one image serving the API (/api) and the built web app (/).

# ---- build: install everything, generate Prisma client, build web + API ----
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# prisma generate only needs a syntactically valid URL, not a live database.
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build npm run build:api \
 && npm run build

# ---- migrate: one-off job that applies migrations ----
FROM build AS migrate
CMD ["npx", "prisma", "migrate", "deploy"]

# ---- runtime: production deps, compiled API, static web app, Python ----
FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production PORT=3000 PYTHON_BIN=python3
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY --from=build /app/backend/dist ./backend/dist
COPY --from=build /app/dist ./client
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "backend/dist/backend/src/main.js"]
