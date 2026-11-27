import { Injectable } from '@nestjs/common';

import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import { openApiMethods } from '@/modules/openapi-core/domain/types/openapi-method.type';

import type { MockOperationMethod } from './types/mock-operation-method.type';
import type { MockResponseState } from './types/mock-response-state.interface';
import type { MockRouteSummaryState } from './types/mock-route-summary-state.interface';

const supportedMethods = new Set<string>(openApiMethods);
const nonOperationPathFields = new Set<string>([
	'$ref',
	'summary',
	'description',
	'servers',
	'parameters',
]);
const jsonMediaTypes = new Set<string>(['application/json', 'application/problem+json']);
const internalQueryKeys = new Set<string>([
	'__schematicaStatus',
	'__schematicaExample',
	'__schematicaMediaType',
]);

interface OperationMatch {
	readonly pathTemplate: string;
	readonly method: MockOperationMethod;
	readonly operation: OpenApiJsonObject;
	readonly pathParameters: Readonly<Record<string, string>>;
}

interface SelectedResponse {
	readonly statusCodeKey: string;
	readonly statusCode: number;
	readonly response: OpenApiJsonObject;
}

interface SelectedMediaType {
	readonly mediaType: string;
	readonly content: OpenApiJsonObject;
}

/**
 * Resolves mock responses directly from OpenAPI without executing user code. It intentionally favors
 * deterministic examples first, then conservative schema-generated payloads, so mocks are stable in
 * demos, frontend development, and import verification flows.
 */
@Injectable()
export class OpenApiMockResolver {
	listRoutes(documentState: OpenApiDocumentState): readonly MockRouteSummaryState[] {
		const routes: MockRouteSummaryState[] = [];
		const paths = readObject(documentState.document.paths);

		for (const [pathTemplate, pathItemValue] of Object.entries(paths)) {
			const pathItem = readObject(pathItemValue);
			for (const [method, operationValue] of Object.entries(pathItem)) {
				if (
					nonOperationPathFields.has(method) ||
					!isMockOperationMethod(method) ||
					!isJsonObject(operationValue)
				)
					continue;
				routes.push(this.toRouteSummary(pathTemplate, method, operationValue));
			}
		}

		return routes.sort(
			(left, right) =>
				left.pathTemplate.localeCompare(right.pathTemplate) ||
				left.method.localeCompare(right.method),
		);
	}

	resolve(
		documentState: OpenApiDocumentState,
		method: string,
		requestPath: string,
		query: Readonly<Record<string, string | readonly string[] | undefined>>,
	): MockResponseState {
		const normalizedMethod = method.toLowerCase();
		const match = this.findOperation(documentState.document, normalizedMethod, requestPath);
		if (match === null) {
			return {
				matched: false,
				pathTemplate: null,
				method: normalizedMethod,
				statusCode: 404,
				mediaType: 'application/json',
				headers: { 'x-schematica-mock': 'not-matched' },
				body: {
					message: 'No mock operation matched this request.',
					method: normalizedMethod.toUpperCase(),
					path: requestPath,
				},
				exampleName: null,
				generatedFromSchema: false,
			};
		}

		const selectedResponse = selectResponse(
			match.operation,
			readQueryValue(query.__schematicaStatus),
		);
		const selectedMediaType = selectMediaType(
			selectedResponse.response,
			readQueryValue(query.__schematicaMediaType),
		);
		const selectedExampleName = readQueryValue(query.__schematicaExample);
		const example =
			selectedMediaType === null
				? null
				: selectExample(selectedMediaType.content, selectedExampleName);
		const schema =
			selectedMediaType === null ? null : readObject(selectedMediaType.content.schema);
		const generatedBody =
			example === null && schema !== null
				? generateExampleFromSchema(schema, documentState.document, 0)
				: null;
		const body =
			example ??
			generatedBody ??
			defaultBodyForStatus(selectedResponse.statusCode, match, query);
		const mediaType = selectedMediaType?.mediaType ?? inferMediaType(body);

		return {
			matched: true,
			pathTemplate: match.pathTemplate,
			method: match.method,
			statusCode: selectedResponse.statusCode,
			mediaType,
			headers: {
				...readResponseHeaders(selectedResponse.response),
				'x-schematica-mock': 'matched',
				'x-schematica-mock-path-template': match.pathTemplate,
			},
			body,
			exampleName: selectedExampleName,
			generatedFromSchema: example === null && generatedBody !== null,
		};
	}

