import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import { ApplicationError } from '@/shared/application/application-error';

import type {
	CurlBodyPartState,
	CurlCommandState,
	CurlHeaderState,
	CurlParseWarning,
	CurlQueryPartState,
} from './types/curl-command-state.interface';
import type { GeneratedOpenApiDocument } from './types/generated-openapi-document.interface';
import type { UrlParameterState } from './types/url-parameter-state.interface';

import { buildCurlAuthSecurity, isCredentialHeader } from './support/curl-auth-security-builder';
import { readUrlEncodedParameters } from './support/url-parameter-reader';

const contentTypeHeader = 'content-type';
const acceptHeader = 'accept';
const cookieHeader = 'cookie';
const validMethods = new Set(['GET', 'PUT', 'POST', 'DELETE', 'OPTIONS', 'HEAD', 'PATCH', 'TRACE']);

/**
 * Converts one parsed cURL request into a minimal OpenAPI document. The generated document is
 * intentionally conservative: it captures request semantics and examples without inventing response
 * schemas or undocumented business behavior.
 */
export class CurlOpenApiGeneratorService {
	generate(command: CurlCommandState): GeneratedOpenApiDocument {
		const url = parseUrl(command.url);
		const method = normalizeMethod(command.method ?? 'GET');
		const explicitContentType = findHeader(command.headers, contentTypeHeader)?.value;
		const explicitAccept = findHeader(command.headers, acceptHeader)?.value;
		const hasJsonFlag = command.bodyParts.some((part) => part.json);
		const contentType = explicitContentType ?? (hasJsonFlag ? 'application/json' : undefined);
		const accept = explicitAccept ?? (hasJsonFlag ? 'application/json' : undefined);
		const auth = buildCurlAuthSecurity(command.headers, command.basicAuth);
		const queryParameters = mergeUrlParameters([
			readUrlEncodedParameters(url.search),
			readQueryParts(command.queryParts),
			...(command.appendDataToQuery ? [readBodyParameters(command.bodyParts)] : []),
		]);
		const parameters = buildParameters(queryParameters, command.headers);
		const operation: Record<string, OpenApiJsonValue> = {
			summary: `Imported ${method} request`,
			operationId: buildOperationId(method, url.pathname),
			responses: buildDefaultResponses(accept),
		};
		const warnings: CurlParseWarning[] = [...command.warnings, ...auth.warnings];
		if (command.headers.some((header) => header.name.toLowerCase() === cookieHeader)) {
			warnings.push({
				code: 'CURL_COOKIE_VALUES_OMITTED',
				message:
					'Cookie names were imported as OpenAPI cookie parameters, but cookie values are not copied.',
			});
		}

		if (parameters.length > 0) {
			operation.parameters = parameters;
		}

		if (auth.operationSecurity.length > 0) {
			operation.security = auth.operationSecurity;
		}

		if (command.body !== undefined && !command.appendDataToQuery) {
			operation.requestBody = buildRequestBody(
				command.body,
				command.bodyParts,
				contentType,
				warnings,
			);
		}

		const document: Record<string, OpenApiJsonValue> = {
			openapi: '3.1.0',
			info: {
				title: 'Imported cURL Request',
				version: '1.0.0',
			},
			servers: [{ url: url.origin }],
			paths: {
				[normalizePathname(url)]: {
					[method.toLowerCase()]: operation,
				},
			},
		};

		if (Object.keys(auth.securitySchemes).length > 0) {
			document.components = { securitySchemes: auth.securitySchemes };
		}

		return { document, warnings };
	}
}

function parseUrl(rawUrl: string | undefined): URL {
	if (rawUrl === undefined || rawUrl.trim().length === 0) {
		throw new ApplicationError('VALIDATION_FAILED', 'The cURL command must include a URL.');
	}

	try {
		return new URL(rawUrl);
	} catch {
		throw new ApplicationError('VALIDATION_FAILED', 'The cURL URL must be absolute and valid.');
	}
}

