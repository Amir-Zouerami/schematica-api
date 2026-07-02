import { Injectable } from '@nestjs/common';

import { ApplicationError } from '@/shared/application/application-error';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';
import type { ApiPathItemState } from './types/api-path-item-state.interface';
import type { ApiPathItemWriteInput } from './types/api-path-item-write.input';

type MutableOpenApiJsonObject = { [key: string]: OpenApiJsonValue };

const operationMethods = [
	'get',
	'put',
	'post',
	'delete',
	'options',
	'head',
	'patch',
	'trace',
] as const;
const operationMethodSet = new Set<string>(operationMethods);

/**
 * Pure editor for OpenAPI path-item fields. It preserves child operations while letting the UI edit
 * shared path metadata such as parameters and servers without raw document replacement.
 */
@Injectable()
export class OpenApiPathItemEditor {
	list(document: OpenApiJsonObject): readonly ApiPathItemState[] {
		const paths = readObject(document.paths);
		return Object.entries(paths)
			.filter((entry): entry is [string, OpenApiJsonObject] => isJsonObject(entry[1]))
			.map(([path, pathItem]) => this.toState(path, pathItem))
			.sort((left, right) => left.path.localeCompare(right.path));
	}

	get(document: OpenApiJsonObject, path: string): ApiPathItemState | null {
		const pathItem = this.readPathItem(document, path);
		return pathItem === null ? null : this.toState(path, pathItem);
	}

	update(
		document: OpenApiJsonObject,
		path: string,
		input: ApiPathItemWriteInput,
	): OpenApiJsonObject {
		this.assertValidPath(path);
		const paths = toMutableObject(document.paths);
		const existing = toMutableObject(paths[path]);
		const nextPathItem: MutableOpenApiJsonObject = { ...existing };

		applyNullableString(nextPathItem, 'summary', input.summary);
		applyNullableString(nextPathItem, 'description', input.description);
		applyNullableObjectArray(nextPathItem, 'parameters', input.parameters);
		applyNullableObjectArray(nextPathItem, 'servers', input.servers);

		return {
			...document,
			paths: {
				...paths,
				[path]: nextPathItem,
			},
		};
	}

	delete(
		document: OpenApiJsonObject,
		path: string,
		deleteOperations: boolean,
	): OpenApiJsonObject {
		const paths = toMutableObject(document.paths);
		const pathItem = this.readPathItem(document, path);
		if (pathItem === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Path item was not found.', {
				details: { path },
			});
		}

		const operationMethodsOnPath = this.readOperationMethods(pathItem);
		if (operationMethodsOnPath.length > 0 && !deleteOperations) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Path item has operations and requires deleteOperations=true.',
				{
					details: { path, operationMethods: operationMethodsOnPath },
				},
			);
		}

		const nextPaths: MutableOpenApiJsonObject = { ...paths };
		delete nextPaths[path];
		return { ...document, paths: nextPaths };
	}

	private readPathItem(document: OpenApiJsonObject, path: string): OpenApiJsonObject | null {
		const paths = readObject(document.paths);
		const pathItem = paths[path];
		return isJsonObject(pathItem) ? pathItem : null;
	}

	private toState(path: string, pathItem: OpenApiJsonObject): ApiPathItemState {
		const parameters = readObjectArray(pathItem.parameters);
		const servers = readObjectArray(pathItem.servers);
		return {
			path,
			summary: readOptionalString(pathItem.summary),
			description: readOptionalString(pathItem.description),
			operationMethods: this.readOperationMethods(pathItem),
			parameterCount: parameters.length,
			serverCount: servers.length,
			parameters,
			servers,
			rawPathItem: cloneObject(pathItem),
		};
	}

	private readOperationMethods(pathItem: OpenApiJsonObject): readonly string[] {
		return Object.entries(pathItem)
			.filter(([key, value]) => operationMethodSet.has(key) && isJsonObject(value))
			.map(([key]) => key)
			.sort();
	}

	private assertValidPath(path: string): void {
		if (!path.startsWith('/')) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Path item path must start with a slash.',
				{
					details: { path },
				},
			);
		}
	}
}

function isJsonObject(value: OpenApiJsonValue | undefined): value is OpenApiJsonObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readObject(value: OpenApiJsonValue | undefined): OpenApiJsonObject {
	return isJsonObject(value) ? value : {};
}

function toMutableObject(value: OpenApiJsonValue | undefined): MutableOpenApiJsonObject {
	return isJsonObject(value) ? { ...value } : {};
}

function readObjectArray(value: OpenApiJsonValue | undefined): readonly OpenApiJsonObject[] {
	return Array.isArray(value) ? value.filter(isJsonObject).map(cloneObject) : [];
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

	target[key] = value.map(cloneObject);
}

function cloneObject(value: OpenApiJsonObject): OpenApiJsonObject {
	return JSON.parse(JSON.stringify(value)) as OpenApiJsonObject;
}
