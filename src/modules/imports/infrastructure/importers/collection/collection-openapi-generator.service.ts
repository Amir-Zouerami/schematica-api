import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import type {
	ImportedParameter,
	ImportedResponseExample,
	ParsedCollectionImport,
} from './types/imported-http-operation.interface';

/** What TAPA writes in place of a value it will not export. */
const withheldValue = '***REDACTED***';

/** Converts normalized collection operations to a conservative OpenAPI document. */
export class CollectionOpenApiGeneratorService {
	generate(parsed: ParsedCollectionImport): OpenApiJsonObject {
		const paths: Record<string, OpenApiJsonValue> = {};
		const securitySchemes: Record<string, OpenApiJsonValue> = {};

		for (const operation of parsed.operations) {
			const pathItem = ensurePathItem(paths, operation.path);
			const method = operation.method.toLowerCase();
			pathItem[method] = {
				summary: operation.name,
				...(operation.description === undefined || operation.description === ''
					? {}
					: { description: operation.description }),
				...(operation.tags === undefined || operation.tags.length === 0
					? {}
					: { tags: [...operation.tags] }),
				operationId: stableOperationId(operation.method, operation.path, operation.name),
				parameters: [
					...toParameters(operation.pathParameters, 'path'),
					...toParameters(operation.queryParameters, 'query'),
					...toParameters(operation.headerParameters, 'header'),
					...toParameters(operation.cookieParameters, 'cookie'),
				],
				...(operation.securityRequirements.length === 0
					? {}
					: { security: operation.securityRequirements }),
				...(operation.requestBody === null
					? {}
					: {
							requestBody: {
								required: true,
								content: {
									[operation.requestBody.mediaType]: buildRequestMediaType(
										operation.requestBody.schema,
										operation.requestBody.example,
										operation.requestBody.encoding,
									),
								},
							},
						}),
				responses: buildResponses(operation.responseExamples),
			};

			for (const securityScheme of operation.securitySchemes) {
				securitySchemes[securityScheme.name] = securityScheme.scheme;
			}
		}

		const document: Record<string, OpenApiJsonValue> = {
			// QUERY is a 3.2 operation, so a collection that has one makes a 3.2 document.
			openapi: parsed.operations.some(
				(operation) => operation.method.toUpperCase() === 'QUERY',
			)
				? '3.2.0'
				: '3.1.0',
			info: {
				title: parsed.title,
				version: '1.0.0',
				...(parsed.description === undefined || parsed.description === ''
					? {}
					: { description: parsed.description }),
			},
			...(declaredTags(parsed).length === 0
				? {}
				: {
						tags: declaredTags(parsed).map((name) => ({
							name,
							...(parsed.tagDescriptions?.[name] === undefined
								? {}
								: { description: parsed.tagDescriptions[name] }),
						})),
					}),
			...(parsed.servers === undefined || parsed.servers.length === 0
				? {}
				: { servers: parsed.servers.map((url) => ({ url })) }),
			paths,
		};

		if (Object.keys(securitySchemes).length > 0) {
			document.components = { securitySchemes };
		}

		return document;
	}
}

function buildRequestMediaType(
	schema: OpenApiJsonObject | undefined,
	example: OpenApiJsonValue,
	encoding: Record<string, OpenApiJsonObject> | undefined,
): OpenApiJsonObject {
	return {
		...(schema === undefined ? {} : { schema }),
		example,
		...(encoding === undefined || Object.keys(encoding).length === 0 ? {} : { encoding }),
	};
}

function ensurePathItem(
	paths: Record<string, OpenApiJsonValue>,
	path: string,
): Record<string, OpenApiJsonValue> {
	const existing = paths[path];

	if (isMutableObject(existing)) return existing;

	const created: Record<string, OpenApiJsonValue> = {};
	paths[path] = created;
	return created;
}