function normalizeMethod(method: string): string {
	const normalized = method.toUpperCase();

	if (!validMethods.has(normalized)) {
		throw new ApplicationError(
			'VALIDATION_FAILED',
			`Unsupported HTTP method in cURL import: ${method}.`,
		);
	}

	return normalized;
}

function buildParameters(
	queryParameters: readonly UrlParameterState[],
	headers: readonly CurlHeaderState[],
): OpenApiJsonObject[] {
	return [
		...buildQueryParameters(queryParameters),
		...buildHeaderParameters(headers),
		...buildCookieParameters(headers),
	];
}

function buildQueryParameters(parameters: readonly UrlParameterState[]): OpenApiJsonObject[] {
	return parameters.map((parameter) => {
		const repeated = parameter.values.length > 1;
		const example = repeated ? parameter.values : (parameter.values[0] ?? '');
		const rawExample = repeated ? parameter.rawValues : (parameter.rawValues[0] ?? '');
		const output: Record<string, OpenApiJsonValue> = {
			name: parameter.name,
			in: 'query',
			required: false,
			schema: repeated ? { type: 'array', items: { type: 'string' } } : { type: 'string' },
			example,
		};

		if (JSON.stringify(example) !== JSON.stringify(rawExample)) {
			output['x-schematica-raw-example'] = rawExample;
		}

		return output;
	});
}

function buildHeaderParameters(headers: readonly CurlHeaderState[]): OpenApiJsonObject[] {
	return headers
		.filter((header) => !isReservedHeader(header.name) && header.name.trim().length > 0)
		.map((header) => ({
			name: header.name,
			in: 'header',
			required: false,
			schema: { type: 'string' },
			example: header.value,
		}));
}

function buildCookieParameters(headers: readonly CurlHeaderState[]): OpenApiJsonObject[] {
	return headers.flatMap((header) => {
		if (header.name.toLowerCase() !== cookieHeader) return [];

		return readCookieNames(header.value).map((name) => ({
			name,
			in: 'cookie',
			required: false,
			schema: { type: 'string' },
			'x-schematica-value-omitted': true,
		}));
	});
}

function isReservedHeader(name: string): boolean {
	const normalized = name.toLowerCase();
	return (
		normalized === contentTypeHeader ||
		normalized === acceptHeader ||
		normalized === cookieHeader ||
		isCredentialHeader(name)
	);
}

function buildDefaultResponses(accept: string | undefined): OpenApiJsonObject {
	const response: Record<string, OpenApiJsonValue> = { description: 'Successful response.' };
	const mediaType = firstMediaType(accept);

	if (mediaType !== undefined) {
		response.content = {
			[mediaType]: {
				schema: { type: 'object', additionalProperties: true },
			},
		};
	}

	return { '200': response };
}

function buildRequestBody(
	body: string,
	bodyParts: readonly CurlBodyPartState[],
	contentType: string | undefined,
	warnings: CurlParseWarning[],
): OpenApiJsonObject {
	if (bodyParts.some((part) => part.multipart)) {
		return buildMultipartRequestBody(bodyParts, contentType, warnings);
	}

	const mediaType = contentType ?? inferRequestMediaType(body);
	if (mediaType === 'application/x-www-form-urlencoded') {
		return buildFormUrlEncodedRequestBody(body, mediaType);
	}

	const parsedJson = tryParseJson(body);
	const schema = parsedJson.ok ? inferJsonSchema(parsedJson.value) : { type: 'string' };
	const example = parsedJson.ok ? parsedJson.value : body;

	return {
		required: true,
		content: {
			[mediaType]: {
				schema,
				example,
			},
		},
	};
}

