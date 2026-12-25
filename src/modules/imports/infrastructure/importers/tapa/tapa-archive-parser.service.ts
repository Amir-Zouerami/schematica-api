import type { ImportedEnvironment } from '@/modules/imports/domain/types/imported-environment.interface';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import { ApplicationError } from '@/shared/application/application-error';

import type {
	CollectionImportWarning,
	ImportedHttpOperation,
	ImportedParameter,
	ImportedRequestBody,
	ImportedResponseExample,
	ImportedSecurityScheme,
	ParsedCollectionImport,
} from '../collection/types/imported-http-operation.interface';

import {
	buildObjectExample,
	buildObjectSchema,
	inferJsonSchema,
	inferMediaType,
	isReservedHeader,
} from '../collection/collection-body.helpers';
import {
	asObjectArray,
	isHttpMethod,
	maybeParseJson,
	normalizePathFromUrl,
	parseJsonObject,
	readArray,
	readBoolean,
	readObject,
	readString,
	readStringOrNumber,
} from '../collection/import-json.helpers';

const archiveName = 'TAPA archive';
const variableKeyPattern = /^[A-Za-z_][A-Za-z0-9_.-]*$/;
/** What TAPA writes in place of a value it would not export. */
const redacted = '***REDACTED***';

interface Auth {
	readonly schemes: readonly ImportedSecurityScheme[];
	readonly requirements: readonly OpenApiJsonObject[];
}

interface Scope {
	readonly collection: OpenApiJsonObject | null;
	/** Folders from the collection down to the request's own. */
	readonly folders: readonly OpenApiJsonObject[];
}

/**
 * Reads a TAPA `.tapa` archive, the workspace backup TAPA exports. Folders become tags, requests
 * become operations, saved examples become response examples, base URLs become servers and
 * environments come along as environments. Scripts, tests and transport settings have no place in
 * OpenAPI, so they are named in a warning instead.
 */
export class TapaArchiveParserService {
	parse(content: string): ParsedCollectionImport {
		const root = parseJsonObject(content, archiveName);
		const requests = asObjectArray(readArray(root, 'requests'));
		const collections = asObjectArray(readArray(root, 'collections'));
		if (!Array.isArray(root['requests']) || !Array.isArray(root['collections'])) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'This does not look like a TAPA archive: it has no "collections" and "requests" lists. Export one from TAPA with Export → TAPA archive.',
			);
		}

		const warnings: CollectionImportWarning[] = [];
		const version = readString(root, 'version');
		if (version !== null && !version.startsWith('1.')) {
			warnings.push({
				code: 'TAPA_VERSION_UNKNOWN',
				message: `This archive is version ${version}; only version 1 was tested. Check the result.`,
				path: '$.version',
			});
		}

		const folders = asObjectArray(readArray(root, 'folders'));
		const examples = asObjectArray(readArray(root, 'examples'));
		const environments = asObjectArray(readArray(root, 'environments'));
		const context = new Context(collections, folders, examples, environments, warnings);

		const ordered = [...requests.entries()].sort(([, left], [, right]) =>
			context.order(left).localeCompare(context.order(right)),
		);
		const seen = new Map<string, string>();
		const operations = ordered.flatMap(([index, request]) => {
			const operation = context.operation(request, `$.requests[${String(index)}]`);
			if (operation === null) return [];
			// An OpenAPI path holds one operation per method, so the first request to say it keeps it.
			const key = `${operation.method} ${operation.path}`;
			const first = seen.get(key);
			if (first !== undefined) {
				warnings.push({
					code: 'TAPA_DUPLICATE_OPERATION',
					message: `“${operation.name}” sends ${key} like “${first}”, and OpenAPI describes it once. Only “${first}” was imported.`,
					path: `$.requests[${String(index)}]`,
				});
				return [];
			}
			seen.set(key, operation.name);
			return [operation];
		});

		if (operations.length === 0) {
			warnings.push({
				code: 'TAPA_NO_REQUESTS_FOUND',
				message: 'No requests that OpenAPI can describe were found in the TAPA archive.',
				path: '$.requests',
			});
		}
		context.warnOnceAboutWhatIsLeftOut(requests, collections, folders);

		const description = collections
			.flatMap((collection) => readString(collection, 'description')?.trim() || [])
			.join('\n\n');
		return {
			title: titleOf(collections),
			...describe(description),
			...(Object.keys(context.tagDescriptions).length === 0
				? {}
				: { tagDescriptions: context.tagDescriptions }),
			operations,
			warnings,
			servers: [...context.servers],
			environments: context.environmentsToImport(),
		};
	}
}

