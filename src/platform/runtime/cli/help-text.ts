export const cliHelpText = `Schematica API v3

Usage:
  schematica serve [--config .env] [--host 0.0.0.0] [--port 3000] [--data-dir ./data]
  schematica healthcheck [--config .env] [--url http://127.0.0.1:3000/api/v3/health]
  schematica database-check [--config .env] [--database-provider sqlite] [--database-url file:./data/schematica.sqlite]
  schematica add-samples [--config .env]   Give sample projects to accounts that have none
  schematica production-check [--config .env] [--strict] [--json]
  schematica init-config [--config .env] [--force]

Common flags:
  --config <path>              Load KEY=value config before bootstrapping. Defaults to .env when present.
  --data-dir <path>            Sets local state/uploads/logs/backups directories and SQLite DATABASE_URL.
  --host <host>                Overrides HOST.
  --port <port>                Overrides PORT.
  --public-assets-dir <path>   Overrides PUBLIC_ASSETS_DIR.
  --api-docs-enabled <bool>    Enables or disables Swagger UI/JSON routes.
  --api-docs-path <path>       Overrides the Swagger UI route segment.
  --api-docs-json-path <path>  Overrides the Swagger JSON route segment.
  --database-provider <name>   Overrides DATABASE_PROVIDER (sqlite or postgresql).
  --database-url <url>         Overrides DATABASE_URL.
  --strict                     production-check treats warnings as failures.
  --json                       production-check emits machine-readable JSON.

Examples:
  node dist/main.js serve --config .env.production
  node dist/main.js healthcheck --url http://127.0.0.1:3000/api/v3/health
  node dist/main.js database-check --config .env.production
  node dist/main.js production-check --config .env.production --strict
`;
