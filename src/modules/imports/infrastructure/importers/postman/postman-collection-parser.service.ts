import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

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
	asObjectArray,
	maybeParseJson,
	normalizePathFromUrl,
	parseJsonObject,
	readArray,
	readBoolean,
	readObject,
	readString,
	readStringOrNumber,
} from '../collection/import-json.helpers';

/** Reads enough of Postman Collection v2.x to preserve request shape and response examples. */
export class PostmanCollectionParserService {
	parse(content: string): ParsedCollectionImport {
		const root = parseJsonObject(content, 'Postman collection');
		const info = readObject(root, 'info');
		const title =
			info === null
				? 'Imported Postman Collection'
				: (readString(info, 'name') ?? 'Imported Postman Collection');
		const warnings: CollectionImportWarning[] = [];
		const rootAuth = readPostmanAuth(readObject(root, 'auth'), warnings, '$.auth');
		const operations = collectItems(
			asObjectArray(readArray(root, 'item')),
			warnings,
			'$.item',
			rootAuth ?? emptyPostmanAuth(),
		);

		if (operations.length === 0) {
			warnings.push({
				code: 'POSTMAN_NO_REQUESTS_FOUND',
				message: 'No request items were found in the Postman collection.',
				path: '$.item',
			});
		}

		return { title, operations, warnings };
	}
}

function collectItems(
	items: readonly OpenApiJsonObject[],
	warnings: CollectionImportWarning[],
	path: string,
	inheritedAuth: ImportedPostmanAuth,
): readonly ImportedHttpOperation[] {
	const operations: ImportedHttpOperation[] = [];

	for (const [index, item] of items.entries()) {
		const itemPath = `${path}[${index}]`;
		const itemAuth =
			readPostmanAuth(readObject(item, 'auth'), warnings, `${itemPath}.auth`) ??
			inheritedAuth;
		const children = asObjectArray(readArray(item, 'item'));

		if (children.length > 0) {
			operations.push(...collectItems(children, warnings, `${itemPath}.item`, itemAuth));
			continue;
		}

		const request = readRequestObject(item, itemPath, warnings);
		if (request === null) continue;

		operations.push(buildOperation(item, request, itemPath, warnings, itemAuth));
	}

	return operations;
}

function readRequestObject(
	item: OpenApiJsonObject,
	itemPath: string,
	warnings: CollectionImportWarning[],
): OpenApiJsonObject | null {
	const requestValue = item.request;

	if (typeof requestValue === 'string') {
		return { method: 'GET', url: requestValue };
	}

	if (isJsonObject(requestValue)) return requestValue;

	warnings.push({
		code: 'POSTMAN_REQUEST_SKIPPED',
		message: 'Postman item did not contain a supported request object.',
		path: `${itemPath}.request`,
	});
	return null;
}

function buildOperation(
	item: OpenApiJsonObject,
	request: OpenApiJsonObject,
	itemPath: string,
	warnings: CollectionImportWarning[],
	inheritedAuth: ImportedPostmanAuth,
): ImportedHttpOperation {
	const name = readString(item, 'name') ?? readString(request, 'name') ?? 'Imported request';
	const method = (readString(request, 'method') ?? 'GET').toUpperCase();
	const url = readUrl(request, itemPath, warnings);
	const normalizedUrl = normalizePathFromUrl(url.raw);
	const auth =
		readPostmanAuth(readObject(request, 'auth'), warnings, `${itemPath}.request.auth`) ??
		inheritedAuth;
	const queryParameters = [
		...normalizedUrl.query.map((parameter) => ({
			name: parameter.name,
			example: parameter.value,
		})),
		...url.query,
	];
	const pathParameters = readPathParameters(normalizedUrl.path, readObject(request, 'url'));
	const headerParameters = readHeaders(readArray(request, 'header'));
	const requestBody = readRequestBody(
		readObject(request, 'body'),
		headerParameters,
		warnings,
		`${itemPath}.request.body`,
	);
	const responseExamples = readResponses(
		readArray(item, 'response'),
		requestBody?.mediaType ?? 'application/json',
	);

	return {
		name,
		method,
		path: normalizedUrl.path,
		pathParameters,
		queryParameters,
		headerParameters,
		cookieParameters: [] satisfies readonly ImportedParameter[],
		requestBody,
		responseExamples,
		securitySchemes: auth?.schemes ?? [],
		securityRequirements: auth?.requirements ?? [],
	};
}

