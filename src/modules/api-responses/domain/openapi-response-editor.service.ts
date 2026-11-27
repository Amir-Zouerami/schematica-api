import { Injectable } from '@nestjs/common';

import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import { ApplicationError } from '@/shared/application/application-error';

import type { ApiResponseContentState } from './types/api-response-content-state.interface';
import type { ApiResponseContentWriteInput } from './types/api-response-content-write.input';
import type { ApiResponseDetailState } from './types/api-response-detail-state.interface';
import type { ApiResponseExampleState } from './types/api-response-example-state.interface';
import type { ApiResponseExampleWriteInput } from './types/api-response-example-write.input';
import type { ApiResponseObjectKind } from './types/api-response-object-kind.type';
import type { ApiResponseObjectState } from './types/api-response-object-state.interface';
import type { ApiResponseObjectWriteInput } from './types/api-response-object-write.input';
import type {
	ApiResponsePatchInput,
	ApiResponseWriteInput,
} from './types/api-response-write.input';

type MutableOpenApiJsonObject = { [key: string]: OpenApiJsonValue };

/**
 * Pure OpenAPI response editor. It owns the response/example object rules so use-cases do not hand
 * mutate nested JSON and accidentally collapse multiple examples under the same status/media type.
 */
@Injectable()
export class OpenApiResponseEditor {
	listResponses(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
	): readonly ApiResponseDetailState[] {
		const responses = this.readResponses(document, path, method);
		return Object.entries(responses)
			.filter((entry): entry is [string, OpenApiJsonObject] => isJsonObject(entry[1]))
			.map(([statusCode, response]) =>
				this.toResponseState(path, method, statusCode, response),
			)
			.sort((left, right) => left.statusCode.localeCompare(right.statusCode));
	}

	getResponse(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		statusCode: string,
	): ApiResponseDetailState | null {
		const response = this.readResponse(document, path, method, statusCode);
		return response === null ? null : this.toResponseState(path, method, statusCode, response);
	}

	listResponseObjects(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		statusCode: string,
		kind: ApiResponseObjectKind,
	): readonly ApiResponseObjectState[] {
		const response = this.readResponse(document, path, method, statusCode);
		if (response === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Response was not found for this operation status code.',
				{ details: { path, method, statusCode } },
			);
		}