function buildFormUrlEncodedRequestBody(body: string, mediaType: string): OpenApiJsonObject {
	const parameters = readUrlEncodedParameters(body);

	return {
		required: true,
		content: {
			[mediaType]: {
				schema: buildObjectSchemaFromParameters(parameters),
				example: buildObjectExampleFromParameters(parameters),
			},
		},
	};
}

function buildMultipartRequestBody(
	bodyParts: readonly CurlBodyPartState[],
	contentType: string | undefined,
	warnings: CurlParseWarning[],
): OpenApiJsonObject {
	const parameters = readBodyParameters(bodyParts);
	for (const part of bodyParts) {
		if (readMultipartPart(part.value).file) {
			warnings.push({
				code: 'CURL_MULTIPART_FILE_OMITTED',
				message:
					'Multipart file references are represented as binary schema fields; local file paths are not copied.',
			});
		}
	}

	const mediaTypeObject: Record<string, OpenApiJsonValue> = {
		schema: buildMultipartSchema(parameters, bodyParts),
		example: buildObjectExampleFromParameters(parameters),
	};
	const encoding = buildMultipartEncoding(bodyParts);
	if (Object.keys(encoding).length > 0) {
		mediaTypeObject.encoding = encoding;
	}

	return {
		required: true,
		content: {
			[contentType ?? 'multipart/form-data']: mediaTypeObject,
		},
	};
}

function readBodyParameters(parts: readonly CurlBodyPartState[]): readonly UrlParameterState[] {
	return readUrlEncodedParameters(
		parts.map((part) => normalizeBodyPartForParameterParsing(part)).join('&'),
	);
}

function readQueryParts(parts: readonly CurlQueryPartState[]): readonly UrlParameterState[] {
	return readUrlEncodedParameters(parts.map((part) => part.value).join('&'));
}

function normalizeBodyPartForParameterParsing(part: CurlBodyPartState): string {
	if (!part.multipart) return part.value;
	const parsed = readMultipartPart(part.value);
	if (parsed.name === undefined) return part.value;
	if (parsed.file) return `${parsed.name}=`;
	return `${parsed.name}=${parsed.value}`;
}

function buildObjectSchemaFromParameters(
	parameters: readonly UrlParameterState[],
): OpenApiJsonObject {
	const properties: Record<string, OpenApiJsonObject> = {};

	for (const parameter of parameters) {
		properties[parameter.name] =
			parameter.values.length > 1
				? { type: 'array', items: { type: 'string' } }
				: { type: 'string' };
	}

	return { type: 'object', properties, additionalProperties: false };
}

function buildMultipartSchema(
	parameters: readonly UrlParameterState[],
	bodyParts: readonly CurlBodyPartState[],
): OpenApiJsonObject {
	const schema = buildObjectSchemaFromParameters(parameters);
	const properties = readJsonObject(schema.properties);

	for (const part of bodyParts) {
		if (!part.multipart) continue;
		const parsed = readMultipartPart(part.value);
		if (!parsed.file || parsed.name === undefined) continue;
		properties[parsed.name] = { type: 'string', format: 'binary' };
	}

	return { ...schema, properties };
}

function buildObjectExampleFromParameters(
	parameters: readonly UrlParameterState[],
): OpenApiJsonObject {
	const example: Record<string, OpenApiJsonValue> = {};

	for (const parameter of parameters) {
		example[parameter.name] =
			parameter.values.length > 1 ? parameter.values : (parameter.values[0] ?? '');
	}

	return example;
}

