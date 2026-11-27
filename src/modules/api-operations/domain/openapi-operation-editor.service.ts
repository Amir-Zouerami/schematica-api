import { Injectable } from '@nestjs/common';

import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import { isOpenApiMethod } from '@/modules/openapi-core/domain/types/openapi-method.type';
import { ApplicationError } from '@/shared/application/application-error';

import type { ApiOperationCallbackState } from './types/api-operation-callback-state.interface';
import type { ApiOperationCallbackWriteInput } from './types/api-operation-callback-write.input';
import type { ApiOperationMethod } from './types/api-operation-method.type';
import type { ApiOperationSecurityRequirementState } from './types/api-operation-security-requirement-state.interface';
import type { ApiOperationSecurityRequirementWriteInput } from './types/api-operation-security-requirement-write.input';
import type { ApiOperationServerState } from './types/api-operation-server-state.interface';
import type { ApiOperationServerWriteInput } from './types/api-operation-server-write.input';
import type { ApiOperationState } from './types/api-operation-state.interface';
import type {
	ApiOperationPatchInput,
	ApiOperationWriteInput,
} from './types/api-operation-write.input';
import type { OperationDuplicateOverrides } from './types/operation-duplicate-overrides.interface';

type MutableOpenApiJsonObject = { [key: string]: OpenApiJsonValue };

const reservedPathItemFields = new Set(['$ref', 'summary', 'description', 'servers', 'parameters']);

/**
 * Pure OpenAPI operation editor. It owns path-item mutation rules and keeps use-cases from hand-editing
 * raw JSON. Every mutating method returns a new document object so repository adapters can later use
 * immutable snapshots, revision checks, and transactional writes consistently.
 */
@Injectable()
export class OpenApiOperationEditor {
	list(document: OpenApiJsonObject): readonly ApiOperationState[] {
		const paths = readObject(document.paths);
		const operations: ApiOperationState[] = [];

		for (const [path, pathItemValue] of Object.entries(paths)) {
			const pathItem = readObject(pathItemValue);
			for (const [method, operationValue] of Object.entries(pathItem)) {
				if (reservedPathItemFields.has(method)) continue;
				if (!isApiOperationMethod(method) || !isJsonObject(operationValue)) continue;
				operations.push(this.toOperationState(path, method, operationValue));
			}
		}

		return operations.sort((left, right) =>
			`${left.path} ${left.method}`.localeCompare(`${right.path} ${right.method}`),
		);
	}

	get(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
	): ApiOperationState | null {
		const operation = this.readOperation(document, path, method);
		return operation === null ? null : this.toOperationState(path, method, operation);
	}

	listCallbacks(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
	): readonly ApiOperationCallbackState[] {
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);