function titleOf(collections: readonly OpenApiJsonObject[]): string {
	const names = collections.flatMap((collection) => readString(collection, 'name') ?? []);
	return names.length === 0 ? 'Imported TAPA archive' : names.join(', ');
}

class Context {
	readonly servers = new Set<string>();
	/** What the deepest folder of a tag says about it. */
	readonly tagDescriptions: Record<string, string> = {};
	private readonly collectionsById: ReadonlyMap<string, OpenApiJsonObject>;
	private readonly foldersById: ReadonlyMap<string, OpenApiJsonObject>;
	private readonly examplesByRequest: ReadonlyMap<string, readonly OpenApiJsonObject[]>;
	private readonly variables: ReadonlyMap<string, readonly string[]>;

	constructor(
		private readonly collections: readonly OpenApiJsonObject[],
		folders: readonly OpenApiJsonObject[],
		examples: readonly OpenApiJsonObject[],
		private readonly environments: readonly OpenApiJsonObject[],
		private readonly warnings: CollectionImportWarning[],
	) {
		this.collectionsById = byId(collections);
		this.foldersById = byId(folders);
		const grouped = new Map<string, OpenApiJsonObject[]>();
		for (const example of examples) {
			const requestId = readString(example, 'requestId');
			if (requestId === null) continue;
			grouped.set(requestId, [...(grouped.get(requestId) ?? []), example]);
		}
		this.examplesByRequest = grouped;
		this.variables = knownVariables(collections, environments);
	}

	/** Collection, folder and request positions, so operations come in the order TAPA shows them. */
	order(request: OpenApiJsonObject): string {
		const scope = this.scopeOf(request);
		const position = (entry: OpenApiJsonObject | null) =>
			String(readNumber(entry, 'position')).padStart(6, '0');
		return [position(scope.collection), ...scope.folders.map(position), position(request)].join(
			'/',
		);
	}

