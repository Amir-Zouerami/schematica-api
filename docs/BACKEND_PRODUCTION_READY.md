# Schematica v3 Backend Production Baseline

This document is the backend freeze point for the Schematica v3 rewrite before frontend implementation begins.

## Status

The backend is complete enough to stop backend feature coding and start the frontend rewrite. The current backend includes the production persistence baseline, frontend-facing API contracts, operational checks, and runtime smoke coverage.

The backend is still versioned as `3.0.0-alpha.1` because the product is not complete until the frontend rewrite ships. That label does not mean the backend is still missing its production persistence layer.

## Local readiness command

Run the full local backend readiness gate with:

```bash
bun run backend:ready
```

This runs:

```bash
bun run test
bun run lint
bun run smoke:api
bun run database:check:build
```

Use `bun run dev` separately when you want to start the development server.

## Runtime model

Development uses Bun directly:

```bash
bun run dev
```

Compiled runtime uses Node:

```bash
bun run build
node dist/main.js serve
```

This split is intentional. Bun is the package manager and local TypeScript watch runtime. Node is the conservative compiled production runtime.

## Persistence model

Runtime repositories persist to relational tables behind repository ports. Use cases that write through several repositories run in a single database transaction, and the schema is migrated automatically at startup.

Supported providers:

```text
DATABASE_PROVIDER=sqlite
DATABASE_PROVIDER=postgresql
```

SQLite is the default single-node self-hosting option. PostgreSQL is the recommended provider for multi-instance or larger deployments.

The SQL store owns these tables:

```text
schematica_json_store_metadata
schematica_json_store_collections
schematica_json_store_records
```

Schema lifecycle metadata is stored with schema version `1`. Startup rejects databases created by newer schema versions.

Admin snapshot, backup, restore, integrity, and compaction operate through the same SQL-backed collection store. Multi-collection restore is atomic under SQL.

## Frontend API contract

Frontend bootstrap starts here:

```http
GET /api/v3/system/info
```

Core public runtime probes:

```http
GET /api/v3/health
GET /api/v3/docs-json
```

The backend exposes stable API contract headers:

```text
x-request-id
x-schematica-api-contract
x-schematica-version
etag
```

CORS exposes those headers to browser JavaScript. Active OpenAPI document mutation responses include both `revision` and `etag` in the body, and mutation requests use `If-Match` for optimistic concurrency.

Import apply uses the precondition value published in:

```text
summary.applyPreconditionEtag
```

Export artifacts expose source document metadata in:

```text
metadata.sourceDocumentRevision
metadata.sourceDocumentEtag
```

## Operational commands

Database check:

```bash
bun run database:check:build
```

API smoke check:

```bash
bun run smoke:api
```

Production readiness check:

```bash
bun run production:check:build
```

The production readiness check is intended for deployment configuration, not the development `.env`. It correctly fails with development auth, wildcard CORS, or localhost public URLs.

## Explicit non-goals already decided

No legacy internal database migration runner is included. Existing users should export or take their OpenAPI document from the old version and import it into v3.

The backend does not depend on WebSocket collaboration for editing. HTTP optimistic concurrency is the mandatory conflict guard.

Frontend code is not included in this backend package. Frontend rewrite should begin after this backend baseline is applied and validated.

## Stop condition

After this backend baseline is applied, backend feature coding should stop unless a frontend integration bug reveals a concrete API issue. The next phase is the frontend rewrite against this backend contract.
