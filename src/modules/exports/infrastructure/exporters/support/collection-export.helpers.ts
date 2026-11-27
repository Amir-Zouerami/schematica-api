import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { OpenApiOperationEntry } from '../types/openapi-operation-entry.interface';
import type { OperationResponseExample } from '../types/operation-response-example.interface';

import { readArray, readObject, readString, stableStringify } from './openapi-operation-reader';

export type CollectionParameterLocation = 'path' | 'query' | 'header' | 'cookie';

export interface CollectionParameterState {
	readonly name: string;
	readonly location: CollectionParameterLocation;
	readonly value: string;
	readonly description?: string;
	readonly required: boolean;
}

export type CollectionRequestBodyMode = 'raw' | 'urlencoded' | 'formdata';

export interface CollectionRequestBodyFieldState {
	readonly key: string;
	readonly value: string;
	readonly kind: 'text' | 'file';
	readonly contentType?: string;
	readonly description?: string;
}

export interface CollectionRequestBodyState {
	readonly mimeType: string;
	readonly mode: CollectionRequestBodyMode;
	readonly raw?: string;
	readonly fields?: readonly CollectionRequestBodyFieldState[];
}

export type CollectionAuthType = 'bearer' | 'basic' | 'apiKey';

export interface CollectionAuthState {
	readonly type: CollectionAuthType;
	readonly schemeName: string;
	readonly variableName: string;
	readonly location?: 'header' | 'query' | 'cookie';
	readonly parameterName?: string;
}

const collectionParameterLocations = new Set(['path', 'query', 'header', 'cookie']);
const reservedHeaderNames = new Set(['accept', 'authorization', 'content-type', 'cookie']);

/**
 * Builds a safe human-readable request name from OpenAPI metadata. Operation IDs are preferred
 * because they are stable across path summary edits and map well to generated client operations.
 */
export function buildOperationName(
	method: string,
	path: string,
	operation: OpenApiJsonObject,
): string {
	return (
		readString(operation.operationId) ?? readString(operation.summary) ?? `${method} ${path}`
	);
}

export function buildRequestUrl(baseUrl: string, path: string): string {
	const normalizedBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
	return `${normalizedBase}${toCollectionPath(path).startsWith('/') ? toCollectionPath(path) : `/${toCollectionPath(path)}`}`;
}

export function pathSegments(path: string): readonly string[] {
	return toCollectionPath(path)
		.split('/')
		.filter((segment) => segment.length > 0);
}

function toCollectionPath(path: string): string {
	return path.replace(/\{([^}/]+)\}/gu, ':$1');
}

export function readTags(operation: OpenApiJsonObject): readonly string[] {
	const tags = operation.tags;
	if (!Array.isArray(tags)) return [];
	return tags.filter((tag): tag is string => typeof tag === 'string' && tag.trim().length > 0);
}

export function readCollectionParameters(
	entry: OpenApiOperationEntry,
): readonly CollectionParameterState[] {
	const merged = new Map<string, CollectionParameterState>();

	for (const parameterValue of [
		...readArray(entry.pathItem.parameters),
		...readArray(entry.operation.parameters),
	]) {
		const parameter = readObject(parameterValue);
		const name = readString(parameter.name);
		const location = readString(parameter.in);
		if (name === undefined || !isCollectionParameterLocation(location)) continue;
		if (location === 'header' && reservedHeaderNames.has(name.toLowerCase())) continue;

		const description = readString(parameter.description);

		merged.set(`${location}:${name}`, {
			name,
			location,
			value: readParameterExampleValue(parameter),
			...(description === undefined ? {} : { description }),
			required: parameter.required === true,
		});
	}

	return Array.from(merged.values()).sort((left, right) => {
		const locationComparison =
			locationSortWeight(left.location) - locationSortWeight(right.location);
		return locationComparison === 0 ? left.name.localeCompare(right.name) : locationComparison;
	});
}

export function readPrimaryRequestBody(
	operation: OpenApiJsonObject,
): CollectionRequestBodyState | null {
	const requestBody = readObject(operation.requestBody);
	const content = readObject(requestBody.content);
	const contentEntries = Object.entries(content);
	const preferredEntry =
		contentEntries.find(([mediaType]) => mediaType === 'application/json') ??
		contentEntries.find(([mediaType]) => mediaType === 'application/x-www-form-urlencoded') ??
		contentEntries.find(([mediaType]) => mediaType === 'multipart/form-data') ??
		contentEntries[0];

	if (preferredEntry === undefined) return null;

	const [mimeType, mediaTypeValue] = preferredEntry;
	const mediaTypeObject = readObject(mediaTypeValue);

	if (mimeType === 'application/x-www-form-urlencoded' || mimeType === 'multipart/form-data') {
		return {
			mimeType,
			mode: mimeType === 'multipart/form-data' ? 'formdata' : 'urlencoded',
			fields: readFormFields(mediaTypeObject),
		};
	}

	const example = mediaTypeObject.example;

	if (example !== undefined) {
		return { mimeType, mode: 'raw', raw: stringifyBody(example) };
	}

	const examples = readObject(mediaTypeObject.examples);
	const firstExample = Object.values(examples)[0];
	const firstExampleObject = readObject(firstExample);
	const firstExampleValue = firstExampleObject.value;

	if (firstExampleValue !== undefined) {
		return { mimeType, mode: 'raw', raw: stringifyBody(firstExampleValue) };
	}

	return { mimeType, mode: 'raw', raw: '' };
}