	operation(request: OpenApiJsonObject, path: string): ImportedHttpOperation | null {
		const method = (readString(request, 'method') ?? 'GET').toUpperCase();
		const name = readString(request, 'name') ?? 'Imported request';
		if (!isHttpMethod(method)) {
			this.warnings.push({
				code: 'TAPA_METHOD_UNSUPPORTED',
				message: `“${name}” uses ${method}, which OpenAPI has no operation for. It was skipped.`,
				path: `${path}.method`,
			});
			return null;
		}

		const rawUrl = readString(request, 'url') ?? '/';
		const normalized = normalizePathFromUrl(rawUrl);
		this.collectServer(rawUrl);
		const headers = enabled(readArray(request, 'headers')).flatMap(readHeader);
		const scope = this.scopeOf(request);
		const auth = this.authOf(request, scope, `${path}.auth`);
		const body = this.bodyOf(request, `${path}.body`);
		const pathRows = enabled(readArray(request, 'pathParams'));
		const pathDescriptions = new Map(
			pathRows.flatMap((entry): [string, string][] => {
				const key = readString(entry, 'key');
				const description = readString(entry, 'description') ?? '';
				return key === null || description === '' ? [] : [[key, description]];
			}),
		);
		const pathValues = new Map(
			pathRows.flatMap((entry): [string, string][] => {
				const key = readString(entry, 'key');
				const value = readString(entry, 'value') ?? '';
				return key === null ? [] : [[key, value === redacted ? '' : value]];
			}),
		);

		const tags = this.tagsOf(scope);
		this.describeTag(tags, scope);

		return {
			name,
			...describe(readString(request, 'description')),
			method,
			path: normalized.path,
			pathParameters: Array.from(normalized.path.matchAll(/\{([^}]+)\}/gu)).map((match) => ({
				name: match[1] ?? 'parameter',
				example: pathValues.get(match[1] ?? '') ?? '',
				...describe(pathDescriptions.get(match[1] ?? '')),
			})),
			queryParameters: queryOf(request, normalized.query),
			headerParameters: headers,
			cookieParameters: enabled(readArray(request, 'cookies')).flatMap(readPlain),
			requestBody: body,
			responseExamples: this.examplesOf(request),
			securitySchemes: auth.schemes,
			securityRequirements: auth.requirements,
			tags,
		};
	}

	environmentsToImport(): readonly ImportedEnvironment[] {
		const used = new Set<string>();
		const unique = (name: string) => {
			let candidate = name;
			for (let copy = 2; used.has(candidate.toLowerCase()); copy += 1) {
				candidate = `${name} (${String(copy)})`;
			}
			used.add(candidate.toLowerCase());
			return candidate;
		};
		const imported: ImportedEnvironment[] = [];
		for (const [index, environment] of this.environments.entries()) {
			const variables = this.variablesOf(
				readArray(environment, 'variables'),
				`$.environments[${String(index)}].variables`,
			);
			imported.push({
				name: unique(readString(environment, 'name')?.trim() || 'Environment'),
				variables,
			});
		}
		for (const [index, collection] of this.collections.entries()) {
			const variables = this.variablesOf(
				readArray(collection, 'variables'),
				`$.collections[${String(index)}].variables`,
			);
			if (variables.length === 0) continue;
			imported.push({
				name: unique(`${readString(collection, 'name') ?? 'Collection'} variables`),
				variables,
			});
		}
		return imported;
	}

	warnOnceAboutWhatIsLeftOut(
		requests: readonly OpenApiJsonObject[],
		collections: readonly OpenApiJsonObject[],
		folders: readonly OpenApiJsonObject[],
	): void {
		const scripts = requests.filter(
			(request) =>
				(readString(request, 'preRequestScript') ?? '') !== '' ||
				(readString(request, 'testScript') ?? '') !== '',
		).length;
		if (scripts > 0) {
			this.warnings.push({
				code: 'TAPA_SCRIPTS_NOT_IMPORTED',
				message: `${String(scripts)} request${scripts === 1 ? ' has' : 's have'} pre-request or test scripts. OpenAPI has no place for scripts, so they were not imported.`,
				path: '$.requests',
			});
		}
		const shared = [...collections, ...folders].some(
			(entry) => enabled(readArray(entry, 'sharedHeaders')).length > 0,
		);
		if (shared) {
			this.warnings.push({
				code: 'TAPA_SHARED_HEADERS_NOT_IMPORTED',
				message:
					'Headers shared by a collection or folder were not added to each request. Only headers set on a request itself are imported.',
				path: '$.collections',
			});
		}
	}

	private scopeOf(request: OpenApiJsonObject): Scope {
		const collection =
			this.collectionsById.get(readString(request, 'collectionId') ?? '') ?? null;
		const folders: OpenApiJsonObject[] = [];
		const seen = new Set<string>();
		let current = this.foldersById.get(readString(request, 'folderId') ?? '');
		while (current !== undefined && !seen.has(readString(current, 'id') ?? '')) {
			seen.add(readString(current, 'id') ?? '');
			folders.unshift(current);
			current = this.foldersById.get(readString(current, 'parentId') ?? '');
		}
		return { collection, folders };
	}

	/** One tag per request: the folders it sits in, led by the collection when there are several. */
	private tagsOf(scope: Scope): readonly string[] {
		const names = scope.folders.flatMap((folder) => readString(folder, 'name') ?? []);
		if (this.collections.length > 1 && scope.collection !== null) {
			names.unshift(readString(scope.collection, 'name') ?? 'Collection');
		}
		return names.length === 0 ? [] : [names.join(' / ')];
	}

	/**
	 * A request that begins with a variable, such as `{{baseUrl}}/pets`, is sent to whatever that
	 * variable holds, in the collection or in an environment: each such address is a server. One
	 * that is written out in full is a server by its origin, the path being the operation's.
	 */
	private describeTag(tags: readonly string[], scope: Scope): void {
		const [tag] = tags;
		const deepest = scope.folders.at(-1);
		const description =
			deepest === undefined ? '' : (readString(deepest, 'description')?.trim() ?? '');
		if (tag !== undefined && description !== '') this.tagDescriptions[tag] ??= description;
	}

	private collectServer(rawUrl: string): void {
		const leading = /^\{\{\s*([^}]+?)\s*\}\}/u.exec(rawUrl);
		if (leading !== null) {
			for (const value of this.variables.get(leading[1] ?? '') ?? []) {
				const address = absoluteAddress(value);
				if (address !== null) this.servers.add(address.href.replace(/\/+$/u, ''));
			}
			return;
		}
		const address = absoluteAddress(rawUrl);
		if (address !== null) this.servers.add(address.origin);
	}

	private authOf(request: OpenApiJsonObject, scope: Scope, path: string): Auth {
		const chain = [
			readObject(request, 'auth'),
			...[...scope.folders].reverse().map((f) => readObject(f, 'sharedAuth')),
			scope.collection === null ? null : readObject(scope.collection, 'sharedAuth'),
		];
		// TAPA reads a missing type as inherit too: that is what a folder that sets none has.
		const effective = chain.find(
			(auth) => auth !== null && !['', 'inherit'].includes(readString(auth, 'type') ?? ''),
		);
		return effective === undefined || effective === null
			? { schemes: [], requirements: [] }
			: this.authScheme(effective, path);
	}

	private authScheme(auth: OpenApiJsonObject, path: string): Auth {
		switch (readString(auth, 'type')) {
			case 'bearer':
				return scheme('bearerAuth', { type: 'http', scheme: 'bearer' });
			case 'basic':
				return scheme('basicAuth', { type: 'http', scheme: 'basic' });
			case 'digest':
				return scheme('digestAuth', { type: 'http', scheme: 'digest' });
			case 'apikey': {
				const location = readString(auth, 'apiKeyIn');
				return scheme('apiKeyAuth', {
					type: 'apiKey',
					name: readString(auth, 'apiKeyName') ?? 'X-API-Key',
					in: location === 'query' ? 'query' : 'header',
				});
			}
			case 'oauth2': {
				const authorizationUrl = readString(auth, 'oauth2AuthUrl');
				const tokenUrl = readString(auth, 'oauth2TokenUrl');
				if (
					authorizationUrl === null ||
					authorizationUrl === '' ||
					tokenUrl === null ||
					tokenUrl === ''
				) {
					this.unsupportedAuth('oauth2 without both its addresses', path);
					return { schemes: [], requirements: [] };
				}
				return scheme('oauth2Auth', {
					type: 'oauth2',
					flows: { authorizationCode: { authorizationUrl, tokenUrl, scopes: {} } },
				});
			}
			case 'awssigv4':
				this.unsupportedAuth('AWS Signature v4', path);
				return { schemes: [], requirements: [] };
			default:
				return { schemes: [], requirements: [] };
		}
	}

	private unsupportedAuth(what: string, path: string): void {
		this.warnings.push({
			code: 'TAPA_AUTH_UNSUPPORTED',
			message: `Authentication with ${what} is not imported as an OpenAPI security scheme.`,
			path,
		});
	}

	private bodyOf(request: OpenApiJsonObject, path: string): ImportedRequestBody | null {
		const raw = readString(request, 'body') ?? '';
		const contentType = declaredMediaType(request);
		switch (readString(request, 'bodyFormat')) {
			case 'json': {
				if (raw.trim() === '') return null;
				const example = maybeParseJson(raw);
				return {
					mediaType: contentType ?? 'application/json',
					raw,
					example,
					...(typeof example === 'object' && example !== null
						? { schema: inferJsonSchema(example) }
						: {}),
				};
			}
			case 'xml':
				return raw.trim() === ''
					? null
					: { mediaType: 'application/xml', raw, example: raw };
			case 'raw':
				return raw.trim() === ''
					? null
					: {
							mediaType: contentType ?? inferMediaType(raw),
							raw,
							example: maybeParseJson(raw),
						};
			case 'graphql': {
				const graphql = readObject(request, 'graphQL');
				const query = graphql === null ? '' : (readString(graphql, 'query') ?? '');
				if (query.trim() === '') return null;
				const variables = graphql === null ? '' : (readString(graphql, 'variables') ?? '');
				const example: OpenApiJsonObject = {
					query,
					...(variables.trim() === '' ? {} : { variables: maybeParseJson(variables) }),
				};
				return {
					mediaType: 'application/json',
					raw: JSON.stringify(example),
					example,
					schema: inferJsonSchema(example),
				};
			}
			case 'x-www-form-urlencoded': {
				// TAPA keeps the fields of a form body in `formData`, whichever way it is encoded.
				const parameters = enabled(readArray(request, 'formData')).flatMap(readFormField);
				return parameters.length === 0
					? null
					: {
							mediaType: 'application/x-www-form-urlencoded',
							raw: new URLSearchParams(
								parameters.map((p) => [p.name, p.example]),
							).toString(),
							example: buildObjectExample(parameters),
							schema: buildObjectSchema(parameters),
						};
			}
			case 'form-data':
				return this.formData(enabled(readArray(request, 'formData')), path);
			case 'binary':
				return {
					mediaType: 'application/octet-stream',
					raw: '',
					example: '',
					schema: { type: 'string', format: 'binary' },
				};
			default:
				return null;
		}
	}

	private formData(
		fields: readonly OpenApiJsonObject[],
		path: string,
	): ImportedRequestBody | null {
		const parameters: ImportedParameter[] = [];
		const binary = new Set<string>();
		const encoding: Record<string, OpenApiJsonObject> = {};
		for (const [index, field] of fields.entries()) {
			const key = readString(field, 'key');
			if (key === null) continue;
			const contentType = readString(field, 'contentType');
			if (contentType !== null && contentType !== '') encoding[key] = { contentType };
			if (readString(field, 'fieldType') === 'file') {
				binary.add(key);
				parameters.push({ name: key, example: '' });
				this.warnings.push({
					code: 'TAPA_MULTIPART_FILE_OMITTED',
					message:
						'A file field is described as a binary field; the path of the file is not copied.',
					path: `${path}.formData[${String(index)}]`,
				});
				continue;
			}
			parameters.push({ name: key, example: readString(field, 'value') ?? '' });
		}
		return parameters.length === 0
			? null
			: {
					mediaType: 'multipart/form-data',
					raw: '',
					example: buildObjectExample(parameters),
					schema: buildObjectSchema(parameters, binary),
					encoding,
				};
	}

	private examplesOf(request: OpenApiJsonObject): readonly ImportedResponseExample[] {
		return (this.examplesByRequest.get(readString(request, 'id') ?? '') ?? []).map(
			(example, index) => {
				const status = readStringOrNumber(example, 'statusCode');
				const headers = enabled(readArray(example, 'headers')).flatMap(
					readHeaderIncludingReserved,
				);
				const mediaType = headers.find(
					(h) => h.name.toLowerCase() === 'content-type',
				)?.example;
				return {
					statusCode: status === null || status === '0' ? 'default' : status,
					name: readString(example, 'name') ?? `example-${String(index + 1)}`,
					mediaType: mediaType?.split(';')[0]?.trim() || 'application/json',
					body: maybeParseJson(readString(example, 'body') ?? ''),
				};
			},
		);
	}

	private variablesOf(values: readonly OpenApiJsonValue[], path: string) {
		return asObjectArray(values).flatMap((variable, index) => {
			const key = (readString(variable, 'key') ?? '').trim();
			if (key === '') return [];
			if (!variableKeyPattern.test(key)) {
				this.warnings.push({
					code: 'TAPA_VARIABLE_NAME_SKIPPED',
					message: `The variable “${key}” was skipped: a name starts with a letter or underscore and holds letters, digits, dots, dashes and underscores.`,
					path: `${path}[${String(index)}]`,
				});
				return [];
			}
			const secret =
				readBoolean(variable, 'isSecret') === true ||
				readString(variable, 'value') === redacted;
			const description = readString(variable, 'description');
			return [
				{
					key,
					// A secret never travels in an archive, so whatever is left is not it.
					value: secret ? '' : (readStringOrNumber(variable, 'value') ?? ''),
					enabled: readBoolean(variable, 'enabled') !== false,
					secret,
					description: description === null || description === '' ? null : description,
				},
			];
		});
	}
}

