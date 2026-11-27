import { Injectable } from '@nestjs/common';

import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import { openApiMethods } from '@/modules/openapi-core/domain/types/openapi-method.type';
import { ApplicationError } from '@/shared/application/application-error';

import type {
	ApiDocsComponentDetailState,
	ApiDocsComponentGroupState,
	ApiDocsComponentIndexState,
	ApiDocsComponentKind,
	ApiDocsComponentSummaryState,
} from './types/api-docs-component-state.interface';
import type { ApiDocsMethod } from './types/api-docs-method.type';
import type {
	ApiDocsNavigationGroupState,
	ApiDocsNavigationState,
} from './types/api-docs-navigation-state.interface';
import type {
	ApiDocsOperationDetailState,
	ApiDocsParameterState,
	ApiDocsRequestBodyState,
	ApiDocsResponseState,
} from './types/api-docs-operation-detail-state.interface';
import type { ApiDocsOperationSummaryState } from './types/api-docs-operation-summary-state.interface';
import type {
	ApiDocsOverviewState,
	ApiDocsServerState,
} from './types/api-docs-overview-state.interface';
import type {
	ApiDocsSchemaDetailState,
	ApiDocsSchemaSummaryState,
} from './types/api-docs-schema-state.interface';
import type {
	ApiDocsSearchResultState,
	ApiDocsSearchState,
} from './types/api-docs-search-state.interface';
import type {
	ApiDocsWebhookDetailState,
	ApiDocsWebhookOperationState,
	ApiDocsWebhookSummaryState,
} from './types/api-docs-webhook-state.interface';

import { resolveComponentReference } from './openapi-component-reference';

const supportedMethods = new Set<string>(openApiMethods);
const pathItemNonOperationFields = new Set<string>([
	'$ref',
	'summary',
	'description',
	'servers',
	'parameters',
]);
const defaultUntaggedGroupName = 'Untagged';
const componentKinds: readonly ApiDocsComponentKind[] = [
	'schemas',
	'responses',
	'parameters',
	'examples',
	'requestBodies',
	'headers',
	'securitySchemes',
	'links',
	'callbacks',
	'pathItems',
];

/**
 * Builds read-only documentation models directly from the active OpenAPI document. This keeps the
 * future frontend viewer simple and avoids duplicating OpenAPI traversal logic in React components.
 */
@Injectable()
export class OpenApiDocsViewer {
	buildOverview(documentState: OpenApiDocumentState): ApiDocsOverviewState {
		const document = documentState.document;
		const info = readObject(document.info);
		const navigation = this.buildNavigation(documentState);
		const schemas = this.listSchemas(documentState);
		const componentIndex = this.listComponents(documentState);

		return {
			title: documentState.title,
			version: documentState.version,
			description: readOptionalString(info.description),
			openapiVersion: documentState.openapiVersion,
			servers: this.readServers(document),
			groups: navigation.groups,
			schemas,
			operationCount: documentState.operationCount,
			schemaCount: documentState.schemaCount,
			webhookCount: Object.keys(readObject(document.webhooks)).length,
			componentGroups: componentIndex.groups,
			componentCount: componentIndex.totalCount,
		};
	}

	buildNavigation(documentState: OpenApiDocumentState): ApiDocsNavigationState {
		const document = documentState.document;
		const declaredTags = this.readDeclaredTags(document);
		const groups = new Map<string, ApiDocsOperationSummaryState[]>();

		for (const tag of declaredTags) groups.set(tag.name, []);

		for (const operation of this.listOperations(document)) {
			const groupNames =
				operation.tags.length === 0 ? [defaultUntaggedGroupName] : operation.tags;
			for (const groupName of groupNames) {
				const existing = groups.get(groupName) ?? [];
				groups.set(groupName, [...existing, operation]);
			}
		}

		const grouped: ApiDocsNavigationGroupState[] = [];
		for (const [name, operations] of groups.entries()) {
			if (operations.length === 0) continue;
			grouped.push({
				name,
				description: declaredTags.find((tag) => tag.name === name)?.description ?? null,
				operations: operations.sort(compareOperationSummary),
			});
		}

		return {
			groups: grouped.sort((left, right) => left.name.localeCompare(right.name)),
			operationCount: this.listOperations(document).length,
		};
	}