function inferRequestMediaType(body: string): string {
	if (tryParseJson(body).ok) return 'application/json';
	if (readUrlEncodedParameters(body).length > 0 && body.includes('='))
		return 'application/x-www-form-urlencoded';
	return 'text/plain';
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

function tryParseJson(
	body: string,
): { readonly ok: true; readonly value: OpenApiJsonValue } | { readonly ok: false } {
	try {
		return { ok: true, value: JSON.parse(body) as OpenApiJsonValue };
	} catch {
		return { ok: false };
	}
}

function normalizePathname(url: URL): string {
	const pathname = url.pathname.length > 0 ? url.pathname : '/';
	return decodeUriPathSafely(pathname);
}

function decodeUriPathSafely(pathname: string): string {
	try {
		return decodeURI(pathname);
	} catch {
		return pathname;
	}
}

function buildOperationId(method: string, pathname: string): string {
	const safePath = pathname
		.split('/')
		.filter(Boolean)
		.map((segment) => segment.replace(/[^a-zA-Z0-9]+/gu, ' '))
		.flatMap((segment) => segment.split(' ').filter(Boolean))
		.map(capitalize)
		.join('');

	return `${method.toLowerCase()}${safePath.length > 0 ? safePath : 'Root'}`;
}

function capitalize(value: string): string {
	return value.length === 0 ? value : `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}

function findHeader(
	headers: readonly CurlHeaderState[],
	name: string,
): CurlHeaderState | undefined {
	return headers.find((header) => header.name.toLowerCase() === name);
}

function firstMediaType(value: string | undefined): string | undefined {
	if (value === undefined || value.trim().length === 0 || value.trim() === '*/*')
		return undefined;
	return value.split(',')[0]?.trim();
}

function readJsonObject(value: OpenApiJsonValue | undefined): Record<string, OpenApiJsonObject> {
	if (value === undefined || value === null || Array.isArray(value) || typeof value !== 'object')
		return {};
	return value as Record<string, OpenApiJsonObject>;
}

function mergeUrlParameters(
	parameterGroups: readonly (readonly UrlParameterState[])[],
): readonly UrlParameterState[] {
	const grouped = new Map<
		string,
		{ readonly decodedValues: string[]; readonly rawValues: string[] }
	>();

	for (const parameter of parameterGroups.flat()) {
		const existing = grouped.get(parameter.name) ?? { decodedValues: [], rawValues: [] };
		existing.decodedValues.push(...parameter.values);
		existing.rawValues.push(...parameter.rawValues);
		grouped.set(parameter.name, existing);
	}

	return Array.from(grouped.entries()).map(([name, values]) => ({
		name,
		values: values.decodedValues,
		rawValues: values.rawValues,
	}));
}

function readCookieNames(rawCookieHeader: string): string[] {
	return rawCookieHeader
		.split(';')
		.map((part) => part.trim())
		.filter((part) => part.length > 0)
		.map((part) => part.split('=')[0]?.trim() ?? '')
		.filter((name, index, names) => name.length > 0 && names.indexOf(name) === index);
}

function buildMultipartEncoding(
	bodyParts: readonly CurlBodyPartState[],
): Record<string, OpenApiJsonObject> {
	const encoding: Record<string, OpenApiJsonObject> = {};

	for (const part of bodyParts) {
		if (!part.multipart) continue;
		const parsed = readMultipartPart(part.value);
		if (parsed.name === undefined || parsed.contentType === undefined) continue;
		encoding[parsed.name] = { contentType: parsed.contentType };
	}

	return encoding;
}

function readMultipartPart(value: string): {
	readonly name: string | undefined;
	readonly file: boolean;
	readonly contentType: string | undefined;
	readonly value: string;
} {
	const separatorIndex = value.indexOf('=');
	if (separatorIndex < 1) {
		return { name: undefined, file: false, contentType: undefined, value: '' };
	}

	const name = value.slice(0, separatorIndex);
	const rawValue = value.slice(separatorIndex + 1);
	const segments = rawValue.split(';');
	const mainValue = segments[0] ?? '';
	const contentType = segments
		.map((segment) => segment.trim())
		.find((segment) => segment.toLowerCase().startsWith('type='))
		?.slice('type='.length);

	return {
		name,
		file: mainValue.startsWith('@'),
		contentType: contentType !== undefined && contentType.length > 0 ? contentType : undefined,
		value: mainValue,
	};
}