	private toRouteSummary(
		pathTemplate: string,
		method: MockOperationMethod,
		operation: OpenApiJsonObject,
	): MockRouteSummaryState {
		const responses = readObject(operation.responses);
		const examples = Object.entries(responses).flatMap(([statusCode, responseValue]) => {
			const response = readObject(responseValue);
			const content = readObject(response.content);
			return Object.entries(content).flatMap(([mediaType, mediaTypeValue]) => {
				const mediaTypeObject = readObject(mediaTypeValue);
				const examplesObject = readObject(mediaTypeObject.examples);
				return Object.keys(examplesObject).map((name) => ({ statusCode, mediaType, name }));
			});
		});

		return {
			pathTemplate,
			method,
			operationId: readOptionalString(operation.operationId),
			summary: readOptionalString(operation.summary),
			tags: readStringArray(operation.tags),
			availableStatusCodes: Object.keys(responses).sort(),
			availableExamples: examples.sort(
				(left, right) =>
					left.statusCode.localeCompare(right.statusCode) ||
					left.name.localeCompare(right.name),
			),
		};
	}

	private findOperation(
		document: OpenApiJsonObject,
		method: string,
		requestPath: string,
	): OperationMatch | null {
		if (!isMockOperationMethod(method)) return null;

		const paths = readObject(document.paths);
		for (const [pathTemplate, pathItemValue] of Object.entries(paths)) {
			const pathItem = readObject(pathItemValue);
			const operation = pathItem[method];
			if (!isJsonObject(operation)) continue;

			const pathParameters = matchPathTemplate(pathTemplate, requestPath);
			if (pathParameters !== null) {
				return { pathTemplate, method, operation, pathParameters };
			}
		}

		return null;
	}
}

function selectResponse(
	operation: OpenApiJsonObject,
	requestedStatusCode: string | null,
): SelectedResponse {
	const responses = readObject(operation.responses);
	const selectedKey =
		requestedStatusCode !== null && isJsonObject(responses[requestedStatusCode])
			? requestedStatusCode
			: pickDefaultStatusCode(responses);
	const response = readObject(responses[selectedKey]);
	return {
		statusCodeKey: selectedKey,
		statusCode: selectedKey === 'default' ? 200 : parseHttpStatus(selectedKey),
		response,
	};
}

function pickDefaultStatusCode(responses: OpenApiJsonObject): string {
	const keys = Object.keys(responses);
	return (
		keys.find((key) => key.startsWith('2')) ??
		keys.find((key) => key === 'default') ??
		keys[0] ??
		'200'
	);
}

function parseHttpStatus(statusCode: string): number {
	const parsed = Number.parseInt(statusCode, 10);
	return Number.isInteger(parsed) && parsed >= 100 && parsed <= 599 ? parsed : 200;
}

function selectMediaType(
	response: OpenApiJsonObject,
	requestedMediaType: string | null,
): SelectedMediaType | null {
	const content = readObject(response.content);
	if (requestedMediaType !== null && isJsonObject(content[requestedMediaType])) {
		return { mediaType: requestedMediaType, content: content[requestedMediaType] };
	}

	for (const mediaType of [...jsonMediaTypes, ...Object.keys(content)]) {
		const mediaTypeContent = content[mediaType];
		if (isJsonObject(mediaTypeContent)) return { mediaType, content: mediaTypeContent };
	}

	return null;
}