function toParameters(
	parameters: readonly ImportedParameter[],
	location: string,
): readonly OpenApiJsonObject[] {
	const grouped = new Map<string, ImportedParameter[]>();

	for (const parameter of parameters) {
		grouped.set(parameter.name, [...(grouped.get(parameter.name) ?? []), parameter]);
	}

	return Array.from(grouped.entries()).map(([name, examples]) => {
		const values = examples.map((example) => example.example);
		const rawValues = examples.map((example) => example.rawExample ?? example.example);
		const repeated = values.length > 1;
		// A value TAPA withheld on export is marked, and is no more a value here than one that was left out.
		const valueOmitted = examples.some(
			(example) => example.valueOmitted === true || example.example === withheldValue,
		);
		const description = examples.find(
			(example) => (example.description ?? '') !== '',
		)?.description;
		const output: Record<string, OpenApiJsonValue> = {
			name,
			in: location,
			...(description === undefined ? {} : { description }),
			required: location === 'path',
			schema: repeated ? { type: 'array', items: { type: 'string' } } : { type: 'string' },
			...(valueOmitted
				? { 'x-schematica-value-omitted': true }
				: { example: repeated ? values : (values[0] ?? '') }),
		};

		if (!valueOmitted && JSON.stringify(values) !== JSON.stringify(rawValues)) {
			output['x-schematica-raw-example'] = repeated ? rawValues : (rawValues[0] ?? '');
		}

		return output;
	});
}

function buildResponses(examples: readonly ImportedResponseExample[]): OpenApiJsonObject {
	if (examples.length === 0) {
		return {
			default: {
				description: 'Imported response',
			},
		};
	}

	const responses: Record<string, OpenApiJsonValue> = {};

	for (const example of examples) {
		const response = ensureResponse(responses, example.statusCode);
		const content = ensureNestedObject(response, 'content');
		const mediaType = ensureNestedObject(content, example.mediaType);
		const namedExamples = ensureNestedObject(mediaType, 'examples');
		namedExamples[toExampleKey(example.name, namedExamples)] = {
			summary: example.name,
			value: example.body,
		};
	}

	return responses;
}

function ensureResponse(
	responses: Record<string, OpenApiJsonValue>,
	statusCode: string,
): Record<string, OpenApiJsonValue> {
	const existing = responses[statusCode];

	if (isMutableObject(existing)) return existing;

	const created: Record<string, OpenApiJsonValue> = {
		description: `Imported ${statusCode} response`,
	};
	responses[statusCode] = created;
	return created;
}

function ensureNestedObject(
	parent: Record<string, OpenApiJsonValue>,
	key: string,
): Record<string, OpenApiJsonValue> {
	const existing = parent[key];

	if (isMutableObject(existing)) return existing;

	const created: Record<string, OpenApiJsonValue> = {};
	parent[key] = created;
	return created;
}

function isMutableObject(
	value: OpenApiJsonValue | undefined,
): value is Record<string, OpenApiJsonValue> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toExampleKey(value: string, existing: Record<string, OpenApiJsonValue>): string {
	const base =
		value
			.trim()
			.toLowerCase()
			.replace(/[^a-z0-9_\-]+/gu, '-')
			.replace(/^-+|-+$/gu, '') || 'example';
	let candidate = base;
	let suffix = 2;

	while (existing[candidate] !== undefined) {
		candidate = `${base}-${suffix}`;
		suffix += 1;
	}

	return candidate;
}

function stableOperationId(method: string, path: string, name: string): string {
	const source = `${method.toLowerCase()} ${path} ${name}`;
	const cleaned = source
		.replace(/[{}]/gu, '')
		.replace(/[^A-Za-z0-9]+/gu, '_')
		.replace(/^_+|_+$/gu, '');

	return cleaned.length > 0 ? cleaned : 'imported_operation';
}

/** Every tag the operations use, each once, so the document declares what it uses. */
function declaredTags(parsed: ParsedCollectionImport): readonly string[] {
	return [...new Set(parsed.operations.flatMap((operation) => operation.tags ?? []))];
}
