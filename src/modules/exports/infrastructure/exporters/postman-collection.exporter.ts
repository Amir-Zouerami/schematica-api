import { Injectable } from '@nestjs/common';

import type { CurrentApiDocumentState } from '@/modules/api-documents/domain/types/current-api-document-state.interface';
import type { Exporter } from '@/modules/exports/application/types/exporter.interface';
import type { ExportFormat } from '@/modules/exports/domain/types/export-format.type';
import type { ExportOptionsState } from '@/modules/exports/domain/types/export-options-state.interface';
import type { ExportedArtifactState } from '@/modules/exports/domain/types/exported-artifact-state.interface';

import { formatApiDocumentEtag } from '@/modules/api-documents/application/support/api-document-etag';
import { ExportedArtifact } from '@/modules/exports/domain/exported-artifact.entity';

import type { OpenApiOperationEntry } from './types/openapi-operation-entry.interface';
import type {
	PostmanAuthState,
	PostmanBodyState,
	PostmanCollectionState,
	PostmanFormFieldState,
	PostmanHeaderState,
	PostmanItemState,
	PostmanQueryParamState,
	PostmanRequestState,
	PostmanResponseState,
	PostmanUrlVariableState,
	PostmanVariableState,
} from './types/postman-collection-state.interface';

import {
	buildOperationName,
	buildRequestUrl,
	pathSegments,
	readCollectionParameters,
	readOperationAuth,
	readPrimaryRequestBody,
	readResponseExamples,
	readTags,
	stringifyBody,
} from './support/collection-export.helpers';
import { readOpenApiOperations } from './support/openapi-operation-reader';

/**
 * Postman exporter that preserves request shape and optional response examples. Multiple OpenAPI
 * examples under the same status code are emitted as separate Postman response examples instead of
 * being collapsed by status.
 */
@Injectable()
export class PostmanCollectionExporter implements Exporter {
	readonly format: ExportFormat = 'postman-collection';

	exportDocument(
		document: CurrentApiDocumentState,
		options: ExportOptionsState,
	): ExportedArtifactState {
		const operations = readOpenApiOperations(
			document.document.document,
			options.selectedOperations,
		);
		const items = operations.map((operation) =>
			buildPostmanItem(document.document.document, operation, options),
		);
		const collection: PostmanCollectionState = {
			info: {
				name: document.document.title,
				schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
			},
			item: options.grouping === 'tag' ? groupByTag(items, operations) : items,
			...(options.includeEnvironment
				? {
						variable: buildPostmanVariables(
							document.document.document,
							operations,
							options,
						),
					}
				: {}),
		};
		const artifact = ExportedArtifact.create({
			format: this.format,
			fileName: `${slugify(document.document.title)}.postman_collection.json`,
			contentType: 'application/json',
			content: JSON.stringify(collection, null, '\t'),
			warnings: [],
			metadata: {
				title: document.document.title,
				version: document.document.version,
				operationCount: operations.length,
				generatedAt: new Date(0).toISOString(),
				sourceDocumentRevision: document.revision,
				sourceDocumentEtag: formatApiDocumentEtag(document.revision),
			},
		});

		return artifact.toState();
	}
}

function buildPostmanVariables(
	document: CurrentApiDocumentState['document']['document'],
	operations: readonly OpenApiOperationEntry[],
	options: ExportOptionsState,
): readonly PostmanVariableState[] {
	const variables = new Map<string, string>();
	variables.set('baseUrl', options.baseUrl);

	for (const variable of options.environmentVariables) {
		if (!variable.enabled) continue;
		variables.set(
			variable.key,
			variable.secret && !options.includeSecretEnvironmentValues ? '' : variable.value,
		);
	}

	for (const operation of operations) {
		const auth = readOperationAuth(document, operation);
		if (auth !== null) variables.set(auth.variableName, '');
		if (auth?.type === 'basic') {
			variables.set(`${auth.variableName}Username`, '');
			variables.set(`${auth.variableName}Password`, '');
		}
	}

	return Array.from(variables.entries()).map(([key, value]) => ({ key, value }));
}

function buildPostmanItem(
	document: CurrentApiDocumentState['document']['document'],
	entry: OpenApiOperationEntry,
	options: ExportOptionsState,
): PostmanItemState {
	const request = buildPostmanRequest(document, entry, options);
	const responses = options.includeResponseExamples ? buildPostmanResponses(entry, request) : [];

	return {
		name: buildOperationName(entry.method, entry.path, entry.operation),
		request,
		...(responses.length === 0 ? {} : { response: responses }),
	};
}

function buildPostmanRequest(
	document: CurrentApiDocumentState['document']['document'],
	entry: OpenApiOperationEntry,
	options: ExportOptionsState,
): PostmanRequestState {
	const requestBody = readPrimaryRequestBody(entry.operation);
	const parameters = readCollectionParameters(entry);
	const auth = readOperationAuth(document, entry);
	const url = buildRequestUrl(
		options.includeEnvironment ? '{{baseUrl}}' : options.baseUrl,
		entry.path,
	);
	const headers = buildPostmanHeaders(parameters);
	const query = buildPostmanQuery(parameters, auth);
	const variables = buildPostmanPathVariables(parameters);
	const cookieHeader = buildCookieHeader(parameters);

	return {
		method: entry.method,
		header: cookieHeader === null ? headers : [...headers, cookieHeader],
		...(auth === null ? {} : { auth: buildPostmanAuth(auth.variableName, auth) }),
		url: {
			raw: appendQueryToUrl(url, query),
			host: [options.includeEnvironment ? '{{baseUrl}}' : options.baseUrl],
			path: pathSegments(entry.path),
			...(query.length === 0 ? {} : { query }),
			...(variables.length === 0 ? {} : { variable: variables }),
		},
		...(requestBody === null ? {} : { body: buildPostmanBody(requestBody) }),
	};
}

