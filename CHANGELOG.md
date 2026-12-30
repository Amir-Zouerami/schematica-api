# Changelog

All notable changes to the Schematica server are kept here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [3.4.1] - 2026-12-30

### Changed

- Release workflow now verifies `schematica-frontend`'s `package.json` version and `CHANGELOG.md` entry match the tag.
- Bundled web app updated to 3.4.1 (fixes the **All namespaces** canvas heading).
- Default `APP_VERSION` updated to `3.4.1`.

## [3.4.0] - 2026-12-30

### Changed

- Bundled web app updated to 3.4.0 (bulk project transfer across namespaces in the admin panel).
- Default `APP_VERSION` updated to `3.4.0`.

## [3.3.0] - 2026-12-30

### Changed

- The default namespace can now be deleted once all projects are moved out of it, as long as at least one other namespace remains.
- Default `APP_VERSION` updated to `3.3.0`.

## [3.2.0] - 2026-12-30

### Changed

- Release workflow extracts release notes directly from `CHANGELOG.md` using exact version matching instead of separate files in `docs/releases/`.
- Bundled web app updated to 3.2.0 (full-page `/admin` console, namespace filter rail, backup download/delete wiring, and mobile layout improvements).

### Removed

- Duplicate release note files under `docs/releases/` (now kept solely in `CHANGELOG.md`).

## [3.1.0] - 2026-12-29

### Added

- Namespaces. Projects are filed in namespaces, and a project's name only has to be unique inside its namespace.
- Administrators manage namespaces with `GET/POST /admin/namespaces` and `PATCH/DELETE /admin/namespaces/:namespaceId`. Everyone signed in can list them with `GET /namespaces`.
- A namespace can give people and teams a role (owner, editor or viewer) on every project inside it, including projects added later.
- A namespace can be opened so that everyone may create projects in it. Otherwise creating a project needs the editor or owner role on the namespace.
- The access list of a project reports what its namespace gives people (`inherited`).
- Namespace changes are recorded in the audit trail.
- OpenAPI 3.2. A 3.2 document can be imported, read, edited and exported, and keeps its version. `QUERY` operations are ordinary operations everywhere: the documentation, the editors, history and the Postman and Insomnia exports. The rule checks run on a 3.1 copy with what 3.2 added taken out, so a `QUERY` operation, a tag's `kind` or `parent`, `additionalOperations`, `itemSchema` and similar are not reported as unknown members; a `QUERY` operation is still checked, in the place of a method its path does not use. Imports of TAPA, Postman and Insomnia collections with a `QUERY` request write a 3.2 document.
- A document that holds a `QUERY` operation is a 3.2 document: adding one in the editor, or opening a file that labels itself 3.1 but has one, makes it 3.2. Merging an import keeps the newer version of the two, so merging an older file never takes a 3.2 document back to 3.1.
- Import a TAPA archive (`sourceFormat: tapa-archive`). Folders become tags, requests become operations, saved examples become response examples, base URLs become servers, and what OpenAPI cannot hold (scripts, tests, shared headers, `QUERY` requests, AWS signing) is named in the preview warnings.
- A TAPA archive import keeps descriptions: a collection's becomes the document's, a folder's its tag's, and a request's and a parameter's their own.
- A path parameter written `:name` is read in any script (for example `:شناسه`), not only in Latin letters, in TAPA, Postman and Insomnia imports.
- A Postman or Insomnia collection with several requests to the same method and path no longer silently overwrites one: it keeps the first and names what it left out in the preview. A request with a method OpenAPI has no operation for (`CONNECT`, say) is left out the same way.
- A header or query value that TAPA withheld on export (`***REDACTED***`) is left out of a Postman collection import too.
- A refused OpenAPI version says which version it was and which Schematica reads, and a Swagger 2 document is told to convert first.
- Projects report how many operations their current API document holds (`operationCount`, 0 before one is imported), in the project list, in a project and in its workspace summary.
- Environments in an import. A preview lists them (`environments`), and applying creates them in the project when the person may manage environments, secrets as empty variables. The apply response says what was created and what was skipped and why (`environments.created`, `environments.skipped`).

