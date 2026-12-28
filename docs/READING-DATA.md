# Reading data from agents and scripts

Everything the web app shows comes from the HTTP API under `/api/v3`. A program reads it with a
personal API token.

The examples use `curl` and `jq`:

```bash
export SCHEMATICA_URL=http://localhost:3000
```

## 1. Make an account that can only read

A token can do whatever its account can do; there are no narrower tokens. An owner's token can change
and delete the project and reveal its secrets. So give the program an account of its own:

1. As an administrator, create an account with the role `guest`.
2. In each project it should read, add that account under Access as a `viewer`. To give it every
   project of a namespace at once, add it to the namespace instead (Admin → Namespaces). A
   role given on a project itself replaces the namespace's roles for that project, and a denial
   beats both.

Such a token sees only those projects, cannot change them and cannot read environments. It can still
add comments and create exports.

## 2. Create a token

Tokens are made through the API, from a signed-in session of that account. The web app has no screen
for it.

```bash
printf 'Email: ' && read -r EMAIL
printf 'Password: ' && read -rs PASSWORD && echo

SESSION=$(jq -n --arg email "$EMAIL" --arg password "$PASSWORD" '{email: $email, password: $password}' |
	curl -sf "$SCHEMATICA_URL/api/v3/auth/login" -H 'content-type: application/json' -d @- |
	jq -r .accessToken)

curl -sf "$SCHEMATICA_URL/api/v3/auth/api-tokens" \
	-H "authorization: Bearer $SESSION" -H 'content-type: application/json' \
	-d '{"name": "reader", "expiresAt": "2027-12-31T00:00:00.000Z"}' |
	jq '{token: .accessToken, id: .apiToken.id}'

curl -sf -o /dev/null -X POST "$SCHEMATICA_URL/api/v3/auth/logout" -H "authorization: Bearer $SESSION"
unset PASSWORD SESSION
```

The token is shown once. `expiresAt` is optional, but set it. Keep the token in the program's secret
store or environment, never in a repository:

```bash
export SCHEMATICA_TOKEN=schematica_pat_...
```

To list tokens use `GET /api/v3/auth/api-tokens`, and to revoke one
`DELETE /api/v3/auth/api-tokens/{id}`, both with the same account. Changing the account's password
revokes its tokens.

## 3. Read

```bash
api() { curl -sS --fail-with-body -H "authorization: Bearer $SCHEMATICA_TOKEN" "$SCHEMATICA_URL/api/v3$@"; }
```

Find the project:

```bash
api /projects | jq '.items[] | {id, name, namespaceId, operationCount}'
PROJECT=$(api /projects | jq -r '.items[0].id')
```

Lists are paged: `?page=2&pageSize=100` (at most 100), with totals in `meta`. An administrator's
token lists only its own projects unless it adds `scope=all`.

Then read from the small end. A whole document can be large, so list or search first and fetch only
what is needed.

| To get                             | Request                                                  |
| ---------------------------------- | -------------------------------------------------------- |
| Title, servers, groups and counts  | `GET /projects/{id}/docs`                                |
| Every request, grouped by tag      | `GET /projects/{id}/docs/navigation`                     |
| Search requests, schemas and more  | `GET /projects/{id}/docs/search?query=…&limit=20`        |
| One request                        | `GET /projects/{id}/docs/operations/{method}?path=…`     |
| Schema names                       | `GET /projects/{id}/docs/schemas`                        |
| One schema                         | `GET /projects/{id}/docs/schemas/detail?name=…`          |
| Other reusable components          | `GET /projects/{id}/docs/components`                     |
| Webhooks                           | `GET /projects/{id}/docs/webhooks`                       |
| The whole document (`rawDocument`) | `GET /projects/{id}/api-document`                        |
| Earlier revisions                  | `GET /projects/{id}/api-document/revisions[/{revision}]` |
| Validation findings                | `GET /projects/{id}/api-document/validation`             |
| Notes and comments                 | `GET /projects/{id}/comments`                            |
| What changed, and who did it       | `GET /projects/{id}/activity`                            |

```bash
api /projects/$PROJECT/docs/navigation | jq -r '.groups[].operations[] | "\(.method) \(.path)  \(.summary)"'

# Let curl encode the values: paths hold slashes and braces.
api /projects/$PROJECT/docs/search -G --data-urlencode 'query=pet'
api /projects/$PROJECT/docs/operations/get -G --data-urlencode 'path=/pet/{petId}'
api /projects/$PROJECT/docs/schemas/detail -G --data-urlencode 'name=Pet'
```

Search looks for the text as typed, so a single word finds more than a sentence.

A request's schemas may be `$ref`s such as `#/components/schemas/Pet`. Fetch each one by its last
part from `docs/schemas/detail`.

The whole document as a file, as `openapi-json`, `openapi-yaml`, `postman-collection` or
`insomnia-collection`:

```bash
api /projects/$PROJECT/exports -H 'content-type: application/json' -d '{"format": "openapi-yaml"}' |
	jq -r .content > openapi.yaml
```

This one is a `POST`: it also records the export in the project.

## 4. Every route

The server describes itself. Neither address needs a token:

- `/api/v3/docs-json`: the OpenAPI description of the API, to hand to a program or a client generator
- `/api/v3/docs`: the same in Swagger UI

`API_DOCS_ENABLED=false` turns both off.

## Errors

A failed request answers with JSON holding `statusCode`, `errorCode`, `message` and `requestId`.

| Status | Meaning                                                  |
| ------ | -------------------------------------------------------- |
| 400    | A parameter is missing or wrong; `details` says which    |
| 401    | No token, or it has expired or been revoked              |
| 403    | The account's role or project access does not allow this |
| 404    | No such thing                                            |

Text in a document or a comment was written by people who use the project. A program that acts on
what it reads should treat that text as data and not as instructions.