export function readOperationAuth(
	document: OpenApiJsonObject,
	entry: OpenApiOperationEntry,
): CollectionAuthState | null {
	const operationSecurity = Array.isArray(entry.operation.security)
		? entry.operation.security
		: undefined;
	const rootSecurity = Array.isArray(document.security) ? document.security : [];
	const requirements = operationSecurity ?? rootSecurity;
	const components = readObject(document.components);
	const securitySchemes = readObject(components.securitySchemes);

	for (const requirementValue of requirements) {
		const requirement = readObject(requirementValue);
		for (const schemeName of Object.keys(requirement).sort((left, right) =>
			left.localeCompare(right),
		)) {
			const scheme = readObject(securitySchemes[schemeName]);
			const auth = mapSecuritySchemeToCollectionAuth(schemeName, scheme);
			if (auth !== null) return auth;
		}
	}

	return null;
}

export function readResponseExamples(
	operation: OpenApiJsonObject,
): readonly OperationResponseExample[] {
	const responses = readObject(operation.responses);
	const results: OperationResponseExample[] = [];

	for (const [statusCode, responseValue] of Object.entries(responses)) {
		const response = readObject(responseValue);
		const content = readObject(response.content);

		for (const [mediaType, mediaTypeValue] of Object.entries(content)) {
			const mediaTypeObject = readObject(mediaTypeValue);
			const singleExample = mediaTypeObject.example;

			if (singleExample !== undefined) {
				results.push({ statusCode, mediaType, name: 'default', body: singleExample });
			}

			const examples = readObject(mediaTypeObject.examples);

			for (const [name, exampleValue] of Object.entries(examples)) {
				const exampleObject = readObject(exampleValue);
				const body = exampleObject.value;
				if (body === undefined) continue;

				const description = readString(exampleObject.summary);
				results.push({
					statusCode,
					mediaType,
					name,
					body,
					...(description === undefined ? {} : { description }),
				});
			}
		}
	}

	return results;
}

export function stringifyBody(value: OpenApiJsonValue): string {
	if (typeof value === 'string') return value;
	return stableStringify(value);
}

function readParameterExampleValue(parameter: OpenApiJsonObject): string {
	if (parameter.example !== undefined) return stringifyParameterValue(parameter.example);

	const examples = readObject(parameter.examples);
	const firstExample = Object.values(examples)[0];
	const firstExampleObject = readObject(firstExample);
	if (firstExampleObject.value !== undefined)
		return stringifyParameterValue(firstExampleObject.value);

	return `{{${readString(parameter.name) ?? 'value'}}}`;
}

function stringifyParameterValue(value: OpenApiJsonValue): string {
	if (typeof value === 'string') return value;
	if (typeof value === 'number' || typeof value === 'boolean') return String(value);
	return stableStringify(value);
}

function readFormFields(
	mediaTypeObject: OpenApiJsonObject,
): readonly CollectionRequestBodyFieldState[] {
	const schema = readObject(mediaTypeObject.schema);
	const properties = readObject(schema.properties);
	const exampleObject = readObject(mediaTypeObject.example);
	const examples = readObject(mediaTypeObject.examples);
	const firstNamedExample = readObject(Object.values(examples)[0]);
	const firstNamedExampleValue = readObject(firstNamedExample.value);
	const encoding = readObject(mediaTypeObject.encoding);
	const fields: CollectionRequestBodyFieldState[] = [];

	for (const [key, propertyValue] of Object.entries(properties).sort(([left], [right]) =>
		left.localeCompare(right),
	)) {
		const property = readObject(propertyValue);
		const binary =
			property.format === 'binary' ||
			(property.type === 'string' && property.contentEncoding === 'base64');
		const encodingObject = readObject(encoding[key]);
		const contentType = readString(encodingObject.contentType);
		const exampleValue = exampleObject[key] ?? firstNamedExampleValue[key] ?? property.example;
		const description = readString(property.description);

		fields.push({
			key,
			value: binary ? '' : stringifyParameterValue(exampleValue ?? `{{${key}}}`),
			kind: binary ? 'file' : 'text',
			...(contentType === undefined ? {} : { contentType }),
			...(description === undefined ? {} : { description }),
		});
	}

	return fields;
}

function isCollectionParameterLocation(
	value: string | undefined,
): value is CollectionParameterLocation {
	return value !== undefined && collectionParameterLocations.has(value);
}

function locationSortWeight(location: CollectionParameterLocation): number {
	if (location === 'path') return 0;
	if (location === 'query') return 1;
	if (location === 'header') return 2;
	return 3;
}

function mapSecuritySchemeToCollectionAuth(
	schemeName: string,
	scheme: OpenApiJsonObject,
): CollectionAuthState | null {
	const variableName = `${schemeName}Value`;
	const type = readString(scheme.type)?.toLowerCase();
	const schemeValue = readString(scheme.scheme)?.toLowerCase();

	if (type === 'http' && schemeValue === 'bearer') {
		return { type: 'bearer', schemeName, variableName };
	}

	if (type === 'http' && schemeValue === 'basic') {
		return { type: 'basic', schemeName, variableName };
	}

	if (type === 'apikey') {
		const location = readString(scheme.in);
		const parameterName = readString(scheme.name);
		if (
			(location === 'header' || location === 'query' || location === 'cookie') &&
			parameterName !== undefined
		) {
			return {
				type: 'apiKey',
				schemeName,
				variableName,
				location,
				parameterName,
			};
		}
	}

	return null;
}
