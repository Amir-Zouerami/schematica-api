import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import { ApplicationError } from '@/shared/application/application-error';

/** Parses collection JSON as unknown and rejects non-object roots before format-specific readers run. */
export function parseJsonObject(content: string, formatName: string): OpenApiJsonObject {
	let parsed: unknown;

	try {
		parsed = JSON.parse(content) as unknown;
	} catch (error: unknown) {
		throw new ApplicationError(
			'VALIDATION_FAILED',
			`${formatName} content must be valid JSON.`,
			{
				cause: error,
			},
		);
	}

	if (!isJsonObject(parsed)) {
		throw new ApplicationError(
			'VALIDATION_FAILED',
			`${formatName} content must be a JSON object.`,
		);
	}

	return parsed;
}

/** Runtime guard for JSON objects that excludes arrays and null. */
export function isJsonObject(value: unknown): value is OpenApiJsonObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readString(source: OpenApiJsonObject, key: string): string | null {
	const value = source[key];
	return typeof value === 'string' ? value : null;
}

export function readStringOrNumber(source: OpenApiJsonObject, key: string): string | null {
	const value = source[key];
	if (typeof value === 'string') return value;
	if (typeof value === 'number') return value.toString();
	return null;
}

export function readBoolean(source: OpenApiJsonObject, key: string): boolean | null {
	const value = source[key];
	return typeof value === 'boolean' ? value : null;
}

export function readObject(source: OpenApiJsonObject, key: string): OpenApiJsonObject | null {
	const value = source[key];
	return isJsonObject(value) ? value : null;
}

export function readArray(source: OpenApiJsonObject, key: string): readonly OpenApiJsonValue[] {
	const value = source[key];
	return Array.isArray(value) ? value : [];
}

export function asObjectArray(values: readonly OpenApiJsonValue[]): readonly OpenApiJsonObject[] {
	return values.filter(isJsonObject);
}

export function maybeParseJson(value: string): OpenApiJsonValue {
	const trimmed = value.trim();

	if (trimmed.length === 0) return '';
	if (
		![
			'{',
			'[',
			'"',
			't',
			'f',
			'n',
			'-',
			'0',
			'1',
			'2',
			'3',
			'4',
			'5',
			'6',
			'7',
			'8',
			'9',
		].includes(trimmed[0] ?? '')
	) {
		return value;
	}

	try {
		return JSON.parse(trimmed) as OpenApiJsonValue;
	} catch {
		return value;
	}
}

export function isHttpMethod(value: string): boolean {
	// QUERY is OpenAPI 3.2's: a document with one is written as 3.2.
	return ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS', 'TRACE', 'QUERY'].includes(
		value.toUpperCase(),
	);
}

export function normalizePathFromUrl(rawUrl: string): {
	readonly path: string;
	readonly query: readonly ImportedQueryParameter[];
} {
	const substituted = substituteCollectionVariables(rawUrl);
	const absolute = substituted.startsWith('/')
		? `https://schematica.local${substituted}`
		: substituted;

	try {
		const url = new URL(absolute);
		return {
			path: normalizeOpenApiPath(url.pathname),
			query: Array.from(url.searchParams.entries()).map(([name, value]) => ({ name, value })),
		};
	} catch {
		const [pathPart, queryPart] = rawUrl.split('?', 2);
		const query = new URLSearchParams(queryPart ?? '');

		return {
			path: normalizeOpenApiPath(pathPart ?? '/'),
			query: Array.from(query.entries()).map(([name, value]) => ({ name, value })),
		};
	}
}

export interface ImportedQueryParameter {
	readonly name: string;
	readonly value: string;
}

function substituteCollectionVariables(value: string): string {
	return value.replace(/\{\{\s*([^}]+?)\s*\}\}/gu, (match, rawName: string, offset: number) => {
		const name = rawName.trim().replace(/[^A-Za-z0-9_.-]+/gu, '_') || 'variable';
		const before = value.slice(0, offset);
		const after = value.slice(offset + match.length);
		const looksLikeBaseUrl =
			before.length === 0 &&
			(after.length === 0 || after.startsWith('/') || after.startsWith('?'));

		return looksLikeBaseUrl ? 'https://schematica.local' : `{${name}}`;
	});
}

function normalizeOpenApiPath(value: string): string {
	const decoded = decodeUriSafely(value);
	const withoutProtocolHost = decoded.replace(/^https?:\/\/[^/]+/iu, '');
	const path = withoutProtocolHost.startsWith('/')
		? withoutProtocolHost
		: `/${withoutProtocolHost}`;
	const withoutTrailing = path.length > 1 ? path.replace(/\/+$/u, '') : path;

	// A name may be in any script: TAPA allows `:شناسه` as it allows `:id`.
	return withoutTrailing.replace(/:([\p{L}\p{N}_.-]+)/gu, '{$1}');
}

function decodeUriSafely(value: string): string {
	try {
		return decodeURI(value);
	} catch {
		return value;
	}
}