	getOperation(
		documentState: OpenApiDocumentState,
		path: string,
		method: ApiDocsMethod,
	): ApiDocsOperationDetailState {
		const pathItem = readObject(readObject(documentState.document.paths)[path]);
		const operation = readObject(pathItem[method]);
		if (Object.keys(operation).length === 0) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Operation was not found for this path and method.',
				{
					details: { path, method },
				},
			);
		}

		return this.toOperationDetail(documentState.document, path, method, operation, pathItem);
	}

	listSchemas(documentState: OpenApiDocumentState): readonly ApiDocsSchemaSummaryState[] {
		return this.readSchemaEntries(documentState.document).map(([name, schema]) => {
			const detail = this.toSchemaDetail(name, schema, documentState.document);
			return {
				name: detail.name,
				type: detail.type,
				title: detail.title,
				description: detail.description,
				propertyCount: detail.propertyCount,
				requiredCount: detail.requiredCount,
				referencedByOperationCount: detail.referencedByOperationCount,
			};
		});
	}

	getSchema(documentState: OpenApiDocumentState, name: string): ApiDocsSchemaDetailState {
		const schemas = this.readSchemas(documentState.document);
		const schema = schemas[name];
		if (!isJsonObject(schema)) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Schema was not found.', {
				details: { name },
			});
		}

		return this.toSchemaDetail(name, schema, documentState.document);
	}

	listComponents(documentState: OpenApiDocumentState): ApiDocsComponentIndexState {
		const groups = componentKinds
			.map((kind) => this.listComponentGroup(documentState.document, kind))
			.filter((group) => group.count > 0);

		return {
			groups,
			totalCount: groups.reduce((count, group) => count + group.count, 0),
		};
	}

	listComponentsByKind(
		documentState: OpenApiDocumentState,
		kind: ApiDocsComponentKind,
	): ApiDocsComponentGroupState {
		return this.listComponentGroup(documentState.document, kind);
	}

	getComponent(
		documentState: OpenApiDocumentState,
		kind: ApiDocsComponentKind,
		name: string,
	): ApiDocsComponentDetailState {
		const component = this.readComponentsByKind(documentState.document, kind)[name];
		if (!isJsonObject(component)) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Reusable component was not found.', {
				details: { kind, name },
			});
		}

		return this.toComponentDetail(kind, name, component, documentState.document);
	}

	listWebhooks(documentState: OpenApiDocumentState): readonly ApiDocsWebhookSummaryState[] {
		return this.readWebhookEntries(documentState.document).map(([name, webhook]) => {
			const detail = this.toWebhookDetail(name, webhook);
			return {
				name: detail.name,
				summary: detail.summary,
				description: detail.description,
				methods: detail.methods,
				operationCount: detail.operationCount,
			};
		});
	}

	getWebhook(documentState: OpenApiDocumentState, name: string): ApiDocsWebhookDetailState {
		const webhook = readObject(documentState.document.webhooks)[name];
		if (!isJsonObject(webhook)) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Webhook was not found.', {
				details: { name },
			});
		}

		return this.toWebhookDetail(name, webhook);
	}

	search(documentState: OpenApiDocumentState, query: string, limit: number): ApiDocsSearchState {
		const normalizedQuery = query.trim().toLocaleLowerCase();
		if (normalizedQuery.length === 0) return { query, results: [] };

		const operationResults = this.listOperations(documentState.document)
			.map((operation) => scoreOperation(operation, normalizedQuery))
			.filter((result): result is ApiDocsSearchResultState => result !== null);

		const schemaResults = this.listSchemas(documentState)
			.map((schema) => scoreSchema(schema, normalizedQuery))
			.filter((result): result is ApiDocsSearchResultState => result !== null);

		const tagResults = this.readDeclaredTags(documentState.document)
			.map((tag) => scoreTag(tag, normalizedQuery))
			.filter((result): result is ApiDocsSearchResultState => result !== null);

		const componentResults = this.listComponents(documentState)
			.groups.flatMap((group) => (group.kind === 'schemas' ? [] : group.items))
			.map((component) => scoreComponent(component, normalizedQuery))
			.filter((result): result is ApiDocsSearchResultState => result !== null);

		const webhookResults = this.listWebhooks(documentState)
			.map((webhook) => scoreWebhook(webhook, normalizedQuery))
			.filter((result): result is ApiDocsSearchResultState => result !== null);

		return {
			query,
			results: [
				...operationResults,
				...schemaResults,
				...tagResults,
				...componentResults,
				...webhookResults,
			]
				.sort(
					(left, right) =>
						right.score - left.score || left.label.localeCompare(right.label),
				)
				.slice(0, limit),
		};
	}

	private listOperations(document: OpenApiJsonObject): readonly ApiDocsOperationSummaryState[] {
		const paths = readObject(document.paths);
		const operations: ApiDocsOperationSummaryState[] = [];

		for (const [path, pathItemValue] of Object.entries(paths)) {
			const pathItem = readObject(pathItemValue);
			for (const [method, operationValue] of Object.entries(pathItem)) {
				if (
					pathItemNonOperationFields.has(method) ||
					!isApiDocsMethod(method) ||
					!isJsonObject(operationValue)
				)
					continue;
				operations.push(this.toOperationSummary(path, method, operationValue));
			}
		}

		return operations.sort(compareOperationSummary);
	}

	private toOperationSummary(
		path: string,
		method: ApiDocsMethod,
		operation: OpenApiJsonObject,
	): ApiDocsOperationSummaryState {
		return {
			path,
			method,
			operationId: readOptionalString(operation.operationId),
			summary: readOptionalString(operation.summary),
			description: readOptionalString(operation.description),
			tags: readStringArray(operation.tags),
			deprecated: operation.deprecated === true,
		};
	}

	private toOperationDetail(
		document: OpenApiJsonObject,
		path: string,
		method: ApiDocsMethod,
		operation: OpenApiJsonObject,
		pathItem: OpenApiJsonObject,
	): ApiDocsOperationDetailState {
		const resolveParameter = (value: OpenApiJsonValue): ApiDocsParameterState | null =>
			readParameter(resolveComponentReference(document, value, 'parameters') ?? value);
		const pathLevelParameters = readArray(pathItem.parameters)
			.map(resolveParameter)
			.filter(isDefined);
		const operationParameters = readArray(operation.parameters)
			.map(resolveParameter)
			.filter(isDefined);
		const resolvedRequestBody = resolveComponentReference(
			document,
			operation.requestBody,
			'requestBodies',
		);
		const requestBody = isJsonObject(resolvedRequestBody)
			? readRequestBody(resolvedRequestBody, operation.requestBody)
			: null;
		const responses = readResponses(document, operation.responses);
		const callbacks = readObject(operation.callbacks);
		const security = readArray(operation.security).filter(isJsonObject);
		const servers = readArray(operation.servers).filter(isJsonObject);

		return {
			...this.toOperationSummary(path, method, operation),
			parameters: mergeParameters(pathLevelParameters, operationParameters),
			requestBody,
			callbackNames: sortOpenApiNames(Object.keys(callbacks)),
			responses,
			security,
			servers,
			rawOperation: operation,
		};
	}

	private readServers(document: OpenApiJsonObject): readonly ApiDocsServerState[] {
		return readArray(document.servers)
			.map((serverValue) => {
				const server = readObject(serverValue);
				const url = readOptionalString(server.url);
				if (url === null) return null;
				return { url, description: readOptionalString(server.description) };
			})
			.filter(isDefined);
	}

	private readDeclaredTags(
		document: OpenApiJsonObject,
	): readonly { readonly name: string; readonly description: string | null }[] {
		return readArray(document.tags)
			.map((tagValue) => {
				const tag = readObject(tagValue);
				const name = readOptionalString(tag.name);
				if (name === null) return null;
				return { name, description: readOptionalString(tag.description) };
			})
			.filter(isDefined);
	}

	private readSchemas(document: OpenApiJsonObject): OpenApiJsonObject {
		return readObject(readObject(document.components).schemas);
	}

	private readSchemaEntries(
		document: OpenApiJsonObject,
	): readonly (readonly [string, OpenApiJsonObject])[] {
		return Object.entries(this.readSchemas(document))
			.filter((entry): entry is [string, OpenApiJsonObject] => isJsonObject(entry[1]))
			.sort(([leftName], [rightName]) => leftName.localeCompare(rightName));
	}

	private toSchemaDetail(
		name: string,
		schema: OpenApiJsonObject,
		document: OpenApiJsonObject,
	): ApiDocsSchemaDetailState {
		const properties = readObject(schema.properties);
		const required = readStringArray(schema.required);
		const referencedByOperations = this.findOperationsReferencingSchema(name, document);

		return {
			name,
			type: readOptionalString(schema.type),
			title: readOptionalString(schema.title),
			description: readOptionalString(schema.description),
			propertyCount: Object.keys(properties).length,
			requiredCount: required.length,
			referencedByOperationCount: referencedByOperations.length,
			referencedByOperations,
			rawSchema: schema,
		};
	}

	private listComponentGroup(
		document: OpenApiJsonObject,
		kind: ApiDocsComponentKind,
	): ApiDocsComponentGroupState {
		const items = Object.entries(this.readComponentsByKind(document, kind))
			.filter((entry): entry is [string, OpenApiJsonObject] => isJsonObject(entry[1]))
			.map(([name, component]) => this.toComponentSummary(kind, name, component, document))
			.sort(compareComponentSummary);

		return { kind, count: items.length, items };
	}

	private readComponentsByKind(
		document: OpenApiJsonObject,
		kind: ApiDocsComponentKind,
	): OpenApiJsonObject {
		return readObject(readObject(document.components)[kind]);
	}

	private toComponentSummary(
		kind: ApiDocsComponentKind,
		name: string,
		component: OpenApiJsonObject,
		document: OpenApiJsonObject,
	): ApiDocsComponentSummaryState {
		const referencedByOperations = this.findOperationsReferencingComponent(
			kind,
			name,
			document,
		);

		return {
			kind,
			name,
			title: readOptionalString(component.title),
			description: readOptionalString(component.description),
			type: readOptionalString(component.type) ?? readOptionalString(component.scheme),
			referencedByOperationCount: referencedByOperations.length,
		};
	}

	private toComponentDetail(
		kind: ApiDocsComponentKind,
		name: string,
		component: OpenApiJsonObject,
		document: OpenApiJsonObject,
	): ApiDocsComponentDetailState {
		const referencedByOperations = this.findOperationsReferencingComponent(
			kind,
			name,
			document,
		);

		return {
			...this.toComponentSummary(kind, name, component, document),
			referencedByOperations,
			rawComponent: component,
		};
	}

	private readWebhookEntries(
		document: OpenApiJsonObject,
	): readonly (readonly [string, OpenApiJsonObject])[] {
		return Object.entries(readObject(document.webhooks))
			.filter((entry): entry is [string, OpenApiJsonObject] => isJsonObject(entry[1]))
			.sort(([leftName], [rightName]) => leftName.localeCompare(rightName));
	}

	private toWebhookDetail(name: string, webhook: OpenApiJsonObject): ApiDocsWebhookDetailState {
		const operations = Object.entries(webhook)
			.filter(
				(entry): entry is [ApiDocsMethod, OpenApiJsonObject] =>
					isApiDocsMethod(entry[0]) && isJsonObject(entry[1]),
			)
			.map(([method, operation]) => this.toWebhookOperation(method, operation))
			.sort((left, right) => left.method.localeCompare(right.method));

		return {
			name,
			summary: readOptionalString(webhook.summary),
			description: readOptionalString(webhook.description),
			methods: operations.map((operation) => operation.method),
			operationCount: operations.length,
			operations,
			rawWebhook: webhook,
		};
	}

	private toWebhookOperation(
		method: ApiDocsMethod,
		operation: OpenApiJsonObject,
	): ApiDocsWebhookOperationState {
		return {
			method,
			operationId: readOptionalString(operation.operationId),
			summary: readOptionalString(operation.summary),
			description: readOptionalString(operation.description),
			tags: readStringArray(operation.tags),
			deprecated: operation.deprecated === true,
		};
	}

	private findOperationsReferencingSchema(
		name: string,
		document: OpenApiJsonObject,
	): readonly string[] {
		const needle = `#/components/schemas/${name}`;
		return this.listOperations(document)
			.filter((operation) => {
				const pathItem = readObject(readObject(document.paths)[operation.path]);
				const rawOperation = readObject(pathItem[operation.method]);
				return jsonContainsString(rawOperation, needle);
			})
			.map((operation) => `${operation.method.toUpperCase()} ${operation.path}`);
	}

	private findOperationsReferencingComponent(
		kind: ApiDocsComponentKind,
		name: string,
		document: OpenApiJsonObject,
	): readonly string[] {
		const needle = `#/components/${kind}/${name}`;
		return this.listOperations(document)
			.filter((operation) => {
				const pathItem = readObject(readObject(document.paths)[operation.path]);
				const rawOperation = readObject(pathItem[operation.method]);
				if (jsonContainsString(rawOperation, needle)) return true;
				return (
					kind === 'securitySchemes' &&
					securityRequirementsContainScheme(rawOperation, name)
				);
			})
			.map((operation) => `${operation.method.toUpperCase()} ${operation.path}`);
	}
}

