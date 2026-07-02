# Scripts

This directory is reserved for release/build helper scripts. Keep scripts small and explicit; do not hide migration logic here. Schematica v3 does not migrate old internal database rows.

## Development runtime

`bun run dev` uses Bun native watch mode to run `src/main.ts serve` directly. Do not add a custom watch/process-manager script for local development. Compiled production output still runs through Node, and `bun run build` rewrites emitted `@/` aliases for that Node runtime. The `@/*` TypeScript path target must remain `./src/*`; Bun rejects the non-relative `src/*` target when `baseUrl` is absent.

## Backend readiness gate

`bun run backend:ready` is the local stop/go command for the backend before frontend integration. It runs tests, lint, API smoke, and the built database check. Use it when validating backend patches locally; run `bun run dev` separately when you want the watch server.

## Runtime smoke check

`bun run smoke:api` builds the backend, starts `node dist/main.js serve` on an isolated local port with temporary data directories, and verifies the public health, system bootstrap, Swagger JSON endpoints, stable API contract headers, and browser CORS exposure for frontend-visible headers. It is intentionally small and runtime-oriented; it is not a replacement for focused unit or contract tests.

## SQL persistence

The runtime collection store uses `DATABASE_PROVIDER=sqlite` by default and stores collection records in SQL tables. Use `DATABASE_PROVIDER=postgresql` with a PostgreSQL `DATABASE_URL` for PostgreSQL deployments. SQLite uses Bun's native `bun:sqlite` module during Bun development runs and `better-sqlite3` when the compiled backend runs on Node. PostgreSQL requires the `pg` package declared in `package.json`. Run `bun install` after backend patches that change persistence dependencies.

Run `bun run database:check:build` after changing database settings. The command builds the backend, initializes the configured SQL JSON collection store, validates schema metadata, and closes the provider connection without starting the HTTP server. PostgreSQL deployments can tune `DATABASE_POOL_MAX`, `DATABASE_CONNECTION_TIMEOUT_MS`, `DATABASE_IDLE_TIMEOUT_MS`, and `DATABASE_SSL_MODE` (`disable`, `require`, or `allow-unauthorized`).

## Production readiness check

`bun run production:check:build` builds the backend and runs `node dist/main.js production-check` against the current environment. The check intentionally fails when run with the development `.env` defaults, because those defaults use development auth, development identity headers, wildcard CORS, and a localhost public URL. Run it with production-like environment variables when validating a deploy target. Use `--strict` when warnings should fail deployment, and `--json` when CI or deployment tooling needs a machine-readable report.

Example production-readiness invocation for a local dry run:

```bash
NODE_ENV=production AUTH_MODE=local AUTH_ALLOW_DEVELOPMENT_HEADERS=false CORS_ORIGIN=https://frontend.example.com APP_PUBLIC_URL=https://api.example.com LOG_PRETTY=false API_DOCS_ENABLED=false RELEASE_COMMIT_SHA=local-check RELEASE_BUILD_TIME=2026-01-01T00:00:00.000Z bun run production:check:build
```
