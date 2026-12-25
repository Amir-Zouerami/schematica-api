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
	ParsedCollectionImport,
} from '../collection/types/imported-http-operation.interface';

import { keepDescribableOperations } from '../collection/collection-operations.helpers';
import {
	asObjectArray,
	maybeParseJson,
	normalizePathFromUrl,
	parseJsonObject,
	readArray,
	readObject,
	readString,
	readStringOrNumber,
} from '../collection/import-json.helpers';

/** Reads portable Insomnia v4 exports and converts request resources to HTTP operations. */
export class InsomniaCollectionParserService {
	parse(content: string): ParsedCollectionImport {
		const root = parseJsonObject(content, 'Insomnia collection');
		const resources = asObjectArray(readArray(root, 'resources'));
		const workspace = resources.find(
			(resource) => readString(resource, '_type') === 'workspace',
		);
		const title =
			workspace === undefined
				? 'Imported Insomnia Collection'
				: (readString(workspace, 'name') ?? 'Imported Insomnia Collection');
		const warnings: CollectionImportWarning[] = [];
		const operations = keepDescribableOperations(
			resources
				.filter((resource) => readString(resource, '_type') === 'request')
				.map((request, index) => buildOperation(request, index, warnings)),
			warnings,
			{ prefix: 'INSOMNIA', path: '$.resources' },
		);

		if (operations.length === 0) {
			warnings.push({
				code: 'INSOMNIA_NO_REQUESTS_FOUND',
				message: 'No request resources were found in the Insomnia export.',
				path: '$.resources',
			});
		}

		return { title, operations, warnings };
	}
}

function buildOperation(
	request: OpenApiJsonObject,
	index: number,
	warnings: CollectionImportWarning[],
): ImportedHttpOperation {
	const path = `$.resources[${index}]`;
	const name = readString(request, 'name') ?? 'Imported request';
	const method = (readString(request, 'method') ?? 'GET').toUpperCase();
	const rawUrl = readString(request, 'url') ?? '/';
	const normalizedUrl = normalizePathFromUrl(rawUrl);
	const headers = readHeaders(readArray(request, 'headers'));
	const requestBody = readRequestBody(readObject(request, 'body'), headers);
	const description = readString(request, 'description') ?? '';

	if (description.includes('```json')) {
		warnings.push({
			code: 'INSOMNIA_RESPONSE_EXAMPLES_IN_DESCRIPTION',
			message:
				'Insomnia response examples stored in descriptions are not imported as first-class examples yet.',
			path: `${path}.description`,
		});
	}

	return {
		name,
		method,
		path: normalizedUrl.path,
		pathParameters: Array.from(normalizedUrl.path.matchAll(/\{([^}]+)\}/gu)).map((match) => ({
			name: match[1] ?? 'parameter',
			example: '',
		})),
		queryParameters: normalizedUrl.query.map((parameter) => ({
			name: parameter.name,
			example: parameter.value,
		})),
		headerParameters: headers,
		cookieParameters: [] satisfies readonly ImportedParameter[],
		requestBody,
		responseExamples: [] satisfies readonly ImportedResponseExample[],
		securitySchemes: [],
		securityRequirements: [],
	};
}

function readHeaders(values: readonly OpenApiJsonValue[]): readonly ImportedParameter[] {
	return asObjectArray(values).flatMap((header) => {
		const key = readStringOrNumber(header, 'name') ?? readStringOrNumber(header, 'key');
		const value = readStringOrNumber(header, 'value') ?? '';
		return key === null ? [] : [{ name: key, example: value }];
	});
}

function readRequestBody(
	body: OpenApiJsonObject | null,
	headers: readonly ImportedParameter[],
): ImportedRequestBody | null {
	if (body === null) return null;

	const raw = readString(body, 'text');
	if (raw === null || raw.length === 0) return null;

	const declaredMimeType = readString(body, 'mimeType');
	const contentType = headers.find(
		(header) => header.name.toLowerCase() === 'content-type',
	)?.example;
	const mediaType = declaredMimeType ?? contentType ?? inferMediaType(raw);

	return {
		mediaType,
		raw,
		example: maybeParseJson(raw),
	};
}

function inferMediaType(raw: string): string {
	const parsed = maybeParseJson(raw);
	return typeof parsed === 'string' ? 'text/plain' : 'application/json';
}