		return Object.entries(readObject(response[kind]))
			.filter((entry): entry is [string, OpenApiJsonObject] => isJsonObject(entry[1]))
			.map(([name, object]) =>
				this.toResponseObjectState(path, method, statusCode, kind, name, object),
			)
			.sort((left, right) => left.name.localeCompare(right.name));
	}

	getResponseObject(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		statusCode: string,
		kind: ApiResponseObjectKind,
		name: string,
	): ApiResponseObjectState | null {
		const response = this.readResponse(document, path, method, statusCode);
		if (response === null) return null;
		const object = readObject(response[kind])[name];
		return isJsonObject(object)
			? this.toResponseObjectState(path, method, statusCode, kind, name, object)
			: null;
	}

	upsertResponseObject(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		statusCode: string,
		input: ApiResponseObjectWriteInput,
	): OpenApiJsonObject {
		this.assertValidObjectName(input.name, input.kind);
		const response = this.readResponse(document, path, method, statusCode);
		if (response === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Response was not found for this operation status code.',
				{ details: { path, method, statusCode } },
			);
		}

		const objects = toMutableObject(response[input.kind]);
		return this.writeResponse(document, path, method, statusCode, {
			...response,
			[input.kind]: {
				...objects,
				[input.name]: { ...input.rawObject },
			},
		});
	}

	deleteResponseObject(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		statusCode: string,
		kind: ApiResponseObjectKind,
		name: string,
	): OpenApiJsonObject {
		this.assertValidObjectName(name, kind);
		const response = this.readResponse(document, path, method, statusCode);
		if (response === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Response was not found for this operation status code.',
				{ details: { path, method, statusCode } },
			);
		}

		const objects = toMutableObject(response[kind]);
		if (!isJsonObject(objects[name])) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Response header or link object was not found.',
				{ details: { path, method, statusCode, kind, name } },
			);
		}

		const nextObjects: MutableOpenApiJsonObject = { ...objects };
		delete nextObjects[name];
		const nextResponse: MutableOpenApiJsonObject = { ...response };
		if (Object.keys(nextObjects).length === 0) {
			delete nextResponse[kind];
		} else {
			nextResponse[kind] = nextObjects;
		}

		return this.writeResponse(document, path, method, statusCode, nextResponse);
	}

	createResponse(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		input: ApiResponseWriteInput,
	): OpenApiJsonObject {
		this.assertValidStatusCode(input.statusCode);
		if (this.readResponse(document, path, method, input.statusCode) !== null) {
			throw new ApplicationError(
				'RESOURCE_CONFLICT',
				'Response already exists for this operation status code.',
				{
					details: { path, method, statusCode: input.statusCode },
				},
			);
		}

		return this.writeResponse(
			document,
			path,
			method,
			input.statusCode,
			this.buildResponse(input),
		);
	}

	updateResponse(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		statusCode: string,
		input: ApiResponsePatchInput,
	): OpenApiJsonObject {
		const existing = this.readResponse(document, path, method, statusCode);
		if (existing === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Response was not found for this operation status code.',
				{
					details: { path, method, statusCode },
				},
			);
		}

		const response =
			input.rawResponse === undefined
				? this.patchResponse(existing, input)
				: this.ensureResponseDefaults(input.rawResponse);
		return this.writeResponse(document, path, method, statusCode, response);
	}

	deleteResponse(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		statusCode: string,
	): OpenApiJsonObject {
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);

		const responses = toMutableObject(operation.responses);
		if (!isJsonObject(responses[statusCode])) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Response was not found for this operation status code.',
				{
					details: { path, method, statusCode },
				},
			);
		}

		const nextResponses: MutableOpenApiJsonObject = { ...responses };
		delete nextResponses[statusCode];

		if (Object.keys(nextResponses).length === 0) {
			nextResponses['default'] = { description: 'Default response' };
		}

		return this.writeOperation(document, path, method, {
			...operation,
			responses: nextResponses,
		});
	}

	upsertContent(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		statusCode: string,
		input: ApiResponseContentWriteInput,
	): OpenApiJsonObject {
		this.assertValidMediaType(input.mediaType);
		const response = this.readResponse(document, path, method, statusCode);
		if (response === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Response was not found for this operation status code.',
				{
					details: { path, method, statusCode },
				},
			);
		}

		const content = toMutableObject(response.content);
		const mediaTypeObject = this.buildMediaTypeObject(input);
		const nextContent: MutableOpenApiJsonObject = {
			...content,
			[input.mediaType]: mediaTypeObject,
		};

		return this.writeResponse(document, path, method, statusCode, {
			...response,
			content: nextContent,
		});
	}

	deleteContent(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		statusCode: string,
		mediaType: string,
	): OpenApiJsonObject {
		this.assertValidMediaType(mediaType);
		const response = this.readResponse(document, path, method, statusCode);
		if (response === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Response was not found for this operation status code.',
				{
					details: { path, method, statusCode },
				},
			);
		}

		const content = toMutableObject(response.content);
		if (!isJsonObject(content[mediaType])) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Response content media type was not found.',
				{
					details: { path, method, statusCode, mediaType },
				},
			);
		}

		const nextContent: MutableOpenApiJsonObject = { ...content };
		delete nextContent[mediaType];
		const nextResponse: MutableOpenApiJsonObject = { ...response };
		if (Object.keys(nextContent).length === 0) {
			delete nextResponse.content;
		} else {
			nextResponse.content = nextContent;
		}

		return this.writeResponse(document, path, method, statusCode, nextResponse);
	}

	upsertExample(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		statusCode: string,
		input: ApiResponseExampleWriteInput,
	): OpenApiJsonObject {
		this.assertValidMediaType(input.mediaType);
		this.assertValidExampleName(input.name);
		const response = this.readResponse(document, path, method, statusCode);
		if (response === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Response was not found for this operation status code.',
				{
					details: { path, method, statusCode },
				},
			);
		}

		const content = toMutableObject(response.content);
		const mediaTypeObject = toMutableObject(content[input.mediaType]);
		const examples = toMutableObject(mediaTypeObject.examples);
		const nextExamples: MutableOpenApiJsonObject = {
			...examples,
			[input.name]: this.buildExample(input),
		};
		const nextMediaTypeObject: MutableOpenApiJsonObject = {
			...mediaTypeObject,
			examples: nextExamples,
		};
		const nextContent: MutableOpenApiJsonObject = {
			...content,
			[input.mediaType]: nextMediaTypeObject,
		};

		return this.writeResponse(document, path, method, statusCode, {
			...response,
			content: nextContent,
		});
	}

	deleteExample(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		statusCode: string,
		mediaType: string,
		name: string,
	): OpenApiJsonObject {
		const response = this.readResponse(document, path, method, statusCode);
		if (response === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Response was not found for this operation status code.',
				{
					details: { path, method, statusCode },
				},
			);
		}

		const content = toMutableObject(response.content);
		const mediaTypeObject = toMutableObject(content[mediaType]);
		const examples = toMutableObject(mediaTypeObject.examples);
		if (!Object.hasOwn(examples, name)) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Response example was not found.', {
				details: { path, method, statusCode, mediaType, name },
			});
		}

		const nextExamples: MutableOpenApiJsonObject = { ...examples };
		delete nextExamples[name];
		const nextMediaTypeObject: MutableOpenApiJsonObject = { ...mediaTypeObject };
		if (Object.keys(nextExamples).length === 0) {
			delete nextMediaTypeObject.examples;
		} else {
			nextMediaTypeObject.examples = nextExamples;
		}

		const nextContent: MutableOpenApiJsonObject = {
			...content,
			[mediaType]: nextMediaTypeObject,
		};
		return this.writeResponse(document, path, method, statusCode, {
			...response,
			content: nextContent,
		});
	}

	getExample(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		statusCode: string,
		mediaType: string,
		name: string,
	): ApiResponseExampleState | null {
		const response = this.readResponse(document, path, method, statusCode);
		if (response === null) return null;
		const content = readObject(response.content);
		const mediaTypeObject = readObject(content[mediaType]);
		const examples = readObject(mediaTypeObject.examples);
		const example = examples[name];
		return example === undefined
			? null
			: this.toExampleState(path, method, statusCode, mediaType, name, example);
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

	private readResponses(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
	): OpenApiJsonObject {
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);
		return readObject(operation.responses);
	}

	private readResponse(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		statusCode: string,
	): OpenApiJsonObject | null {
		const responses = this.readResponses(document, path, method);
		const response = responses[statusCode];
		return isJsonObject(response) ? response : null;
	}

	private writeOperation(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		operation: OpenApiJsonObject,
	): OpenApiJsonObject {
		const paths = toMutableObject(document.paths);
		const pathItem = toMutableObject(paths[path]);
		return {
			...document,
			paths: {
				...paths,
				[path]: {
					...pathItem,
					[method]: operation,
				},
			},
		};
	}

	private writeResponse(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		statusCode: string,
		response: OpenApiJsonObject,
	): OpenApiJsonObject {
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);
		const responses = toMutableObject(operation.responses);
		return this.writeOperation(document, path, method, {
			...operation,
			responses: {
				...responses,
				[statusCode]: response,
			},
		});
	}

	private buildResponse(input: ApiResponseWriteInput): OpenApiJsonObject {
		if (input.rawResponse !== undefined) return this.ensureResponseDefaults(input.rawResponse);
		return { description: normalizeDescription(input.description) };
	}

	private patchResponse(
		existing: OpenApiJsonObject,
		input: ApiResponsePatchInput,
	): OpenApiJsonObject {
		if (!Object.hasOwn(input, 'description')) return this.ensureResponseDefaults(existing);
		return { ...existing, description: normalizeDescription(input.description) };
	}

	private ensureResponseDefaults(response: OpenApiJsonObject): OpenApiJsonObject {
		if (typeof response.description === 'string' && response.description.trim().length > 0)
			return response;
		return { ...response, description: 'Response' };
	}

	private buildMediaTypeObject(input: ApiResponseContentWriteInput): OpenApiJsonObject {
		if (input.rawMediaType !== undefined) {
			return { ...input.rawMediaType };
		}

		const mediaTypeObject: MutableOpenApiJsonObject = {};
		if (input.schema !== undefined && input.schema !== null)
			mediaTypeObject.schema = input.schema;
		if (input.example !== undefined) mediaTypeObject.example = input.example;
		return mediaTypeObject;
	}

	private buildExample(input: ApiResponseExampleWriteInput): OpenApiJsonObject {
		if (input.rawExample !== undefined) return { ...input.rawExample };
		const example: MutableOpenApiJsonObject = {};
		applyNullableString(example, 'summary', input.summary);
		applyNullableString(example, 'description', input.description);
		applyNullableString(example, 'externalValue', input.externalValue);
		if (input.value !== undefined) example.value = input.value;
		if (!Object.hasOwn(example, 'value') && !Object.hasOwn(example, 'externalValue'))
			example.value = null;
		return example;
	}

	private toResponseState(
		path: string,
		method: ApiOperationMethod,
		statusCode: string,
		response: OpenApiJsonObject,
	): ApiResponseDetailState {
		const content = readObject(response.content);
		return {
			path,
			method,
			statusCode,
			description: typeof response.description === 'string' ? response.description : '',
			headerNames: Object.keys(readObject(response.headers)).sort(),
			linkNames: Object.keys(readObject(response.links)).sort(),
			mediaTypes: Object.keys(content).sort(),
			content: this.toContentStates(content),
			exampleCount: Object.values(content).reduce<number>((count, mediaTypeValue) => {
				const mediaTypeObject = readObject(mediaTypeValue);
				const namedExampleCount = Object.keys(readObject(mediaTypeObject.examples)).length;
				const inlineExampleCount = Object.hasOwn(mediaTypeObject, 'example') ? 1 : 0;
				return count + namedExampleCount + inlineExampleCount;
			}, 0),
			rawResponse: response,
		};
	}

	private toContentStates(content: OpenApiJsonObject): readonly ApiResponseContentState[] {
		return Object.entries(content)
			.filter((entry): entry is [string, OpenApiJsonObject] => isJsonObject(entry[1]))
			.map(([mediaType, mediaTypeObject]) => this.toContentState(mediaType, mediaTypeObject))
			.sort((left, right) => left.mediaType.localeCompare(right.mediaType));
	}

	private toContentState(
		mediaType: string,
		mediaTypeObject: OpenApiJsonObject,
	): ApiResponseContentState {
		const examples = readObject(mediaTypeObject.examples);
		const encoding = readObject(mediaTypeObject.encoding);
		return {
			mediaType,
			schema: isJsonObject(mediaTypeObject.schema) ? mediaTypeObject.schema : null,
			inlineExampleSet: Object.hasOwn(mediaTypeObject, 'example'),
			...(Object.hasOwn(mediaTypeObject, 'example')
				? { inlineExample: mediaTypeObject.example }
				: {}),
			namedExampleCount: Object.keys(examples).length,
			encodingNames: Object.keys(encoding).sort(),
			rawMediaType: mediaTypeObject,
		};
	}

	private toExampleState(
		path: string,
		method: ApiOperationMethod,
		statusCode: string,
		mediaType: string,
		name: string,
		exampleValue: OpenApiJsonValue,
	): ApiResponseExampleState {
		const exampleObject = readObject(exampleValue);
		return {
			path,
			method,
			statusCode,
			mediaType,
			name,
			summary: readOptionalString(exampleObject.summary),
			description: readOptionalString(exampleObject.description),
			value: Object.hasOwn(exampleObject, 'value') ? exampleObject.value : undefined,
			externalValue: readOptionalString(exampleObject.externalValue),
			rawExample: exampleObject,
		};
	}

	private toResponseObjectState(
		path: string,
		method: ApiOperationMethod,
		statusCode: string,
		kind: ApiResponseObjectKind,
		name: string,
		rawObject: OpenApiJsonObject,
	): ApiResponseObjectState {
		return {
			path,
			method,
			statusCode,
			kind,
			name,
			rawObject,
		};
	}

	private assertValidStatusCode(statusCode: string): void {
		if (!/^([1-5][0-9][0-9]|default)$/u.test(statusCode)) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Response status code must be HTTP status code or default.',
				{
					details: { statusCode },
				},
			);
		}
	}

	private assertValidMediaType(mediaType: string): void {
		if (!mediaType.includes('/') || mediaType.trim() !== mediaType) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Response media type must be a valid media type string.',
				{
					details: { mediaType },
				},
			);
		}
	}

	private assertValidObjectName(name: string, kind: ApiResponseObjectKind): void {
		if (name.trim().length === 0) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Response header or link name cannot be empty.',
				{ details: { kind } },
			);
		}
	}

	private assertValidExampleName(name: string): void {
		if (name.trim().length === 0) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Response example name cannot be empty.',
			);
		}
	}

	private throwOperationNotFound(path: string, method: ApiOperationMethod): never {
		throw new ApplicationError(
			'RESOURCE_NOT_FOUND',
			'Operation was not found for this path and method.',
			{
				details: { path, method },
			},
		);
	}
}

function isJsonObject(
	value: OpenApiJsonValue | MutableOpenApiJsonObject | undefined,
): value is OpenApiJsonObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readObject(value: OpenApiJsonValue | undefined): OpenApiJsonObject {
	return isJsonObject(value) ? value : {};
}

function toMutableObject(value: OpenApiJsonValue | undefined): MutableOpenApiJsonObject {
	return isJsonObject(value) ? { ...value } : {};
}

function normalizeDescription(value: string | null | undefined): string {
	const trimmed = value?.trim();
	return trimmed === undefined || trimmed.length === 0 ? 'Response' : trimmed;
}

function readOptionalString(value: OpenApiJsonValue | undefined): string | null {
	return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function applyNullableString(
	target: MutableOpenApiJsonObject,
	key: string,
	value: string | null | undefined,
): void {
	if (value === undefined || value === null) return;
	const trimmed = value.trim();
	if (trimmed.length > 0) target[key] = trimmed;
}