/** The media type the request says it sends, without parameters such as the charset. */
function declaredMediaType(request: OpenApiJsonObject): string | undefined {
	const header = enabled(readArray(request, 'headers')).find(
		(entry) => readString(entry, 'key')?.toLowerCase() === 'content-type',
	);
	const value = header === undefined ? null : readString(header, 'value');
	const mediaType = value?.split(';')[0]?.trim().toLowerCase();
	return mediaType !== undefined && mediaType.includes('/') ? mediaType : undefined;
}

/** `{ description }` when there is one to give, so it can be spread into an object. */
function describe(text: string | null | undefined): { readonly description?: string } {
	const description = text?.trim() ?? '';
	return description === '' ? {} : { description };
}

function scheme(name: string, definition: OpenApiJsonObject): Auth {
	return {
		schemes: [{ name, scheme: definition }],
		requirements: [{ [name]: [] }],
	};
}

function byId(entries: readonly OpenApiJsonObject[]): ReadonlyMap<string, OpenApiJsonObject> {
	return new Map(
		entries.flatMap((entry): [string, OpenApiJsonObject][] => {
			const id = readString(entry, 'id');
			return id === null ? [] : [[id, entry]];
		}),
	);
}

/** Every value a variable has, the collection's first and then each environment's. */
function knownVariables(
	collections: readonly OpenApiJsonObject[],
	environments: readonly OpenApiJsonObject[],
): ReadonlyMap<string, readonly string[]> {
	const known = new Map<string, string[]>();
	for (const source of [...collections, ...environments]) {
		for (const variable of enabled(readArray(source, 'variables'))) {
			const key = readString(variable, 'key');
			const value = readString(variable, 'value');
			if (key === null || value === null || value === '') continue;
			const values = known.get(key) ?? [];
			if (!values.includes(value)) known.set(key, [...values, value]);
		}
	}
	return known;
}

