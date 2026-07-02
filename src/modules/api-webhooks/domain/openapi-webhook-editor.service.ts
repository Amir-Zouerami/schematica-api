import { Injectable } from '@nestjs/common';

import { ApplicationError } from '@/shared/application/application-error';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';
import type { ApiWebhookState } from './types/api-webhook-state.interface';
import type { ApiWebhookWriteInput } from './types/api-webhook-write.input';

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
 * Pure editor for top-level OpenAPI 3.1 webhooks. It preserves child operations while letting the UI edit
 * shared webhook Path Item Object metadata such as parameters and servers without raw document replacement.
 */
@Injectable()
export class OpenApiWebhookEditor {
	list(document: OpenApiJsonObject): readonly ApiWebhookState[] {
		const webhooks = readObject(document.webhooks);
		return Object.entries(webhooks)
			.filter((entry): entry is [string, OpenApiJsonObject] => isJsonObject(entry[1]))
			.map(([name, webhook]) => this.toState(name, webhook))
			.sort((left, right) => left.name.localeCompare(right.name));
	}

	get(document: OpenApiJsonObject, name: string): ApiWebhookState | null {
		const webhook = this.readWebhook(document, name);
		return webhook === null ? null : this.toState(name, webhook);
	}

	update(
		document: OpenApiJsonObject,
		name: string,
		input: ApiWebhookWriteInput,
	): OpenApiJsonObject {
		this.assertValidWebhookName(name);
		const webhooks = toMutableObject(document.webhooks);
		const existing = toMutableObject(webhooks[name]);
		const nextWebhook: MutableOpenApiJsonObject = { ...existing };

		applyNullableString(nextWebhook, 'summary', input.summary);
		applyNullableString(nextWebhook, 'description', input.description);
		applyNullableObjectArray(nextWebhook, 'parameters', input.parameters);
		applyNullableObjectArray(nextWebhook, 'servers', input.servers);

		return {
			...document,
			webhooks: {
				...webhooks,
				[name]: nextWebhook,
			},
		};
	}

	delete(
		document: OpenApiJsonObject,
		name: string,
		deleteOperations: boolean,
	): OpenApiJsonObject {
		const webhooks = toMutableObject(document.webhooks);
		const webhook = this.readWebhook(document, name);
		if (webhook === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Webhook was not found.', {
				details: { name },
			});
		}

		const operationMethodsOnWebhook = this.readOperationMethods(webhook);
		if (operationMethodsOnWebhook.length > 0 && !deleteOperations) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Webhook has operations and requires deleteOperations=true.',
				{
					details: { name, operationMethods: operationMethodsOnWebhook },
				},
			);
		}

		const nextWebhooks: MutableOpenApiJsonObject = { ...webhooks };
		delete nextWebhooks[name];
		if (Object.keys(nextWebhooks).length === 0) {
			const nextDocument = { ...document };
			delete nextDocument.webhooks;
			return nextDocument;
		}
		return { ...document, webhooks: nextWebhooks };
	}

	private readWebhook(document: OpenApiJsonObject, name: string): OpenApiJsonObject | null {
		const webhooks = readObject(document.webhooks);
		const webhook = webhooks[name];
		return isJsonObject(webhook) ? webhook : null;
	}

	private toState(name: string, webhook: OpenApiJsonObject): ApiWebhookState {
		const parameters = readObjectArray(webhook.parameters);
		const servers = readObjectArray(webhook.servers);
		return {
			name,
			summary: readOptionalString(webhook.summary),
			description: readOptionalString(webhook.description),
			operationMethods: this.readOperationMethods(webhook),
			parameterCount: parameters.length,
			serverCount: servers.length,
			parameters,
			servers,
			rawWebhook: cloneObject(webhook),
		};
	}

	private readOperationMethods(webhook: OpenApiJsonObject): readonly string[] {
		return Object.entries(webhook)
			.filter(([key, value]) => operationMethodSet.has(key) && isJsonObject(value))
			.map(([key]) => key)
			.sort();
	}

	private assertValidWebhookName(name: string): void {
		if (name.trim().length === 0) {
			throw new ApplicationError('VALIDATION_FAILED', 'Webhook name is required.', {
				details: { name },
			});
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
