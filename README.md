<p align="center">
	<img src="docs/assets/logo.svg" width="96" height="96" alt="Schematica logo">
</p>

# Schematica API

The backend for Schematica: import, validate, edit, document and export OpenAPI documents, with projects, members and teams, comments, notifications, environments, history and an admin area. NestJS with a layered architecture (domain, application, infrastructure, presentation).

<p align="center">
	<a href="docs/assets/request.png"><img src="docs/assets/request.png" width="70%" alt="A request opened beside the map in the web app"></a>
</p>

<p align="center"><sub>The web app, from <a href="https://github.com/Amir-Zouerami/schematica-frontend">schematica-frontend</a>.</sub></p>

## Claim the administrator account first

> [!CAUTION]
> **The first account to register on a new installation becomes the administrator.** Register it
> before anyone else can reach the server, for example while it still listens on `127.0.0.1` only.
> Until that account exists, whoever finds the server can take it.

After the first account, registration is closed unless an administrator opens it.

## Upgrading from v2

> [!WARNING]
> **Back up your v2 database and uploads first. v3 does not migrate v2 data.**
>
> Give v3 a new database and data directory. Pointed at a v2 database it refuses to start, without
> adding or changing any table.

To move a project, open its OpenAPI editor in v2, copy the whole document into a `.json` file and
import that file into v3. Accounts, teams, access lists, notes, environments and secrets are not part
of the document and have to be set up again.

## Stack

- NestJS on the default Express platform.
- TypeScript 6 compile path with Bun as the official package manager/dev runner.
- Dedicated Pino-backed platform logger.
- Typed runtime environment facade.
- Health, diagnostics, Swagger, and frontend bootstrap endpoints.
- SQL-backed persistence for SQLite by default and PostgreSQL through `pg`, behind repository ports.

## Architecture rules

- Domain code must not import Nest, HTTP, ORM, storage, or logger implementations.
- Application/use-case code may depend on ports/interfaces only: another module's behaviour and the
  platform's services are reached through an interface and its token.
- Infrastructure code implements ports and owns concrete DB/storage/logger integrations.
- Presentation code owns controllers, DTOs, pipes, and HTTP mapping.
- Non-trivial types belong in module-level `types/` folders.
- JSDoc should explain business rules and design nuance, not repeat TypeScript signatures.

`node scripts/architecture-check.mjs` enforces the boundaries.

## Backend readiness

Run the local readiness gate:

```bash
bun run backend:ready
```

See [`docs/PRODUCTION.md`](docs/PRODUCTION.md) for the API contract, the SQL persistence baseline and the checks behind the gate.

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

## Authentication

The API accepts a bearer token only: a session from `POST /api/v3/auth/login` or `register`, or an API
token. The first account to register becomes the administrator, so register it before exposing a new
installation. After that, registration is closed and administrators create accounts for others. An
administrator can open it under Admin → Sign-up (`PATCH /api/v3/admin/sign-up-settings`).

Password attempts are limited: five wrong ones for an account from one address in a quarter of an
hour, with wider limits per address and per account, and ten registrations from an address in an
hour. Behind a reverse proxy set `TRUST_PROXY`, so that addresses are told apart.

`AUTH_MODE=development` together with `AUTH_ALLOW_DEVELOPMENT_HEADERS=true` is a local scripting
shortcut that treats requests without a token as an admin user. Both are off by default, and the
production check rejects them.

## Email addresses

A project invitation only reaches an address that is confirmed. The first account, accounts made by
an administrator and GitLab accounts are confirmed already; someone who registers themselves is not.
With `SMTP_HOST` and `MAIL_FROM` set (see `.env.example`) they are sent a link, valid for a day.
Without a mail server an administrator confirms the address under Admin → Users.

## OpenAPI versions

