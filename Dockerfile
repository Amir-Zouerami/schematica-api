FROM oven/bun:1 AS build
WORKDIR /app
COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile
COPY . .
RUN mkdir -p public && bun run build

FROM oven/bun:1 AS production-deps
WORKDIR /app
COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile --production

# Bun installs and builds; the server runs on Node, as it does everywhere else.
FROM node:26-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV LOG_PRETTY=false
ENV RELEASE_ARTIFACT_KIND=docker
ENV RELEASE_CHANNEL=docker
ENV RELEASE_ROOT=/app
COPY package.json LICENSE THIRD_PARTY_NOTICES.md ./
COPY --from=production-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/public ./public
RUN mkdir data && chown node:node data
VOLUME /app/data
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD node dist/main.js healthcheck || exit 1
CMD ["node", "dist/main.js", "serve"]
