# Running Schematica in production

## Build and run

Bun installs and builds; the compiled server is plain CommonJS and runs on Node 22.13 or later (24 is
what CI and the Docker image use).

```bash
bun install
bun run build
node dist/main.js serve
```

Put a built frontend in `public/`, or point `PUBLIC_ASSETS_DIR` at it.

## Docker

```bash
docker build -t schematica .
docker run -d --name schematica -p 127.0.0.1:3000:3000 \
  -e APP_PUBLIC_URL=https://schematica.example.com \
  -e CORS_ORIGIN=https://schematica.example.com \
  -v schematica-data:/app/data \
  schematica
```

The image runs in production mode, so it exits at startup unless `APP_PUBLIC_URL` and `CORS_ORIGIN`
are set to real values. It runs as the `node` user and keeps the database, uploads, backups and the
generated secrets key in `/app/data`; a host directory mounted there must be writable by uid 1000.

A built frontend copied into `public/` before `docker build` is included in the image.

## Before exposing it

```bash
bun run production:check:build
```

It refuses development authentication, wildcard CORS and localhost public URLs. It is meant for a
deployment's configuration, not for a development `.env`.

Register the first account (the administrator) before the server is reachable: until it exists,
anyone can claim it. Afterwards registration is closed unless an administrator opens it. If GitLab
sign-in points at gitlab.com, decide whether new GitLab accounts are accepted. Terminate TLS at the
reverse proxy and set `TRUST_PROXY=1` (or the number of proxies), or the sign-in limits treat every
visitor as one.

## Data

`DATABASE_PROVIDER` is `sqlite` (default, single node) or `postgresql`. The schema is created and
upgraded at startup, each migration in its own transaction, and a database from a newer version is
refused. Check a database with:

```bash
bun run database:check:build
```

Back up all of these together:

- the database, or an admin state backup (`BACKUPS_DIR`), which restores onto either engine;
- `UPLOADS_DIR`, which holds profile pictures;
- the secrets key: `SECRETS_ENCRYPTION_KEY`, or `LOCAL_STATE_DIR/secrets.key`.

Take a copy of the database before upgrading. Migrations only go forwards.
Nothing is migrated from v2, and a v2 database is refused: see [Upgrading from v2](../README.md#upgrading-from-v2).

## HTTP contract

```text
GET /api/v3/system/info
GET /api/v3/health
GET /api/v3/docs-json      (when API docs are enabled)
```

Responses carry `x-request-id`, `x-schematica-api-contract`, `x-schematica-version` and, where a
resource can be edited, `etag`; CORS exposes them. Edits to the document, projects, access lists,
environments and teams, and deleting a project or environment, require `If-Match`: without it they answer 428, with a stale one 412. Applying an
import takes the precondition from the preview's `diff.summary.applyPreconditionEtag`.

## Checks

```bash
bun run check           # types, lint, architecture boundaries, tests
bun run smoke:api       # builds, starts the server and probes it
```
