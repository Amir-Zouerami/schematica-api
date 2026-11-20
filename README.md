# Schematica API v3 Rewrite Foundation

This backend is the clean-architecture foundation for the Schematica v3 rewrite.

## Current scope

- NestJS on the default Express platform.
- TypeScript 6 compile path with Bun as the official package manager/dev runner.
- Dedicated Pino-backed platform logger.
- Typed runtime environment facade.
- Health, diagnostics, Swagger, and frontend bootstrap endpoints.
- No legacy database migration runner.
- SQL-backed persistence for SQLite by default and PostgreSQL through `pg`, behind repository ports.

## Architecture rules

- Domain code must not import Nest, HTTP, ORM, storage, or logger implementations.
- Application/use-case code may depend on ports/interfaces only.
- Infrastructure code implements ports and owns concrete DB/storage/logger integrations.
- Presentation code owns controllers, DTOs, pipes, and HTTP mapping.
- Non-trivial types belong in module-level `types/` folders.
- JSDoc should explain business rules and design nuance, not repeat TypeScript signatures.

## Backend readiness

Run the local backend readiness gate before starting frontend integration:

```bash
bun run backend:ready
```

See [`docs/BACKEND_PRODUCTION_READY.md`](docs/BACKEND_PRODUCTION_READY.md) for the backend freeze contract, SQL persistence baseline, and frontend integration anchors.

## Development

```bash
bun install
bun run dev
```

The dev runner uses Bun native TypeScript watch mode. Production still runs compiled CommonJS through Node.

## Runtime commands

After build, the emitted entrypoint supports explicit commands:

```bash
node dist/main.js serve
node dist/main.js serve --config .env --data-dir ./data --port 3000
node dist/main.js healthcheck
node dist/main.js init-config --config .env
```

`--data-dir` sets uploads, logs, backups, local-state backup/export directories, and the default SQLite database path together. Environment variables still remain supported; CLI flags are applied last.

Health check:

```bash
curl http://localhost:3000/api/v3/health
```

Diagnostics:

```bash
curl http://localhost:3000/api/v3/diagnostics
```

## Release helpers

```bash
bun run release:source
bun run release:binary
```

Release artifacts are written under `release/` with a `release-manifest.json` used by diagnostics. Docker remains optional.

## SQL persistence and local state backups

Runtime repositories persist to relational tables when `DATABASE_PROVIDER` is `sqlite` or `postgresql`. The default configuration uses SQLite at `file:./data/schematica.sqlite`; PostgreSQL uses `DATABASE_PROVIDER=postgresql` plus a PostgreSQL connection string in `DATABASE_URL`. The schema is created and upgraded automatically at startup. Admin state backup, restore, integrity and compaction routes operate on the same tables, and a backup taken on one engine restores onto the other:

```text
GET    /api/v3/admin/state/snapshot
GET    /api/v3/admin/state/integrity
POST   /api/v3/admin/state/compact
POST   /api/v3/admin/state/backups
GET    /api/v3/admin/state/backups
GET    /api/v3/admin/state/backups/:backupId
POST   /api/v3/admin/state/backups/:backupId/restore
DELETE /api/v3/admin/state/backups/:backupId
```

`--data-dir ./data` now binds uploads, logs, backups, local state snapshot directories, and the default SQLite path together. Set `BACKUPS_DIR` explicitly when backups should live on a different mounted volume. A real restore still requires `confirmation: "RESTORE_LOCAL_STATE"`; dry-run restore remains the default. Real compaction requires `confirmation: "COMPACT_LOCAL_STATE"` and should be preceded by a backup plus `GET /api/v3/admin/state/integrity`.