function readUrl(
	request: OpenApiJsonObject,
	itemPath: string,
	warnings: CollectionImportWarning[],
): { readonly raw: string; readonly query: readonly ImportedParameter[] } {
	const value = request.url;

	if (typeof value === 'string') return { raw: value, query: [] };
	if (isJsonObject(value)) {
		const queryItems = asObjectArray(readArray(value, 'query'));
		const rawSource = readString(value, 'raw') ?? buildRawUrlFromPostmanObject(value);
		const raw = queryItems.length === 0 ? rawSource : stripRawQuery(rawSource);
		const query = queryItems.flatMap((item) => {
			if (readBoolean(item, 'disabled') === true) return [];
			const key = readStringOrNumber(item, 'key');
			const parameterValue = readStringOrNumber(item, 'value') ?? '';
			return key === null ? [] : [{ name: key, example: parameterValue }];
		});

		return { raw, query };
	}

	warnings.push({
		code: 'POSTMAN_URL_MISSING',
		message:
			'Postman request did not include a supported URL. The operation was attached to /.',
		path: `${itemPath}.request.url`,
	});
	return { raw: '/', query: [] };
}

function stripRawQuery(rawUrl: string): string {
	return rawUrl.split('?', 1)[0] ?? rawUrl;
}

function buildRawUrlFromPostmanObject(url: OpenApiJsonObject): string {
	const path = readArray(url, 'path')
		.map((segment) =>
			typeof segment === 'string' || typeof segment === 'number' ? segment.toString() : '',
		)
		.filter((segment) => segment.length > 0)
		.join('/');
	const rawPath = path.length === 0 ? '/' : `/${path}`;
	const queryEntries: string[][] = asObjectArray(readArray(url, 'query')).flatMap((item) => {
		if (readBoolean(item, 'disabled') === true) return [];
		const key = readStringOrNumber(item, 'key');
		const parameterValue = readStringOrNumber(item, 'value') ?? '';
		return key === null ? [] : [[key, parameterValue]];
	});
	const search = new URLSearchParams(queryEntries).toString();

	return search.length === 0 ? rawPath : `${rawPath}?${search}`;
}

function readPathParameters(
	path: string,
	url: OpenApiJsonObject | null,
): readonly ImportedParameter[] {
	const variables = asObjectArray(url === null ? [] : readArray(url, 'variable'));
	const examplesByName = new Map(
		variables.flatMap((variable): readonly [string, string][] => {
			const key = readStringOrNumber(variable, 'key');
			const value = readStringOrNumber(variable, 'value') ?? '';
			return key === null ? [] : [[key, value]];
		}),
	);

	return Array.from(path.matchAll(/\{([^}]+)\}/gu)).map((match) => {
		const name = match[1] ?? 'parameter';
		return { name, example: examplesByName.get(name) ?? '' };
	});
}

function readHeaders(values: readonly OpenApiJsonValue[]): readonly ImportedParameter[] {
	return asObjectArray(values).flatMap((header) => {
		if (readBoolean(header, 'disabled') === true) return [];
		const key = readStringOrNumber(header, 'key');
		const value = readStringOrNumber(header, 'value') ?? '';
		if (key === null || isReservedHeader(key)) return [];
		return [{ name: key, example: value }];
	});
}

function readRequestBody(
	body: OpenApiJsonObject | null,
	headers: readonly ImportedParameter[],
	warnings: CollectionImportWarning[],
	bodyPath: string,
): ImportedRequestBody | null {
	if (body === null) return null;

	const mode = readString(body, 'mode');
	if (mode === 'urlencoded') return readUrlEncodedRequestBody(readArray(body, 'urlencoded'));
	if (mode === 'formdata')
		return readFormDataRequestBody(readArray(body, 'formdata'), warnings, bodyPath);

	const raw = mode === 'raw' ? readString(body, 'raw') : null;
	if (raw === null || raw.length === 0) return null;

	const contentType = headers.find(
		(header) => header.name.toLowerCase() === 'content-type',
	)?.example;
	const mediaType = contentType ?? inferMediaType(raw);
	const example = maybeParseJson(raw);

	return {
		mediaType,
		raw,
		example,
		schema: inferJsonSchema(example),
	};
}