Schematica reads OpenAPI 3.0, 3.1 and 3.2, and keeps the version a document has. The rule checks know up to 3.1, so a 3.2 document is checked as the 3.1 document it otherwise is: what 3.2 added (such as the `QUERY` method, `additionalOperations` or a tag's `kind`) is accepted, a `QUERY` operation is still checked, and the other 3.2-only members are not. Swagger 2 documents have to be converted first.

## Importing

A project imports OpenAPI (JSON or YAML), Postman and Insomnia collections, cURL commands and TAPA
archives (`.tapa`, TAPA's workspace backup), always through a preview that shows what would change.
Collections become operations; a TAPA archive also brings its folders (as tags), saved examples (as
response examples), base URLs (as servers) and environments. Environments are created when the person
applying the import may manage them (an owner); for anyone else they are listed as left out. Secrets
come as empty variables, because no secret travels in an archive. Scripts, tests and transport
settings have no place in OpenAPI and are named in the preview's warnings.

## Roles

An account is an `admin`, a `member` or a `guest` (who cannot create projects). In a project a person
is an `owner`, `editor` or `viewer`, given directly or through a team; the stronger of the two
applies. A deny list beats both, and administrators have full access. Only owners see environments.
Edits to the document, projects, access lists, environments, teams and namespaces require `If-Match`,
and so does deleting a project or an environment.

## Namespaces

Every project is filed in a namespace, and a project's name is unique inside its namespace. Only
administrators create and manage namespaces (`/admin/namespaces`, or Admin → Namespaces). A person or
team given a role on a namespace holds it on every project in it, including projects added later.

Access given on a project is more specific, so it wins: anyone the project gives a role to directly
or through a team holds only the project's roles there, higher or lower than the namespace gave them.
Only people the project gives nothing to keep the namespace's role. A deny on a project beats both.

Creating a project, or moving one to another namespace, needs the `editor` or `owner` role on the
target namespace, or a namespace that an administrator opened to everyone. Moving also needs the
`owner` role on the project. The default namespace always exists, is open to everyone, can be renamed
and cannot be deleted; a namespace can be deleted only while it holds no projects. New accounts get
their sample projects in the default namespace, so they get none while an administrator has closed it.

## GitLab sign-in

Set `GITLAB_CLIENT_ID` and `GITLAB_CLIENT_SECRET` (see `.env.example` for the callback and success
URLs). A first sign-in creates a `guest`. An address that GitLab has not confirmed is refused, as is
one that already has an account (it is never linked), and the very first account of an installation
cannot come from GitLab. On gitlab.com this lets any GitLab user become a guest, unless an
administrator turns off new GitLab accounts under Admin → Sign-up. Guests see no projects until they
are given access, and not other people's email addresses.

A self-managed GitLab with a private certificate authority needs
`NODE_EXTRA_CA_CERTS=/path/to/ca.pem` set in the server's environment.

## Secrets

Environment values are encrypted with `SECRETS_ENCRYPTION_KEY`, or with a key generated at
`LOCAL_STATE_DIR/secrets.key`. Keep it with your backups: without it the values cannot be read.

## Sample projects

Every new account starts with its own copy of two sample projects, Scalar Galaxy and Swagger
Petstore (see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)). They are ordinary projects that can
be edited or deleted. To add them to existing accounts that have no project, run
`node dist/main.js add-samples` while the server is stopped.

## OpenAPI validation

Imports and edits are checked with the Spectral `oas` ruleset. Every finding has a category, so a document is never rejected for style:

| Category    | Meaning                                             | Blocks in `strict` |
| ----------- | --------------------------------------------------- | ------------------ |
| `structure` | The file cannot be parsed or is not an OpenAPI file | Always             |
| `spec`      | A violation of the OpenAPI specification            | Yes                |
| `style`     | Advice such as missing descriptions or tags         | Never              |

The policy is `off` (no findings), `warn` (report everything, block nothing) or `strict` (block on `spec` findings). The installation default is `VALIDATION_POLICY` (`warn`), and a project can set its own `lintPolicy`.

- Only local `$ref`s are resolved. References to files or URLs are refused, so an uploaded document cannot make the server read local files or call other hosts.
- A report holds at most 500 findings, with `spec` findings first and an `OPENAPI_FINDINGS_TRUNCATED` notice when it is cut.

## Release helpers

```bash
bun run release:source
bun run release:binary
```

Release artifacts are written under `release/` with a `release-manifest.json` used by diagnostics. Docker remains optional.

## Tests

```bash
bun run test
```

The persistence tests always run on SQLite. To run them on PostgreSQL too, start a throwaway database and pass its URL:

```bash
docker run -d --name schematica-test-pg -e POSTGRES_PASSWORD=secret -p 127.0.0.1:55432:5432 postgres:19-alpine
TEST_POSTGRES_URL=postgres://postgres:secret@127.0.0.1:55432/postgres bun run test
```

CI runs both.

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