		return Object.entries(readObject(operation.callbacks))
			.filter((entry): entry is [string, OpenApiJsonObject] => isJsonObject(entry[1]))
			.map(([name, callback]) => this.toCallbackState(path, method, name, callback))
			.sort((left, right) => left.name.localeCompare(right.name));
	}

	getCallback(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		name: string,
	): ApiOperationCallbackState | null {
		this.assertValidCallbackName(name);
		const operation = this.readOperation(document, path, method);
		if (operation === null) return null;
		const callback = readObject(operation.callbacks)[name];
		return isJsonObject(callback) ? this.toCallbackState(path, method, name, callback) : null;
	}

	listServers(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
	): readonly ApiOperationServerState[] {
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);

		return readObjectArray(operation.servers)
			.filter((server) => typeof server.url === 'string' && server.url.trim().length > 0)
			.map((server) => this.toServerState(path, method, server));
	}

	listSecurityRequirements(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
	): readonly ApiOperationSecurityRequirementState[] {
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);

		return this.readSecurityRequirementStates(path, method, operation.security);
	}

	getSecurityRequirement(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		index: number,
	): ApiOperationSecurityRequirementState | null {
		this.assertValidSecurityRequirementIndex(index, Number.MAX_SAFE_INTEGER, false);
		const operation = this.readOperation(document, path, method);
		if (operation === null) return null;
		return (
			this.readSecurityRequirementStates(path, method, operation.security).find(
				(requirement) => requirement.index === index,
			) ?? null
		);
	}

	upsertSecurityRequirement(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		input: ApiOperationSecurityRequirementWriteInput,
	): OpenApiJsonObject {
		this.assertValidSecurityRequirement(input.rawRequirement);
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);

		const requirements = readObjectArray(operation.security);
		const rawRequirement = { ...input.rawRequirement };
		if (input.index === undefined || input.index === null) {
			requirements.push(rawRequirement);
		} else {
			this.assertValidSecurityRequirementIndex(input.index, requirements.length, true);
			requirements[input.index] = rawRequirement;
		}

		return this.writeOperation(document, path, method, {
			...operation,
			security: requirements,
		});
	}

	deleteSecurityRequirement(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		index: number,
	): OpenApiJsonObject {
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);

		const requirements = readObjectArray(operation.security);
		this.assertValidSecurityRequirementIndex(index, requirements.length, false);
		requirements.splice(index, 1);
		const nextOperation: MutableOpenApiJsonObject = { ...operation };
		if (requirements.length === 0) delete nextOperation.security;
		else nextOperation.security = requirements;
		return this.writeOperation(document, path, method, nextOperation);
	}

	getServer(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		url: string,
	): ApiOperationServerState | null {
		this.assertValidServerUrl(url);
		const normalizedUrl = url.trim();
		const operation = this.readOperation(document, path, method);
		if (operation === null) return null;
		const server = readObjectArray(operation.servers).find(
			(candidate) => candidate.url === normalizedUrl,
		);
		return server === undefined ? null : this.toServerState(path, method, server);
	}

	upsertServer(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		input: ApiOperationServerWriteInput,
	): OpenApiJsonObject {
		this.assertValidServerUrl(input.url);
		const normalizedUrl = input.url.trim();
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);

		const server = this.buildServer(input);
		const existingServers = readObjectArray(operation.servers);
		let replaced = false;
		const nextServers = existingServers.map((existingServer) => {
			if (existingServer.url !== normalizedUrl) return existingServer;
			replaced = true;
			return server;
		});

		if (!replaced) nextServers.push(server);

		return this.writeOperation(document, path, method, {
			...operation,
			servers: nextServers,
		});
	}

	deleteServer(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		url: string,
	): OpenApiJsonObject {
		this.assertValidServerUrl(url);
		const normalizedUrl = url.trim();
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);

		const existingServers = readObjectArray(operation.servers);
		let removed = false;
		const nextServers = existingServers.filter((server) => {
			const matches = server.url === normalizedUrl;
			if (matches) removed = true;
			return !matches;
		});

		if (!removed) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Operation server was not found.', {
				details: { path, method, url },
			});
		}

		const nextOperation: MutableOpenApiJsonObject = { ...operation };
		if (nextServers.length === 0) delete nextOperation.servers;
		else nextOperation.servers = nextServers;

		return this.writeOperation(document, path, method, nextOperation);
	}

	upsertCallback(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		input: ApiOperationCallbackWriteInput,
	): OpenApiJsonObject {
		this.assertValidCallbackName(input.name);
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);

		const callbacks = toMutableObject(operation.callbacks);
		return this.writeOperation(document, path, method, {
			...operation,
			callbacks: {
				...callbacks,
				[input.name]: { ...input.rawCallback },
			},
		});
	}

	deleteCallback(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		name: string,
	): OpenApiJsonObject {
		this.assertValidCallbackName(name);
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);

		const callbacks = toMutableObject(operation.callbacks);
		if (!isJsonObject(callbacks[name])) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Operation callback was not found.', {
				details: { path, method, name },
			});
		}

		const nextCallbacks: MutableOpenApiJsonObject = { ...callbacks };
		delete nextCallbacks[name];
		const nextOperation: MutableOpenApiJsonObject = { ...operation };
		if (Object.keys(nextCallbacks).length === 0) {
			delete nextOperation.callbacks;
		} else {
			nextOperation.callbacks = nextCallbacks;
		}

		return this.writeOperation(document, path, method, nextOperation);
	}

	create(document: OpenApiJsonObject, input: ApiOperationWriteInput): OpenApiJsonObject {
		this.assertValidPath(input.path);
		if (this.readOperation(document, input.path, input.method) !== null) {
			throw new ApplicationError(
				'RESOURCE_CONFLICT',
				'Operation already exists for this path and method.',
				{
					details: { path: input.path, method: input.method },
				},
			);
		}

		return this.writeOperation(document, input.path, input.method, this.buildOperation(input));
	}

	update(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		input: ApiOperationPatchInput,
	): OpenApiJsonObject {
		const existing = this.readOperation(document, path, method);
		if (existing === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Operation was not found for this path and method.',
				{
					details: { path, method },
				},
			);
		}

		const operation =
			input.rawOperation === undefined
				? this.patchOperation(existing, input)
				: this.ensureOperationDefaults(input.rawOperation);

		return this.writeOperation(document, path, method, operation);
	}

	duplicate(
		document: OpenApiJsonObject,
		sourcePath: string,
		sourceMethod: ApiOperationMethod,
		targetPath: string,
		targetMethod: ApiOperationMethod,
		overrides: OperationDuplicateOverrides = {},
	): OpenApiJsonObject {
		this.assertValidPath(targetPath);
		const operation = this.readOperation(document, sourcePath, sourceMethod);
		if (operation === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Operation was not found for this path and method.',
				{
					details: { path: sourcePath, method: sourceMethod },
				},
			);
		}

		if (this.readOperation(document, targetPath, targetMethod) !== null) {
			throw new ApplicationError('RESOURCE_CONFLICT', 'Target operation already exists.', {
				details: { path: targetPath, method: targetMethod },
			});
		}

		const copiedOperation = this.applyDuplicateOverrides(operation, overrides);
		return this.writeOperation(document, targetPath, targetMethod, copiedOperation);
	}

	move(
		document: OpenApiJsonObject,
		sourcePath: string,
		sourceMethod: ApiOperationMethod,
		targetPath: string,
		targetMethod: ApiOperationMethod,
	): OpenApiJsonObject {
		this.assertValidPath(targetPath);
		const operation = this.readOperation(document, sourcePath, sourceMethod);
		if (operation === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Operation was not found for this path and method.',
				{
					details: { path: sourcePath, method: sourceMethod },
				},
			);
		}

		if (sourcePath === targetPath && sourceMethod === targetMethod) {
			return document;
		}

		if (this.readOperation(document, targetPath, targetMethod) !== null) {
			throw new ApplicationError('RESOURCE_CONFLICT', 'Target operation already exists.', {
				details: { path: targetPath, method: targetMethod },
			});
		}

		const withoutSource = this.delete(document, sourcePath, sourceMethod);
		return this.writeOperation(withoutSource, targetPath, targetMethod, operation);
	}

	delete(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
	): OpenApiJsonObject {
		const paths = toMutableObject(document.paths);
		const pathItem = toMutableObject(paths[path]);

		if (!isJsonObject(pathItem[method])) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Operation was not found for this path and method.',
				{
					details: { path, method },
				},
			);
		}

		const nextPathItem: MutableOpenApiJsonObject = { ...pathItem };
		delete nextPathItem[method];

		const nextPaths: MutableOpenApiJsonObject = { ...paths };
		if (Object.keys(nextPathItem).length === 0) {
			delete nextPaths[path];
		} else {
			nextPaths[path] = nextPathItem;
		}

		return {
			...document,
			paths: nextPaths,
		};
	}

	private readOperation(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
	): OpenApiJsonObject | null {
		const paths = readObject(document.paths);
		const pathItem = readObject(paths[path]);
		const operation = pathItem[method];
		return isJsonObject(operation) ? operation : null;
	}

	private writeOperation(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		operation: OpenApiJsonObject,
	): OpenApiJsonObject {
		const paths = toMutableObject(document.paths);
		const pathItem = toMutableObject(paths[path]);
		const nextPathItem: MutableOpenApiJsonObject = {
			...pathItem,
			[method]: operation,
		};

		return {
			...document,
			paths: {
				...paths,
				[path]: nextPathItem,
			},
		};
	}

	private buildServer(input: ApiOperationServerWriteInput): OpenApiJsonObject {
		const url = input.url.trim();
		const server: MutableOpenApiJsonObject =
			input.rawServer === undefined ? {} : { ...input.rawServer };
		server.url = url;
		applyNullableString(server, 'description', input.description);
		applyNullableObject(server, 'variables', input.variables);
		return server;
	}

	private buildOperation(input: ApiOperationWriteInput): OpenApiJsonObject {
		if (input.rawOperation !== undefined) {
			return this.ensureOperationDefaults(input.rawOperation);
		}

		const operation: MutableOpenApiJsonObject = {
			responses: {
				'200': {
					description: 'Successful response',
				},
			},
		};

		applyNullableString(operation, 'operationId', input.operationId);
		applyNullableString(operation, 'summary', input.summary);
		applyNullableString(operation, 'description', input.description);
		if (input.tags !== undefined && input.tags !== null) operation.tags = [...input.tags];
		applyNullableBoolean(operation, 'deprecated', input.deprecated);
		applyNullableObject(operation, 'externalDocs', input.externalDocs);
		applyNullableObjectArray(operation, 'security', input.security);
		applyNullableObjectArray(operation, 'servers', input.servers);

		return operation;
	}

	private patchOperation(
		existing: OpenApiJsonObject,
		input: ApiOperationPatchInput,
	): OpenApiJsonObject {
		const operation: MutableOpenApiJsonObject = { ...existing };

		if ('operationId' in input)
			applyNullableString(operation, 'operationId', input.operationId);
		if ('summary' in input) applyNullableString(operation, 'summary', input.summary);
		if ('description' in input)
			applyNullableString(operation, 'description', input.description);
		if ('tags' in input) {
			if (input.tags === null) {
				delete operation.tags;
			} else if (input.tags !== undefined) {
				operation.tags = [...input.tags];
			}
		}
		if ('deprecated' in input) applyNullableBoolean(operation, 'deprecated', input.deprecated);
		if ('externalDocs' in input)
			applyNullableObject(operation, 'externalDocs', input.externalDocs);
		if ('security' in input) applyNullableObjectArray(operation, 'security', input.security);
		if ('servers' in input) applyNullableObjectArray(operation, 'servers', input.servers);

		return this.ensureOperationDefaults(operation);
	}

	private applyDuplicateOverrides(
		operation: OpenApiJsonObject,
		overrides: OperationDuplicateOverrides,
	): OpenApiJsonObject {
		const copiedOperation: MutableOpenApiJsonObject = { ...operation };
		if ('operationId' in overrides) {
			applyNullableString(copiedOperation, 'operationId', overrides.operationId);
		}
		if ('summary' in overrides) {
			applyNullableString(copiedOperation, 'summary', overrides.summary);
		}

		return this.ensureOperationDefaults(copiedOperation);
	}

	private ensureOperationDefaults(operation: OpenApiJsonObject): OpenApiJsonObject {
		if (isJsonObject(operation.responses)) return operation;

		return {
			...operation,
			responses: {
				'200': {
					description: 'Successful response',
				},
			},
		};
	}

	private toOperationState(
		path: string,
		method: ApiOperationMethod,
		operation: OpenApiJsonObject,
	): ApiOperationState {
		const responses = readObject(operation.responses);
		const callbacks = readObject(operation.callbacks);
		const tags = Array.isArray(operation.tags)
			? operation.tags.filter((tag): tag is string => typeof tag === 'string')
			: [];

		return {
			path,
			method,
			operationId: readOptionalString(operation.operationId),
			summary: readOptionalString(operation.summary),
			description: readOptionalString(operation.description),
			tags,
			deprecated: operation.deprecated === true,
			externalDocs: isJsonObject(operation.externalDocs)
				? { ...operation.externalDocs }
				: null,
			security: Array.isArray(operation.security)
				? operation.security.filter(isJsonObject).map((requirement) => ({ ...requirement }))
				: null,
			servers: Array.isArray(operation.servers)
				? operation.servers.filter(isJsonObject).map((server) => ({ ...server }))
				: null,
			hasRequestBody: isJsonObject(operation.requestBody),
			callbackNames: sortOpenApiNames(Object.keys(callbacks)),
			responseStatusCodes: Object.keys(responses).sort(),
			rawOperation: operation,
		};
	}

	private readSecurityRequirementStates(
		path: string,
		method: ApiOperationMethod,
		value: OpenApiJsonValue | undefined,
	): ApiOperationSecurityRequirementState[] {
		return readObjectArray(value).map((requirement, index) => ({
			path,
			method,
			index,
			schemeNames: Object.keys(requirement)
				.filter((key) => !key.startsWith('x-'))
				.sort((left, right) => left.localeCompare(right)),
			rawRequirement: { ...requirement },
		}));
	}

	private toServerState(
		path: string,
		method: ApiOperationMethod,
		server: OpenApiJsonObject,
	): ApiOperationServerState {
		return {
			path,
			method,
			url: typeof server.url === 'string' ? server.url : '',
			description: readOptionalString(server.description),
			variables: isJsonObject(server.variables) ? { ...server.variables } : null,
			rawServer: server,
		};
	}

	private toCallbackState(
		path: string,
		method: ApiOperationMethod,
		name: string,
		rawCallback: OpenApiJsonObject,
	): ApiOperationCallbackState {
		return {
			path,
			method,
			name,
			rawCallback,
		};
	}

	private assertValidServerUrl(url: string): void {
		if (url.trim().length === 0) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Operation server URL cannot be empty.',
			);
		}
	}

	private assertValidCallbackName(name: string): void {
		if (name.trim().length === 0) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Operation callback name cannot be empty.',
			);
		}
	}

	private assertValidSecurityRequirementIndex(
		index: number,
		requirementCount: number,
		allowReplaceAtEnd: boolean,
	): void {
		const maximumIndex = allowReplaceAtEnd ? requirementCount : requirementCount - 1;
		if (!Number.isInteger(index) || index < 0 || index > maximumIndex) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Operation security requirement was not found.',
				{ details: { index, requirementCount } },
			);
		}
	}

	private assertValidSecurityRequirement(requirement: OpenApiJsonObject): void {
		for (const [schemeName, scopes] of Object.entries(requirement)) {
			if (schemeName.startsWith('x-')) continue;
			if (schemeName.trim().length === 0) {
				throw new ApplicationError(
					'VALIDATION_FAILED',
					'Security requirement scheme name cannot be empty.',
				);
			}
			if (!Array.isArray(scopes) || !scopes.every((scope) => typeof scope === 'string')) {
				throw new ApplicationError(
					'VALIDATION_FAILED',
					'Security requirement scopes must be an array of strings.',
					{ details: { schemeName } },
				);
			}
		}
	}

	private assertValidPath(path: string): void {
		if (!path.startsWith('/')) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Operation path must start with a slash.',
				{
					details: { path },
				},
			);
		}
	}
	private throwOperationNotFound(path: string, method: ApiOperationMethod): never {
		throw new ApplicationError(
			'RESOURCE_NOT_FOUND',
			'Operation was not found for this path and method.',
			{ details: { path, method } },
		);
	}
}