function absoluteAddress(value: string): URL | null {
	try {
		const url = new URL(value);
		return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
	} catch {
		return null;
	}
}

/** Entries that are switched on; one with no `enabled` flag counts as on. */
function enabled(values: readonly OpenApiJsonValue[]): readonly OpenApiJsonObject[] {
	return asObjectArray(values).filter((entry) => readBoolean(entry, 'enabled') !== false);
}

function readNumber(entry: OpenApiJsonObject | null, key: string): number {
	const value = entry?.[key];
	return typeof value === 'number' ? value : 0;
}

/**
 * TAPA writes a query both in the address and in its query rows, and the rows win: a row hides the
 * address's parameter of the same name, switched on or not. Reading both would count it twice.
 */
function queryOf(
	request: OpenApiJsonObject,
	fromAddress: readonly { readonly name: string; readonly value: string }[],
): readonly ImportedParameter[] {
	const rows = asObjectArray(readArray(request, 'queryParams'));
	const managed = new Set(rows.flatMap((row) => readString(row, 'key')?.trim() ?? []));
	return [
		...fromAddress
			.filter(({ name }) => !managed.has(name))
			.map(({ name, value }) => ({ name, example: value })),
		...enabled(rows).flatMap(readPlain),
	];
}

function readFormField(entry: OpenApiJsonObject): readonly ImportedParameter[] {
	const key = readString(entry, 'key');
	if (key === null || key === '') return [];
	const value = readString(entry, 'value') ?? '';
	return [{ name: key, example: value === redacted ? '' : value }];
}

function readPlain(entry: OpenApiJsonObject): readonly ImportedParameter[] {
	const key = readString(entry, 'key');
	if (key === null || key === '') return [];
	const value = readString(entry, 'value') ?? '';
	return [
		{
			name: key,
			...(value === redacted ? { example: '', valueOmitted: true } : { example: value }),
			...describe(readString(entry, 'description')),
		},
	];
}

function readHeader(entry: OpenApiJsonObject): readonly ImportedParameter[] {
	const key = readString(entry, 'key');
	if (key === null || key === '' || isReservedHeader(key)) return [];
	const secret =
		readBoolean(entry, 'isSecret') === true || readString(entry, 'value') === redacted;
	return [
		{
			name: key,
			...(secret
				? { example: '', valueOmitted: true }
				: { example: readString(entry, 'value') ?? '' }),
			...describe(readString(entry, 'description')),
		},
	];
}

function readHeaderIncludingReserved(entry: OpenApiJsonObject): readonly ImportedParameter[] {
	const key = readString(entry, 'key');
	return key === null || key === ''
		? []
		: [{ name: key, example: readString(entry, 'value') ?? '' }];
}
