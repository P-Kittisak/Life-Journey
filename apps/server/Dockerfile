# The game server. Build from the top folder: docker build -f apps/server/Dockerfile .
FROM node:24-slim AS base
# Prisma needs OpenSSL
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/engine/package.json packages/engine/
COPY packages/content/package.json packages/content/
COPY packages/localization/package.json packages/localization/
COPY apps/web/package.json apps/web/
COPY apps/server/package.json apps/server/

FROM base AS build
RUN npm ci -w @lj/server --no-audit --no-fund
COPY apps/server apps/server
RUN node apps/server/tools/build.mjs

FROM base AS deps
RUN npm ci -w @lj/server --omit=dev --no-audit --no-fund
COPY apps/server/prisma apps/server/prisma
RUN npm run generate -w @lj/server

FROM base
ENV NODE_ENV=production
COPY --from=deps /app ./
COPY packages packages
COPY --from=build /app/apps/server/dist apps/server/dist
WORKDIR /app/apps/server
USER node
EXPOSE 3400
HEALTHCHECK --interval=15s --timeout=5s --start-period=40s CMD ["node", "-e", "fetch('http://127.0.0.1:3400/api/v1/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "--enable-source-maps", "dist/main.js"]