function isApiOperationMethod(value: string): value is ApiOperationMethod {
	return isOpenApiMethod(value);
}

function isJsonObject(
	value: OpenApiJsonValue | MutableOpenApiJsonObject | undefined,
): value is OpenApiJsonObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readObjectArray(value: OpenApiJsonValue | undefined): OpenApiJsonObject[] {
	return Array.isArray(value) ? value.filter(isJsonObject).map((item) => ({ ...item })) : [];
}

function sortOpenApiNames(names: readonly string[]): string[] {
	return [...names].sort((left, right) => left.localeCompare(right));
}

function readObject(value: OpenApiJsonValue | undefined): OpenApiJsonObject {
	return isJsonObject(value) ? value : {};
}

function toMutableObject(value: OpenApiJsonValue | undefined): MutableOpenApiJsonObject {
	return isJsonObject(value) ? { ...value } : {};
}

function readOptionalString(value: OpenApiJsonValue | undefined): string | null {
	return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function applyNullableString(
	target: MutableOpenApiJsonObject,
	key: string,
	value: string | null | undefined,
): void {
	if (value === undefined) return;
	const trimmed = value === null ? null : value.trim();
	if (trimmed === null || trimmed.length === 0) {
		delete target[key];
		return;
	}

	target[key] = trimmed;
}

function applyNullableBoolean(
	target: MutableOpenApiJsonObject,
	key: string,
	value: boolean | null | undefined,
): void {
	if (value === undefined) return;
	if (value === null || value === false) {
		delete target[key];
		return;
	}

	target[key] = value;
}

function applyNullableObject(
	target: MutableOpenApiJsonObject,
	key: string,
	value: OpenApiJsonObject | null | undefined,
): void {
	if (value === undefined) return;
	if (value === null) {
		delete target[key];
		return;
	}

	target[key] = { ...value };
}

function applyNullableObjectArray(
	target: MutableOpenApiJsonObject,
	key: string,
	value: readonly OpenApiJsonObject[] | null | undefined,
): void {
	if (value === undefined) return;
	if (value === null) {
		delete target[key];
		return;
	}

	target[key] = value.map((item) => ({ ...item }));
}