function selectExample(
	mediaTypeContent: OpenApiJsonObject,
	requestedExampleName: string | null,
): OpenApiJsonValue | string | null {
	const directExample = mediaTypeContent.example;
	if (directExample !== undefined) return directExample;

	const examples = readObject(mediaTypeContent.examples);
	const selectedName =
		requestedExampleName !== null && isJsonObject(examples[requestedExampleName])
			? requestedExampleName
			: Object.keys(examples)[0];
	if (selectedName === undefined) return null;

	const exampleObject = readObject(examples[selectedName]);
	if (exampleObject.value !== undefined) return exampleObject.value;
	const externalValue = readOptionalString(exampleObject.externalValue);
	return externalValue === null ? null : { externalValue };
}

function generateExampleFromSchema(
	schema: OpenApiJsonObject,
	document: OpenApiJsonObject,
	depth: number,
): OpenApiJsonValue | null {
	if (depth > 6 || Object.keys(schema).length === 0) return null;
	if (schema.example !== undefined) return schema.example;
	if (schema.default !== undefined) return schema.default;
	const enumValues = readArray(schema.enum);
	if (enumValues.length > 0) return enumValues[0] ?? null;

	const ref = readOptionalString(schema.$ref);
	if (ref !== null) {
		const resolved = resolveLocalRef(ref, document);
		return resolved === null ? null : generateExampleFromSchema(resolved, document, depth + 1);
	}

	const allOf = readObjectArray(schema.allOf);
	if (allOf.length > 0) {
		return allOf.reduce<OpenApiJsonObject>((merged, child) => {
			const generated = generateExampleFromSchema(child, document, depth + 1);
			return isJsonObject(generated) ? { ...merged, ...generated } : merged;
		}, {});
	}

	const oneOf = readObjectArray(schema.oneOf);
	if (oneOf.length > 0) return generateExampleFromSchema(oneOf[0] ?? {}, document, depth + 1);
	const anyOf = readObjectArray(schema.anyOf);
	if (anyOf.length > 0) return generateExampleFromSchema(anyOf[0] ?? {}, document, depth + 1);

	const type = readOptionalString(schema.type);
	if (type === 'object' || isJsonObject(schema.properties)) {
		const properties = readObject(schema.properties);
		const generated: Record<string, OpenApiJsonValue> = {};
		for (const [propertyName, propertySchemaValue] of Object.entries(properties)) {
			const propertySchema = readObject(propertySchemaValue);
			generated[propertyName] =
				generateExampleFromSchema(propertySchema, document, depth + 1) ??
				fallbackForSchema(propertySchema);
		}
		return generated;
	}

	if (type === 'array') {
		const item = generateExampleFromSchema(readObject(schema.items), document, depth + 1);
		return [item ?? null];
	}

	return fallbackForSchema(schema);
}

function fallbackForSchema(schema: OpenApiJsonObject): OpenApiJsonValue {
	const type = readOptionalString(schema.type);
	const format = readOptionalString(schema.format);
	if (type === 'integer') return 1;
	if (type === 'number') return 1.23;
	if (type === 'boolean') return true;
	if (type === 'array') return [];
	if (type === 'object') return {};
	if (format === 'date-time') return '2026-01-01T00:00:00.000Z';
	if (format === 'date') return '2026-01-01';
	if (format === 'email') return 'user@example.com';
	if (format === 'uuid') return '00000000-0000-4000-8000-000000000000';
	return 'string';
}

function defaultBodyForStatus(
	statusCode: number,
	match: OperationMatch,
	query: Readonly<Record<string, string | readonly string[] | undefined>>,
): OpenApiJsonValue {
	return {
		message: statusCode >= 400 ? 'Mock error response' : 'Mock response',
		method: match.method.toUpperCase(),
		pathTemplate: match.pathTemplate,
		pathParameters: match.pathParameters,
		query: toJsonQueryObject(query),
	};
}