function isApiDocsMethod(value: string): value is ApiDocsMethod {
	return supportedMethods.has(value);
}

function compareOperationSummary(
	left: ApiDocsOperationSummaryState,
	right: ApiDocsOperationSummaryState,
): number {
	return `${left.path} ${left.method}`.localeCompare(`${right.path} ${right.method}`);
}

function compareComponentSummary(
	left: ApiDocsComponentSummaryState,
	right: ApiDocsComponentSummaryState,
): number {
	return left.name.localeCompare(right.name);
}

function isJsonObject(value: OpenApiJsonValue | undefined): value is OpenApiJsonObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sortOpenApiNames(names: readonly string[]): string[] {
	return [...names].sort((left, right) => left.localeCompare(right));
}

function readObject(value: OpenApiJsonValue | undefined): OpenApiJsonObject {
	return isJsonObject(value) ? value : {};
}

function readArray(value: OpenApiJsonValue | undefined): readonly OpenApiJsonValue[] {
	return Array.isArray(value) ? value : [];
}

function readOptionalString(value: OpenApiJsonValue | undefined): string | null {
	return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function readStringArray(value: OpenApiJsonValue | undefined): readonly string[] {
	return readArray(value).filter((item): item is string => typeof item === 'string');
}

function readParameter(value: OpenApiJsonValue): ApiDocsParameterState | null {
	const parameter = readObject(value);
	const name = readOptionalString(parameter.name);
	const location = readOptionalString(parameter.in);
	if (name === null || location === null) return null;

	return {
		name,
		location,
		required: parameter.required === true || location === 'path',
		description: readOptionalString(parameter.description),
		schema: isJsonObject(parameter.schema) ? parameter.schema : null,
	};
}

function mergeParameters(
	pathLevelParameters: readonly ApiDocsParameterState[],
	operationParameters: readonly ApiDocsParameterState[],
): readonly ApiDocsParameterState[] {
	const byIdentity = new Map<string, ApiDocsParameterState>();
	for (const parameter of pathLevelParameters)
		byIdentity.set(`${parameter.location}:${parameter.name}`, parameter);
	for (const parameter of operationParameters)
		byIdentity.set(`${parameter.location}:${parameter.name}`, parameter);
	return [...byIdentity.values()].sort((left, right) =>
		`${left.location}:${left.name}`.localeCompare(`${right.location}:${right.name}`),
	);
}

function readRequestBody(
	requestBody: OpenApiJsonObject,
	written: OpenApiJsonValue | undefined,
): ApiDocsRequestBodyState {
	return {
		required: requestBody.required === true,
		description: readOptionalString(requestBody.description),
		mediaTypes: Object.keys(readObject(requestBody.content)).sort(),
		rawRequestBody: isJsonObject(written) ? written : requestBody,
	};
}

function readResponses(
	document: OpenApiJsonObject,
	value: OpenApiJsonValue | undefined,
): readonly ApiDocsResponseState[] {
	return Object.entries(readObject(value))
		.map(([statusCode, responseValue]) => {
			const response = readObject(
				resolveComponentReference(document, responseValue, 'responses'),
			);
			const content = readObject(response.content);
			return {
				statusCode,
				description: readOptionalString(response.description),
				mediaTypes: Object.keys(content).sort(),
				headerNames: Object.keys(readObject(response.headers)).sort(),
				linkNames: Object.keys(readObject(response.links)).sort(),
				exampleNames: readResponseExampleNames(content),
				rawResponse: readObject(responseValue),
			};
		})
		.sort((left, right) => left.statusCode.localeCompare(right.statusCode));
}

function readResponseExampleNames(content: OpenApiJsonObject): readonly string[] {
	const names = new Set<string>();
	for (const mediaTypeValue of Object.values(content)) {
		const mediaType = readObject(mediaTypeValue);
		if ('example' in mediaType) names.add('default');
		for (const name of Object.keys(readObject(mediaType.examples))) names.add(name);
	}
	return [...names].sort();
}

function jsonContainsString(value: OpenApiJsonValue, needle: string): boolean {
	if (typeof value === 'string') return value === needle;
	if (Array.isArray(value)) return value.some((item) => jsonContainsString(item, needle));
	if (isJsonObject(value))
		return Object.values(value).some((item) => jsonContainsString(item, needle));
	return false;
}

function securityRequirementsContainScheme(operation: OpenApiJsonObject, name: string): boolean {
	return readArray(operation.security).some((requirementValue) => {
		const requirement = readObject(requirementValue);
		return Object.prototype.hasOwnProperty.call(requirement, name);
	});
}

function scoreOperation(
	operation: ApiDocsOperationSummaryState,
	normalizedQuery: string,
): ApiDocsSearchResultState | null {
	const fields: readonly (readonly [string, string | null])[] = [
		['path', operation.path],
		['method', operation.method],
		['operationId', operation.operationId],
		['summary', operation.summary],
		['description', operation.description],
		['tags', operation.tags.join(' ')],
	];
	const matchedFields = fields.filter(
		([, value]) => value !== null && value.toLocaleLowerCase().includes(normalizedQuery),
	);
	if (matchedFields.length === 0) return null;

	return {
		kind: 'operation',
		label:
			operation.summary ??
			operation.operationId ??
			`${operation.method.toUpperCase()} ${operation.path}`,
		matchedFields: matchedFields.map(([field]) => field),
		score: matchedFields.reduce((score, [field]) => score + scoreWeight(field), 0),
		path: operation.path,
		method: operation.method,
		schemaName: null,
		componentKind: null,
		componentName: null,
		webhookName: null,
	};
}

function scoreSchema(
	schema: ApiDocsSchemaSummaryState,
	normalizedQuery: string,
): ApiDocsSearchResultState | null {
	const fields: readonly (readonly [string, string | null])[] = [
		['schemaName', schema.name],
		['title', schema.title],
		['description', schema.description],
		['type', schema.type],
	];
	const matchedFields = fields.filter(
		([, value]) => value !== null && value.toLocaleLowerCase().includes(normalizedQuery),
	);
	if (matchedFields.length === 0) return null;

	return {
		kind: 'schema',
		label: schema.title ?? schema.name,
		matchedFields: matchedFields.map(([field]) => field),
		score: matchedFields.reduce((score, [field]) => score + scoreWeight(field), 0),
		path: null,
		method: null,
		schemaName: schema.name,
		componentKind: 'schemas',
		componentName: schema.name,
		webhookName: null,
	};
}

function scoreTag(
	tag: { readonly name: string; readonly description: string | null },
	normalizedQuery: string,
): ApiDocsSearchResultState | null {
	const fields: readonly (readonly [string, string | null])[] = [
		['tag', tag.name],
		['description', tag.description],
	];
	const matchedFields = fields.filter(
		([, value]) => value !== null && value.toLocaleLowerCase().includes(normalizedQuery),
	);
	if (matchedFields.length === 0) return null;

	return {
		kind: 'tag',
		label: tag.name,
		matchedFields: matchedFields.map(([field]) => field),
		score: matchedFields.reduce((score, [field]) => score + scoreWeight(field), 0),
		path: null,
		method: null,
		schemaName: null,
		componentKind: null,
		componentName: null,
		webhookName: null,
	};
}

function scoreComponent(
	component: ApiDocsComponentSummaryState,
	normalizedQuery: string,
): ApiDocsSearchResultState | null {
	const fields: readonly (readonly [string, string | null])[] = [
		['componentName', component.name],
		['componentKind', component.kind],
		['title', component.title],
		['description', component.description],
		['type', component.type],
	];
	const matchedFields = fields.filter(
		([, value]) => value !== null && value.toLocaleLowerCase().includes(normalizedQuery),
	);
	if (matchedFields.length === 0) return null;

	return {
		kind: component.kind === 'schemas' ? 'schema' : 'component',
		label: component.title ?? component.name,
		matchedFields: matchedFields.map(([field]) => field),
		score: matchedFields.reduce((score, [field]) => score + scoreWeight(field), 0),
		path: null,
		method: null,
		schemaName: component.kind === 'schemas' ? component.name : null,
		componentKind: component.kind,
		componentName: component.name,
		webhookName: null,
	};
}

function scoreWebhook(
	webhook: ApiDocsWebhookSummaryState,
	normalizedQuery: string,
): ApiDocsSearchResultState | null {
	const fields: readonly (readonly [string, string | null])[] = [
		['webhookName', webhook.name],
		['summary', webhook.summary],
		['description', webhook.description],
		['methods', webhook.methods.join(' ')],
	];
	const matchedFields = fields.filter(
		([, value]) => value !== null && value.toLocaleLowerCase().includes(normalizedQuery),
	);
	if (matchedFields.length === 0) return null;

	return {
		kind: 'webhook',
		label: webhook.summary ?? webhook.name,
		matchedFields: matchedFields.map(([field]) => field),
		score: matchedFields.reduce((score, [field]) => score + scoreWeight(field), 0),
		path: null,
		method: null,
		schemaName: null,
		componentKind: null,
		componentName: null,
		webhookName: webhook.name,
	};
}

function scoreWeight(field: string): number {
	if (
		field === 'path' ||
		field === 'schemaName' ||
		field === 'componentName' ||
		field === 'webhookName' ||
		field === 'tag'
	)
		return 10;
	if (field === 'operationId' || field === 'summary' || field === 'title') return 6;
	return 2;
}

function isDefined<TValue>(value: TValue | null): value is TValue {
	return value !== null;
}