### Changed

- `POST /projects` needs a `namespaceId`. `PATCH /projects/:projectId` accepts one to move the project, which needs the owner role on the project and the right to create projects in the new namespace. Projects carry their `namespaceId`.
- Access given on a project replaces a person's or team's namespace role there, higher or lower. A denial on a project still beats every grant.
- Project lists are ordered by namespace, then newest first.
- Notifications about a project also reach the people its namespace gives a role.
- The sample projects of a new account go into the default namespace, with a number added to the name when it is already taken. They are not added while an administrator has closed that namespace to everyone.
- Choosing a project or namespace name that is taken says which name it is and asks for another, including when two people save the same name at the same moment.
- Error messages say more. The error codes, status codes and the shape of the error body are unchanged; only the text is.
    - A rejected request body names each field that is missing or wrong, for example `name is too long: at most 120 characters`, with the full path inside lists (`links[1].name is required`). They are still listed in `details`.
    - Framework answers such as "Bad Request" and "Not Found" now say what was wrong: `An id in the address is not a valid UUID.`, `There is no such address: GET /…`.
    - A refusal because of a role says which role, and how to get another.
    - A stale edit says the document changed and to reload it, a missing document says to import one, and a rejected import names the first problem and where it is, and what to change if the cause is the strict validation setting.

### Upgrading

- The database is upgraded to schema version 9 on first start. Back up the `data` directory first: an older version refuses to open an upgraded database.
- Every existing project moves into a namespace called Default, which everyone may create projects in. When two projects in one namespace shared a name regardless of case, the newer one gets ` (2)` added to its name, or part of its id when that name is taken too.
- State snapshots made before this version still restore: their projects go into the default namespace, and a later project whose name is taken there gets ` (2)`, ` (3)` and so on. Their import jobs get no environments.
- The Default namespace can be renamed but not deleted. Any other namespace can be deleted only while it holds no projects.

## [3.0.1] - 2026-11-30

### Changed

- The projects page is a canvas, like the request map: drag it to move, use the wheel to pan, and Ctrl+wheel or two fingers to zoom. It no longer scrolls.
- The app starts in the light theme. The moon button switches to dark, and the choice is remembered.

## [3.0.0] - 2026-11-30

Version 3 is a rewrite of the server and the web app. Nothing is migrated from v2: see [Upgrading from v2](README.md#upgrading-from-v2).

### Added

- Sign in with an email address.
- Import OpenAPI (YAML or JSON), Postman, Insomnia and cURL, with a preview before anything changes. Export to Insomnia, OpenAPI and Postman.
- Earlier revisions of a document can be viewed and restored.
- Project invitations, and two sample projects for every new account.
- Administrators create accounts, decide whether people may sign up, and make backups from the admin panel.
- Optional email confirmation through your own mail server.
- SQLite or PostgreSQL.
- Layouts for phones and tablets, and GitHub's colours in the code editors.

[3.4.1]: https://github.com/Amir-Zouerami/schematica-api/compare/v3.4.0...v3.4.1
[3.4.0]: https://github.com/Amir-Zouerami/schematica-api/compare/v3.3.0...v3.4.0
[3.3.0]: https://github.com/Amir-Zouerami/schematica-api/compare/v3.2.0...v3.3.0
[3.2.0]: https://github.com/Amir-Zouerami/schematica-api/compare/v3.1.0...v3.2.0
[3.1.0]: https://github.com/Amir-Zouerami/schematica-api/compare/v3.0.1...v3.1.0
[3.0.1]: https://github.com/Amir-Zouerami/schematica-api/compare/v3.0.0...v3.0.1
[3.0.0]: https://github.com/Amir-Zouerami/schematica-api/releases/tag/v3.0.0