function buildPostmanHeaders(
	parameters: readonly ReturnType<typeof readCollectionParameters>[number][],
): readonly PostmanHeaderState[] {
	return parameters
		.filter((parameter) => parameter.location === 'header')
		.map((parameter) => ({
			key: parameter.name,
			value: parameter.value,
			...(parameter.description === undefined ? {} : { description: parameter.description }),
		}));
}

function buildPostmanQuery(
	parameters: readonly ReturnType<typeof readCollectionParameters>[number][],
	auth: ReturnType<typeof readOperationAuth>,
): readonly PostmanQueryParamState[] {
	const query = parameters
		.filter((parameter) => parameter.location === 'query')
		.map((parameter) => ({
			key: parameter.name,
			value: parameter.value,
			...(parameter.description === undefined ? {} : { description: parameter.description }),
		}));

	if (auth?.type === 'apiKey' && auth.location === 'query' && auth.parameterName !== undefined) {
		return [...query, { key: auth.parameterName, value: `{{${auth.variableName}}}` }];
	}

	return query;
}

function buildPostmanPathVariables(
	parameters: readonly ReturnType<typeof readCollectionParameters>[number][],
): readonly PostmanUrlVariableState[] {
	return parameters
		.filter((parameter) => parameter.location === 'path')
		.map((parameter) => ({
			key: parameter.name,
			value: parameter.value,
			...(parameter.description === undefined ? {} : { description: parameter.description }),
		}));
}

function buildCookieHeader(
	parameters: readonly ReturnType<typeof readCollectionParameters>[number][],
): PostmanHeaderState | null {
	const cookieParameters = parameters.filter((parameter) => parameter.location === 'cookie');
	if (cookieParameters.length === 0) return null;

	return {
		key: 'Cookie',
		value: cookieParameters
			.map((parameter) => `${parameter.name}=${parameter.value}`)
			.join('; '),
	};
}

function buildPostmanAuth(
	variableName: string,
	auth: NonNullable<ReturnType<typeof readOperationAuth>>,
): PostmanAuthState {
	if (auth.type === 'bearer') {
		return {
			type: 'bearer',
			bearer: [{ key: 'token', value: `{{${variableName}}}`, type: 'string' }],
		};
	}

	if (auth.type === 'basic') {
		return {
			type: 'basic',
			basic: [
				{ key: 'username', value: `{{${variableName}Username}}`, type: 'string' },
				{ key: 'password', value: `{{${variableName}Password}}`, type: 'string' },
			],
		};
	}

	return {
		type: 'apikey',
		apikey: [
			{ key: 'key', value: auth.parameterName ?? 'api_key', type: 'string' },
			{ key: 'value', value: `{{${variableName}}}`, type: 'string' },
			{ key: 'in', value: auth.location ?? 'header', type: 'string' },
		],
	};
}

function buildPostmanBody(
	requestBody: NonNullable<ReturnType<typeof readPrimaryRequestBody>>,
): PostmanBodyState {
	if (requestBody.mode === 'urlencoded') {
		return {
			mode: 'urlencoded',
			urlencoded: buildPostmanFormFields(requestBody),
		};
	}

	if (requestBody.mode === 'formdata') {
		return {
			mode: 'formdata',
			formdata: buildPostmanFormFields(requestBody),
		};
	}

	return {
		mode: 'raw',
		raw: requestBody.raw ?? '',
		options: {
			raw: { language: requestBody.mimeType === 'application/json' ? 'json' : 'text' },
		},
	};
}

function buildPostmanFormFields(
	requestBody: NonNullable<ReturnType<typeof readPrimaryRequestBody>>,
): readonly PostmanFormFieldState[] {
	return (requestBody.fields ?? []).map((field) => ({
		key: field.key,
		type: field.kind,
		...(field.kind === 'file' ? { src: '' } : { value: field.value }),
		...(field.contentType === undefined ? {} : { contentType: field.contentType }),
		...(field.description === undefined ? {} : { description: field.description }),
	}));
}

function appendQueryToUrl(url: string, query: readonly PostmanQueryParamState[]): string {
	if (query.length === 0) return url;
	return `${url}?${query.map((item) => `${item.key}=${item.value}`).join('&')}`;
}

function buildPostmanResponses(
	entry: OpenApiOperationEntry,
	request: PostmanRequestState,
): readonly PostmanResponseState[] {
	return readResponseExamples(entry.operation).map((example) => ({
		name: `${example.statusCode} ${example.name}`,
		originalRequest: request,
		status: example.description ?? example.statusCode,
		code: Number.parseInt(example.statusCode, 10) || 0,
		header: [],
		body: stringifyBody(example.body),
	}));
}

function groupByTag(
	items: readonly PostmanItemState[],
	operations: readonly OpenApiOperationEntry[],
): readonly PostmanItemState[] {
	const groups = new Map<string, PostmanItemState[]>();

	for (const [index, item] of items.entries()) {
		const operation = operations[index];
		const tag = operation === undefined ? undefined : readTags(operation.operation)[0];
		const groupName = tag ?? 'Untagged';
		groups.set(groupName, [...(groups.get(groupName) ?? []), item]);
	}

	return Array.from(groups.entries()).map(([name, item]) => ({ name, item }));
}

function slugify(value: string): string {
	const cleaned = value
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/gu, '-')
		.replace(/^-+|-+$/gu, '');

	return cleaned.length > 0 ? cleaned : 'schematica-api';
}