function readUrlEncodedRequestBody(
	values: readonly OpenApiJsonValue[],
): ImportedRequestBody | null {
	const parameters = asObjectArray(values).flatMap((item) => {
		if (readBoolean(item, 'disabled') === true) return [];
		const key = readStringOrNumber(item, 'key');
		const value = readStringOrNumber(item, 'value') ?? '';
		return key === null ? [] : [{ name: key, example: value }];
	});
	if (parameters.length === 0) return null;

	return {
		mediaType: 'application/x-www-form-urlencoded',
		raw: new URLSearchParams(
			parameters.map((parameter) => [parameter.name, parameter.example]),
		).toString(),
		example: buildObjectExample(parameters),
		schema: buildObjectSchema(parameters),
	};
}

function readFormDataRequestBody(
	values: readonly OpenApiJsonValue[],
	warnings: CollectionImportWarning[],
	bodyPath: string,
): ImportedRequestBody | null {
	const parameters: ImportedParameter[] = [];
	const binaryFieldNames = new Set<string>();
	const encoding: Record<string, OpenApiJsonObject> = {};

	for (const [index, item] of asObjectArray(values).entries()) {
		if (readBoolean(item, 'disabled') === true) continue;
		const key = readStringOrNumber(item, 'key');
		if (key === null) continue;

		const type = readString(item, 'type') ?? 'text';
		const contentType = readString(item, 'contentType');
		if (contentType !== null) encoding[key] = { contentType };

		if (type === 'file') {
			binaryFieldNames.add(key);
			parameters.push({ name: key, example: '' });
			warnings.push({
				code: 'POSTMAN_MULTIPART_FILE_OMITTED',
				message:
					'Multipart file references are represented as binary schema fields; local file paths are not copied.',
				path: `${bodyPath}.formdata[${index}]`,
			});
			continue;
		}

		parameters.push({ name: key, example: readStringOrNumber(item, 'value') ?? '' });
	}

	if (parameters.length === 0) return null;

	return {
		mediaType: 'multipart/form-data',
		raw: '',
		example: buildObjectExample(parameters),
		schema: buildObjectSchema(parameters, binaryFieldNames),
		encoding,
	};
}

function readResponses(
	values: readonly OpenApiJsonValue[],
	fallbackMediaType: string,
): readonly ImportedResponseExample[] {
	return asObjectArray(values).flatMap((response, index) => {
		const code = readStringOrNumber(response, 'code') ?? 'default';
		const name = readString(response, 'name') ?? `example-${index + 1}`;
		const body = readString(response, 'body') ?? '';
		const headers = readHeaders(readArray(response, 'header'));
		const contentType = headers.find(
			(header) => header.name.toLowerCase() === 'content-type',
		)?.example;

		return [
			{
				statusCode: code,
				name,
				mediaType: contentType ?? fallbackMediaType,
				body: maybeParseJson(body),
			},
		];
	});
}

interface ImportedPostmanAuth {
	readonly schemes: readonly ImportedSecurityScheme[];
	readonly requirements: readonly OpenApiJsonObject[];
}

function emptyPostmanAuth(): ImportedPostmanAuth {
	return { schemes: [], requirements: [] };
}