function toJsonQueryObject(
	query: Readonly<Record<string, string | readonly string[] | undefined>>,
): OpenApiJsonObject {
	const normalized: Record<string, OpenApiJsonValue> = {};
	for (const [key, value] of Object.entries(query)) {
		if (internalQueryKeys.has(key) || value === undefined) continue;
		normalized[key] = Array.isArray(value) ? [...value] : value;
	}
	return normalized;
}

function readResponseHeaders(response: OpenApiJsonObject): Readonly<Record<string, string>> {
	const headers = readObject(response.headers);
	const resolved: Record<string, string> = {};
	for (const [name, headerValue] of Object.entries(headers)) {
		const header = readObject(headerValue);
		const example = header.example;
		if (
			typeof example === 'string' ||
			typeof example === 'number' ||
			typeof example === 'boolean'
		) {
			resolved[name] = String(example);
		}
	}
	return resolved;
}

function matchPathTemplate(
	pathTemplate: string,
	requestPath: string,
): Readonly<Record<string, string>> | null {
	const templateSegments = splitPath(pathTemplate);
	const requestSegments = splitPath(requestPath);
	if (templateSegments.length !== requestSegments.length) return null;

	const parameters: Record<string, string> = {};
	for (let index = 0; index < templateSegments.length; index += 1) {
		const templateSegment = templateSegments[index] ?? '';
		const requestSegment = requestSegments[index] ?? '';
		const parameterName = readTemplateParameterName(templateSegment);
		if (parameterName !== null) {
			parameters[parameterName] = decodePathSegment(requestSegment);
			continue;
		}
		if (decodePathSegment(templateSegment) !== decodePathSegment(requestSegment)) return null;
	}
	return parameters;
}

function splitPath(path: string): readonly string[] {
	return path
		.replace(/^\/+|\/+$/g, '')
		.split('/')
		.filter((segment) => segment.length > 0);
}

function readTemplateParameterName(segment: string): string | null {
	const match = /^\{([^}]+)\}$/.exec(segment);
	return match?.[1] ?? null;
}

function decodePathSegment(segment: string): string {
	try {
		return decodeURIComponent(segment);
	} catch {
		return segment;
	}
}

function resolveLocalRef(ref: string, document: OpenApiJsonObject): OpenApiJsonObject | null {
	if (!ref.startsWith('#/')) return null;
	const parts = ref
		.slice(2)
		.split('/')
		.map((part) => part.replace(/~1/g, '/').replace(/~0/g, '~'));
	let current: OpenApiJsonValue = document;
	for (const part of parts) {
		if (!isJsonObject(current)) return null;
		const next: OpenApiJsonValue | undefined = current[part];
		if (next === undefined) return null;
		current = next;
	}
	return isJsonObject(current) ? current : null;
}

function inferMediaType(body: OpenApiJsonValue | string | null): string {
	return typeof body === 'string' ? 'text/plain' : 'application/json';
}

function readQueryValue(value: string | readonly string[] | undefined): string | null {
	if (typeof value === 'string') return value;
	return value?.[0] ?? null;
}

function isMockOperationMethod(value: string): value is MockOperationMethod {
	return supportedMethods.has(value);
}

function isJsonObject(value: OpenApiJsonValue | undefined): value is OpenApiJsonObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readObject(value: OpenApiJsonValue | undefined): OpenApiJsonObject {
	return isJsonObject(value) ? value : {};
}

function readArray(value: OpenApiJsonValue | undefined): readonly OpenApiJsonValue[] {
	return Array.isArray(value) ? value : [];
}

function readObjectArray(value: OpenApiJsonValue | undefined): readonly OpenApiJsonObject[] {
	return readArray(value).filter(isJsonObject);
}

function readStringArray(value: OpenApiJsonValue | undefined): readonly string[] {
	return readArray(value).filter((item): item is string => typeof item === 'string');
}

function readOptionalString(value: OpenApiJsonValue | undefined): string | null {
	return typeof value === 'string' && value.length > 0 ? value : null;
}
