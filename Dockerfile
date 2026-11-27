FROM oven/bun:latest AS deps
WORKDIR /app
COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile

FROM oven/bun:latest AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN mkdir -p public && bun run build

FROM oven/bun:latest AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV RELEASE_ARTIFACT_KIND=docker
ENV RELEASE_CHANNEL=docker
ENV RELEASE_ROOT=/app
COPY package.json ./package.json
COPY LICENSE THIRD_PARTY_NOTICES.md ./
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/public ./public
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD node dist/main.js healthcheck || exit 1
CMD ["node", "dist/main.js", "serve"]