function readPostmanAuth(
	auth: OpenApiJsonObject | null,
	warnings: CollectionImportWarning[],
	path: string,
): ImportedPostmanAuth | null {
	if (auth === null) return null;
	const type = readString(auth, 'type');
	if (type === null || type === 'noauth') return { schemes: [], requirements: [] };

	if (type === 'bearer') {
		warnings.push({
			code: 'POSTMAN_AUTH_VALUES_OMITTED',
			message: 'Postman bearer token values are not copied.',
			path,
		});
		return {
			schemes: [{ name: 'bearerAuth', scheme: { type: 'http', scheme: 'bearer' } }],
			requirements: [{ bearerAuth: [] }],
		};
	}

	if (type === 'basic') {
		warnings.push({
			code: 'POSTMAN_AUTH_VALUES_OMITTED',
			message: 'Postman basic auth credentials are not copied.',
			path,
		});
		return {
			schemes: [{ name: 'basicAuth', scheme: { type: 'http', scheme: 'basic' } }],
			requirements: [{ basicAuth: [] }],
		};
	}

	if (type === 'apikey') {
		const values = readPostmanVariableList(readArray(auth, 'apikey'));
		const key = values.get('key') ?? 'X-API-Key';
		const rawLocation = values.get('in') ?? 'header';
		const location = ['query', 'header', 'cookie'].includes(rawLocation)
			? rawLocation
			: 'header';
		warnings.push({
			code: 'POSTMAN_AUTH_VALUES_OMITTED',
			message: 'Postman API key values are not copied.',
			path,
		});
		return {
			schemes: [{ name: 'apiKeyAuth', scheme: { type: 'apiKey', name: key, in: location } }],
			requirements: [{ apiKeyAuth: [] }],
		};
	}

	warnings.push({
		code: 'POSTMAN_AUTH_UNSUPPORTED',
		message: `Postman auth type ${type} is not imported as an OpenAPI security scheme yet.`,
		path,
	});
	return { schemes: [], requirements: [] };
}

function readPostmanVariableList(values: readonly OpenApiJsonValue[]): Map<string, string> {
	return new Map(
		asObjectArray(values).flatMap((item): readonly [string, string][] => {
			const key = readStringOrNumber(item, 'key');
			const value = readStringOrNumber(item, 'value') ?? '';
			return key === null ? [] : [[key, value]];
		}),
	);
}

function inferMediaType(raw: string): string {
	const parsed = maybeParseJson(raw);
	return typeof parsed === 'string' ? 'text/plain' : 'application/json';
}

function inferJsonSchema(value: OpenApiJsonValue): OpenApiJsonObject {
	if (value === null) return { nullable: true };
	if (Array.isArray(value)) return { type: 'array', items: inferJsonSchema(value[0] ?? null) };
	if (typeof value === 'object') {
		const properties: Record<string, OpenApiJsonObject> = {};
		for (const [key, child] of Object.entries(value)) {
			properties[key] = inferJsonSchema(child);
		}
		return { type: 'object', properties, additionalProperties: false };
	}
	return { type: typeof value };
}

function buildObjectExample(parameters: readonly ImportedParameter[]): OpenApiJsonObject {
	const grouped = new Map<string, string[]>();
	for (const parameter of parameters) {
		grouped.set(parameter.name, [...(grouped.get(parameter.name) ?? []), parameter.example]);
	}

	const output: Record<string, OpenApiJsonValue> = {};
	for (const [name, values] of grouped.entries()) {
		output[name] = values.length > 1 ? values : (values[0] ?? '');
	}
	return output;
}

function buildObjectSchema(
	parameters: readonly ImportedParameter[],
	binaryFieldNames: ReadonlySet<string> = new Set(),
): OpenApiJsonObject {
	const grouped = new Map<string, number>();
	for (const parameter of parameters) {
		grouped.set(parameter.name, (grouped.get(parameter.name) ?? 0) + 1);
	}

	const properties: Record<string, OpenApiJsonObject> = {};
	for (const [name, count] of grouped.entries()) {
		properties[name] = binaryFieldNames.has(name)
			? { type: 'string', format: 'binary' }
			: count > 1
				? { type: 'array', items: { type: 'string' } }
				: { type: 'string' };
	}

	return { type: 'object', properties, additionalProperties: false };
}

function isReservedHeader(name: string): boolean {
	return ['accept', 'content-type', 'authorization', 'cookie'].includes(name.toLowerCase());
}

function isJsonObject(value: unknown): value is OpenApiJsonObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}
