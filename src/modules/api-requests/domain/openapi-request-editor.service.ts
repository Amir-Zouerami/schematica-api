import { Injectable } from '@nestjs/common';

import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import { ApplicationError } from '@/shared/application/application-error';

import type { ApiParameterContentState } from './types/api-parameter-content-state.interface';
import type { ApiParameterContentWriteInput } from './types/api-parameter-content-write.input';
import type { ApiParameterExampleState } from './types/api-parameter-example-state.interface';
import type { ApiParameterExampleWriteInput } from './types/api-parameter-example-write.input';
import type { ApiParameterLocation } from './types/api-parameter-location.type';
import type { ApiParameterState } from './types/api-parameter-state.interface';
import type { ApiParameterWriteInput } from './types/api-parameter-write.input';
import type { ApiRequestBodyState } from './types/api-request-body-state.interface';
import type { ApiRequestBodyWriteInput } from './types/api-request-body-write.input';
import type { ApiRequestContentState } from './types/api-request-content-state.interface';
import type { ApiRequestContentWriteInput } from './types/api-request-content-write.input';
import type { ApiRequestEncodingState } from './types/api-request-encoding-state.interface';
import type { ApiRequestEncodingWriteInput } from './types/api-request-encoding-write.input';
import type { ApiRequestExampleState } from './types/api-request-example-state.interface';
import type { ApiRequestExampleWriteInput } from './types/api-request-example-write.input';
import type { ApiRequestState } from './types/api-request-state.interface';

type MutableOpenApiJsonObject = { [key: string]: OpenApiJsonValue };

/**
 * Pure OpenAPI request-side editor. It centralizes requestBody, content, examples, and parameter
 * mutation rules so use-cases do not directly modify nested OpenAPI JSON or drop vendor extensions.
 */
@Injectable()
export class OpenApiRequestEditor {
	getRequest(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
	): ApiRequestState {
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);

		return this.toRequestState(path, method, operation);
	}

	upsertParameter(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		input: ApiParameterWriteInput,
	): OpenApiJsonObject {
		this.assertValidParameterIdentity(input.name, input.location);
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);

		const parameters = readArray(operation.parameters).filter((parameter) => {
			if (!isJsonObject(parameter)) return true;
			return parameter.name !== input.name || parameter.in !== input.location;
		});
		const nextParameter = this.buildParameter(input);

		return this.writeOperation(document, path, method, {
			...operation,
			parameters: [...parameters, nextParameter],
		});
	}

	deleteParameter(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		name: string,
		location: ApiParameterLocation,
	): OpenApiJsonObject {
		this.assertValidParameterIdentity(name, location);
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);

		const parameters = readArray(operation.parameters);
		let removed = false;
		const nextParameters = parameters.filter((parameter) => {
			if (!isJsonObject(parameter)) return true;
			const matches = parameter.name === name && parameter.in === location;
			if (matches) removed = true;
			return !matches;
		});

		if (!removed) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Operation parameter was not found.', {
				details: { path, method, name, location },
			});
		}

		const nextOperation: MutableOpenApiJsonObject = { ...operation };
		if (nextParameters.length === 0) {
			delete nextOperation.parameters;
		} else {
			nextOperation.parameters = nextParameters;
		}

		return this.writeOperation(document, path, method, nextOperation);
	}

	listParameterExamples(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		parameterName: string,
		location: ApiParameterLocation,
	): readonly ApiParameterExampleState[] {
		const parameter = this.requireParameter(document, path, method, parameterName, location);
		return Object.entries(readObject(parameter.examples))
			.filter((entry): entry is [string, OpenApiJsonObject] => isJsonObject(entry[1]))
			.map(([name, example]) =>
				this.toParameterExampleState(path, method, parameterName, location, name, example),
			)
			.sort((left, right) => left.name.localeCompare(right.name));
	}

	getParameterExample(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		parameterName: string,
		location: ApiParameterLocation,
		name: string,
	): ApiParameterExampleState | null {
		this.assertValidExampleName(name);
		const parameter = this.readParameter(document, path, method, parameterName, location);
		const example = readObject(parameter?.examples)[name];
		return isJsonObject(example)
			? this.toParameterExampleState(path, method, parameterName, location, name, example)
			: null;
	}

	upsertParameterExample(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		input: ApiParameterExampleWriteInput,
	): OpenApiJsonObject {
		this.assertValidParameterIdentity(input.parameterName, input.location);
		this.assertValidExampleName(input.name);
		const operation = this.requireOperation(document, path, method);
		const nextParameter = this.withUpdatedParameter(
			operation,
			input.parameterName,
			input.location,
			(parameter) => {
				const examples = toMutableObject(parameter.examples);
				return {
					...parameter,
					examples: {
						...examples,
						[input.name]: this.buildParameterExample(input),
					},
				};
			},
			path,
			method,
		);

		return this.writeOperation(document, path, method, nextParameter.operation);
	}

	deleteParameterExample(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		parameterName: string,
		location: ApiParameterLocation,
		name: string,
	): OpenApiJsonObject {
		this.assertValidParameterIdentity(parameterName, location);
		this.assertValidExampleName(name);
		const operation = this.requireOperation(document, path, method);
		const nextParameter = this.withUpdatedParameter(
			operation,
			parameterName,
			location,
			(parameter) => {
				const examples = toMutableObject(parameter.examples);
				if (!Object.hasOwn(examples, name)) {
					throw new ApplicationError(
						'RESOURCE_NOT_FOUND',
						'Operation parameter example was not found.',
						{ details: { path, method, parameterName, location, name } },
					);
				}
				const nextExamples: MutableOpenApiJsonObject = { ...examples };
				delete nextExamples[name];
				const nextParameterObject: MutableOpenApiJsonObject = { ...parameter };
				if (Object.keys(nextExamples).length === 0) delete nextParameterObject.examples;
				else nextParameterObject.examples = nextExamples;
				return nextParameterObject;
			},
			path,
			method,
		);

		return this.writeOperation(document, path, method, nextParameter.operation);
	}

	listParameterContent(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		parameterName: string,
		location: ApiParameterLocation,
	): readonly ApiParameterContentState[] {
		const parameter = this.requireParameter(document, path, method, parameterName, location);
		return Object.entries(readObject(parameter.content))
			.filter((entry): entry is [string, OpenApiJsonObject] => isJsonObject(entry[1]))
			.map(([mediaType, mediaTypeObject]) =>
				this.toParameterContentState(
					path,
					method,
					parameterName,
					location,
					mediaType,
					mediaTypeObject,
				),
			)
			.sort((left, right) => left.mediaType.localeCompare(right.mediaType));
	}

	getParameterContent(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		parameterName: string,
		location: ApiParameterLocation,
		mediaType: string,
	): ApiParameterContentState | null {
		this.assertValidMediaType(mediaType);
		const parameter = this.readParameter(document, path, method, parameterName, location);
		const mediaTypeObject = readObject(parameter?.content)[mediaType];
		return isJsonObject(mediaTypeObject)
			? this.toParameterContentState(
					path,
					method,
					parameterName,
					location,
					mediaType,
					mediaTypeObject,
				)
			: null;
	}

	upsertParameterContent(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		input: ApiParameterContentWriteInput,
	): OpenApiJsonObject {
		this.assertValidParameterIdentity(input.parameterName, input.location);
		this.assertValidMediaType(input.mediaType);
		const operation = this.requireOperation(document, path, method);
		const nextParameter = this.withUpdatedParameter(
			operation,
			input.parameterName,
			input.location,
			(parameter) => {
				const content = toMutableObject(parameter.content);
				return {
					...parameter,
					content: {
						...content,
						[input.mediaType]: this.buildParameterMediaTypeObject(input),
					},
				};
			},
			path,
			method,
		);

		return this.writeOperation(document, path, method, nextParameter.operation);
	}

	deleteParameterContent(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		parameterName: string,
		location: ApiParameterLocation,
		mediaType: string,
	): OpenApiJsonObject {
		this.assertValidParameterIdentity(parameterName, location);
		this.assertValidMediaType(mediaType);
		const operation = this.requireOperation(document, path, method);
		const nextParameter = this.withUpdatedParameter(
			operation,
			parameterName,
			location,
			(parameter) => {
				const content = toMutableObject(parameter.content);
				if (!isJsonObject(content[mediaType])) {
					throw new ApplicationError(
						'RESOURCE_NOT_FOUND',
						'Operation parameter content media type was not found.',
						{ details: { path, method, parameterName, location, mediaType } },
					);
				}
				const nextContent: MutableOpenApiJsonObject = { ...content };
				delete nextContent[mediaType];
				const nextParameterObject: MutableOpenApiJsonObject = { ...parameter };
				if (Object.keys(nextContent).length === 0) delete nextParameterObject.content;
				else nextParameterObject.content = nextContent;
				return nextParameterObject;
			},
			path,
			method,
		);

		return this.writeOperation(document, path, method, nextParameter.operation);
	}

	upsertRequestBody(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		input: ApiRequestBodyWriteInput,
	): OpenApiJsonObject {
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);

		return this.writeOperation(document, path, method, {
			...operation,
			requestBody: this.buildRequestBody(input),
		});
	}

	upsertRequestBodyContent(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		input: ApiRequestContentWriteInput,
	): OpenApiJsonObject {
		this.assertValidMediaType(input.mediaType);
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);

		const requestBody = toMutableObject(operation.requestBody);
		const content = toMutableObject(requestBody.content);
		const nextRequestBody: MutableOpenApiJsonObject = {
			...requestBody,
			content: {
				...content,
				[input.mediaType]: this.buildMediaTypeObject(input),
			},
		};

		return this.writeOperation(document, path, method, {
			...operation,
			requestBody: nextRequestBody,
		});
	}

	deleteRequestBodyContent(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		mediaType: string,
	): OpenApiJsonObject {
		this.assertValidMediaType(mediaType);
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);
		if (!isJsonObject(operation.requestBody)) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Operation request body was not found.',
				{
					details: { path, method },
				},
			);
		}

		const requestBody = toMutableObject(operation.requestBody);
		const content = toMutableObject(requestBody.content);
		if (!isJsonObject(content[mediaType])) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Request body content media type was not found.',
				{
					details: { path, method, mediaType },
				},
			);
		}

		const nextContent: MutableOpenApiJsonObject = { ...content };
		delete nextContent[mediaType];
		const nextOperation: MutableOpenApiJsonObject = { ...operation };
		if (Object.keys(nextContent).length === 0) {
			delete nextOperation.requestBody;
		} else {
			nextOperation.requestBody = { ...requestBody, content: nextContent };
		}

		return this.writeOperation(document, path, method, nextOperation);
	}

	listRequestBodyEncodings(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		mediaType: string,
	): readonly ApiRequestEncodingState[] {
		this.assertValidMediaType(mediaType);
		const mediaTypeObject = this.readRequestBodyMediaType(document, path, method, mediaType);
		return Object.entries(readObject(mediaTypeObject.encoding))
			.filter((entry): entry is [string, OpenApiJsonObject] => isJsonObject(entry[1]))
			.map(([propertyName, encoding]) =>
				this.toEncodingState(path, method, mediaType, propertyName, encoding),
			)
			.sort((left, right) => left.propertyName.localeCompare(right.propertyName));
	}

	getRequestBodyEncoding(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		mediaType: string,
		propertyName: string,
	): ApiRequestEncodingState | null {
		this.assertValidMediaType(mediaType);
		this.assertValidEncodingPropertyName(propertyName);
		const operation = this.readOperation(document, path, method);
		if (operation === null) return null;
		const requestBody = readObject(operation.requestBody);
		const content = readObject(requestBody.content);
		const mediaTypeObject = readObject(content[mediaType]);
		const encoding = readObject(mediaTypeObject.encoding)[propertyName];
		return isJsonObject(encoding)
			? this.toEncodingState(path, method, mediaType, propertyName, encoding)
			: null;
	}

	upsertRequestBodyEncoding(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		input: ApiRequestEncodingWriteInput,
	): OpenApiJsonObject {
		this.assertValidMediaType(input.mediaType);
		this.assertValidEncodingPropertyName(input.propertyName);
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);
		const requestBody = this.requireRequestBody(operation, path, method);
		const content = toMutableObject(requestBody.content);
		const mediaTypeObjectValue = content[input.mediaType];
		if (!isJsonObject(mediaTypeObjectValue)) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Request body content media type was not found.',
				{ details: { path, method, mediaType: input.mediaType } },
			);
		}

		const mediaTypeObject = toMutableObject(mediaTypeObjectValue);
		const encoding = toMutableObject(mediaTypeObject.encoding);
		const nextMediaTypeObject: MutableOpenApiJsonObject = {
			...mediaTypeObject,
			encoding: {
				...encoding,
				[input.propertyName]: { ...input.rawEncoding },
			},
		};

		return this.writeOperation(document, path, method, {
			...operation,
			requestBody: {
				...requestBody,
				content: {
					...content,
					[input.mediaType]: nextMediaTypeObject,
				},
			},
		});
	}

	deleteRequestBodyEncoding(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		mediaType: string,
		propertyName: string,
	): OpenApiJsonObject {
		this.assertValidMediaType(mediaType);
		this.assertValidEncodingPropertyName(propertyName);
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);
		const requestBody = this.requireRequestBody(operation, path, method);
		const content = toMutableObject(requestBody.content);
		const mediaTypeObjectValue = content[mediaType];
		if (!isJsonObject(mediaTypeObjectValue)) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Request body content media type was not found.',
				{ details: { path, method, mediaType } },
			);
		}

		const mediaTypeObject = toMutableObject(mediaTypeObjectValue);
		const encoding = toMutableObject(mediaTypeObject.encoding);
		if (!isJsonObject(encoding[propertyName])) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Request body encoding object was not found.',
				{ details: { path, method, mediaType, propertyName } },
			);
		}

		const nextEncoding: MutableOpenApiJsonObject = { ...encoding };
		delete nextEncoding[propertyName];
		const nextMediaTypeObject: MutableOpenApiJsonObject = { ...mediaTypeObject };
		if (Object.keys(nextEncoding).length === 0) {
			delete nextMediaTypeObject.encoding;
		} else {
			nextMediaTypeObject.encoding = nextEncoding;
		}

		return this.writeOperation(document, path, method, {
			...operation,
			requestBody: {
				...requestBody,
				content: {
					...content,
					[mediaType]: nextMediaTypeObject,
				},
			},
		});
	}

	upsertRequestBodyExample(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		input: ApiRequestExampleWriteInput,
	): OpenApiJsonObject {
		this.assertValidMediaType(input.mediaType);
		this.assertValidExampleName(input.name);
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);
		if (!isJsonObject(operation.requestBody)) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Operation request body was not found.',
				{
					details: { path, method },
				},
			);
		}

		const requestBody = toMutableObject(operation.requestBody);
		const content = toMutableObject(requestBody.content);
		const mediaTypeObject = content[input.mediaType];
		if (!isJsonObject(mediaTypeObject)) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Request body content media type was not found.',
				{
					details: { path, method, mediaType: input.mediaType },
				},
			);
		}

		const examples = toMutableObject(mediaTypeObject.examples);
		const nextMediaTypeObject: MutableOpenApiJsonObject = {
			...mediaTypeObject,
			examples: {
				...examples,
				[input.name]: this.buildExample(input),
			},
		};

		return this.writeOperation(document, path, method, {
			...operation,
			requestBody: {
				...requestBody,
				content: {
					...content,
					[input.mediaType]: nextMediaTypeObject,
				},
			},
		});
	}

	deleteRequestBodyExample(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		mediaType: string,
		name: string,
	): OpenApiJsonObject {
		this.assertValidMediaType(mediaType);
		this.assertValidExampleName(name);
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);
		if (!isJsonObject(operation.requestBody)) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Operation request body was not found.',
				{
					details: { path, method },
				},
			);
		}

		const requestBody = toMutableObject(operation.requestBody);
		const content = toMutableObject(requestBody.content);
		const mediaTypeObject = toMutableObject(content[mediaType]);
		const examples = toMutableObject(mediaTypeObject.examples);
		if (!Object.hasOwn(examples, name)) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Request body example was not found.',
				{
					details: { path, method, mediaType, name },
				},
			);
		}

		const nextExamples: MutableOpenApiJsonObject = { ...examples };
		delete nextExamples[name];
		const nextMediaTypeObject: MutableOpenApiJsonObject = { ...mediaTypeObject };
		if (Object.keys(nextExamples).length === 0) {
			delete nextMediaTypeObject.examples;
		} else {
			nextMediaTypeObject.examples = nextExamples;
		}

		return this.writeOperation(document, path, method, {
			...operation,
			requestBody: {
				...requestBody,
				content: {
					...content,
					[mediaType]: nextMediaTypeObject,
				},
			},
		});
	}

	getRequestBodyExample(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		mediaType: string,
		name: string,
	): ApiRequestExampleState | null {
		const operation = this.readOperation(document, path, method);
		if (operation === null) return null;
		const requestBody = readObject(operation.requestBody);
		const content = readObject(requestBody.content);
		const mediaTypeObject = readObject(content[mediaType]);
		const examples = readObject(mediaTypeObject.examples);
		const example = examples[name];
		return example === undefined
			? null
			: this.toExampleState(path, method, mediaType, name, example);
	}

	deleteRequestBody(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
	): OpenApiJsonObject {
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);
		if (!isJsonObject(operation.requestBody)) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Operation request body was not found.',
				{
					details: { path, method },
				},
			);
		}

		const nextOperation: MutableOpenApiJsonObject = { ...operation };
		delete nextOperation.requestBody;
		return this.writeOperation(document, path, method, nextOperation);
	}

	private requireOperation(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
	): OpenApiJsonObject {
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);
		return operation;
	}

	private readParameter(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		parameterName: string,
		location: ApiParameterLocation,
	): OpenApiJsonObject | null {
		this.assertValidParameterIdentity(parameterName, location);
		const operation = this.readOperation(document, path, method);
		if (operation === null) return null;
		return this.findParameter(operation, parameterName, location);
	}

	private requireParameter(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		parameterName: string,
		location: ApiParameterLocation,
	): OpenApiJsonObject {
		const operation = this.requireOperation(document, path, method);
		const parameter = this.findParameter(operation, parameterName, location);
		if (parameter !== null) return parameter;
		throw new ApplicationError('RESOURCE_NOT_FOUND', 'Operation parameter was not found.', {
			details: { path, method, parameterName, location },
		});
	}

	private findParameter(
		operation: OpenApiJsonObject,
		parameterName: string,
		location: ApiParameterLocation,
	): OpenApiJsonObject | null {
		const parameter = readArray(operation.parameters).find(
			(value) => isJsonObject(value) && value.name === parameterName && value.in === location,
		);
		return isJsonObject(parameter) ? parameter : null;
	}

	private withUpdatedParameter(
		operation: OpenApiJsonObject,
		parameterName: string,
		location: ApiParameterLocation,
		update: (parameter: OpenApiJsonObject) => OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
	): { readonly operation: OpenApiJsonObject } {
		let replaced = false;
		const parameters = readArray(operation.parameters).map((parameter) => {
			if (!isJsonObject(parameter)) return parameter;
			if (parameter.name !== parameterName || parameter.in !== location) return parameter;
			replaced = true;
			return update(parameter);
		});
		if (!replaced) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Operation parameter was not found.', {
				details: { path, method, parameterName, location },
			});
		}
		return { operation: { ...operation, parameters } };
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

	private readRequestBodyMediaType(
		document: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
		mediaType: string,
	): OpenApiJsonObject {
		const operation = this.readOperation(document, path, method);
		if (operation === null) this.throwOperationNotFound(path, method);
		const requestBody = this.requireRequestBody(operation, path, method);
		const content = readObject(requestBody.content);
		const mediaTypeObject = content[mediaType];
		if (!isJsonObject(mediaTypeObject)) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Request body content media type was not found.',
				{ details: { path, method, mediaType } },
			);
		}
		return mediaTypeObject;
	}

	private requireRequestBody(
		operation: OpenApiJsonObject,
		path: string,
		method: ApiOperationMethod,
	): OpenApiJsonObject {
		if (isJsonObject(operation.requestBody)) return operation.requestBody;
		throw new ApplicationError('RESOURCE_NOT_FOUND', 'Operation request body was not found.', {
			details: { path, method },
		});
	}

	private buildParameter(input: ApiParameterWriteInput): OpenApiJsonObject {
		if (input.rawParameter !== undefined) {
			const raw = this.ensureParameterIdentity(
				input.rawParameter,
				input.name,
				input.location,
			);
			return this.ensureParameterRequired(raw, input.location);
		}

		const parameter: MutableOpenApiJsonObject = {
			name: input.name,
			in: input.location,
		};

		const required = input.location === 'path' ? true : input.required;
		if (required !== undefined && required !== null) parameter.required = required;
		applyNullableString(parameter, 'description', input.description);
		if (input.schema !== undefined) parameter.schema = input.schema;

		return this.ensureParameterRequired(parameter, input.location);
	}

	private ensureParameterIdentity(
		parameter: OpenApiJsonObject,
		name: string,
		location: ApiParameterLocation,
	): OpenApiJsonObject {
		const nextParameter: MutableOpenApiJsonObject = { ...parameter, name, in: location };
		return nextParameter;
	}

	private ensureParameterRequired(
		parameter: OpenApiJsonObject,
		location: ApiParameterLocation,
	): OpenApiJsonObject {
		if (location !== 'path') return parameter;
		return { ...parameter, required: true };
	}

	private buildParameterExample(input: ApiParameterExampleWriteInput): OpenApiJsonObject {
		if (input.rawExample !== undefined) return { ...input.rawExample };
		const example: MutableOpenApiJsonObject = {};
		applyNullableString(example, 'summary', input.summary);
		applyNullableString(example, 'description', input.description);
		applyNullableString(example, 'externalValue', input.externalValue);
		if (input.value !== undefined) example.value = input.value;
		if (!Object.hasOwn(example, 'value') && !Object.hasOwn(example, 'externalValue')) {
			example.value = null;
		}
		return example;
	}

	private buildParameterMediaTypeObject(input: ApiParameterContentWriteInput): OpenApiJsonObject {
		if (input.rawMediaType !== undefined) return { ...input.rawMediaType };
		const mediaTypeObject: MutableOpenApiJsonObject = {};
		if (input.schema !== undefined && input.schema !== null)
			mediaTypeObject.schema = input.schema;
		if (input.example !== undefined) mediaTypeObject.example = input.example;
		return mediaTypeObject;
	}

	private buildRequestBody(input: ApiRequestBodyWriteInput): OpenApiJsonObject {
		if (input.rawRequestBody !== undefined)
			return this.ensureRequestBodyContent(input.rawRequestBody);

		const mediaType = normalizeMediaType(input.mediaType);
		const requestBody: MutableOpenApiJsonObject = {
			content: {
				[mediaType]: this.buildMediaTypeObject({
					mediaType,
					...(input.schema !== undefined ? { schema: input.schema } : {}),
					...(input.example !== undefined ? { example: input.example } : {}),
				}),
			},
		};

		if (input.required !== undefined && input.required !== null)
			requestBody.required = input.required;
		applyNullableString(requestBody, 'description', input.description);
		return requestBody;
	}

	private buildMediaTypeObject(input: ApiRequestContentWriteInput): OpenApiJsonObject {
		if (input.rawMediaType !== undefined) return { ...input.rawMediaType };

		const mediaTypeObject: MutableOpenApiJsonObject = {};
		if (input.schema !== undefined && input.schema !== null)
			mediaTypeObject.schema = input.schema;
		if (input.example !== undefined) mediaTypeObject.example = input.example;
		return mediaTypeObject;
	}

	private buildExample(input: ApiRequestExampleWriteInput): OpenApiJsonObject {
		if (input.rawExample !== undefined) return { ...input.rawExample };
		const example: MutableOpenApiJsonObject = {};
		applyNullableString(example, 'summary', input.summary);
		applyNullableString(example, 'description', input.description);
		applyNullableString(example, 'externalValue', input.externalValue);
		if (input.value !== undefined) example.value = input.value;
		if (!Object.hasOwn(example, 'value') && !Object.hasOwn(example, 'externalValue')) {
			example.value = null;
		}
		return example;
	}

	private ensureRequestBodyContent(requestBody: OpenApiJsonObject): OpenApiJsonObject {
		if (isJsonObject(requestBody.content) && Object.keys(requestBody.content).length > 0)
			return requestBody;
		return { ...requestBody, content: { 'application/json': {} } };
	}

	private toRequestState(
		path: string,
		method: ApiOperationMethod,
		operation: OpenApiJsonObject,
	): ApiRequestState {
		const parameters = readArray(operation.parameters)
			.filter(isJsonObject)
			.map((parameter) => this.toParameterState(parameter))
			.filter((parameter): parameter is ApiParameterState => parameter !== null)
			.sort((left, right) =>
				`${left.location}:${left.name}`.localeCompare(`${right.location}:${right.name}`),
			);

		return {
			path,
			method,
			parameters,
			requestBody: this.toRequestBodyState(operation.requestBody),
		};
	}

	private toParameterState(parameter: OpenApiJsonObject): ApiParameterState | null {
		if (typeof parameter.name !== 'string' || typeof parameter.in !== 'string') return null;
		if (!isParameterLocation(parameter.in)) return null;

		const examples = readObject(parameter.examples);
		const content = readObject(parameter.content);

		return {
			name: parameter.name,
			location: parameter.in,
			required: parameter.in === 'path' || parameter.required === true,
			description: readOptionalString(parameter.description),
			schema: isJsonObject(parameter.schema) ? parameter.schema : null,
			exampleNames: Object.keys(examples).sort(),
			contentMediaTypes: Object.keys(content).sort(),
			rawParameter: parameter,
		};
	}

	private toParameterExampleState(
		path: string,
		method: ApiOperationMethod,
		parameterName: string,
		location: ApiParameterLocation,
		name: string,
		example: OpenApiJsonObject,
	): ApiParameterExampleState {
		return {
			path,
			method,
			parameterName,
			location,
			name,
			summary: readOptionalString(example.summary),
			description: readOptionalString(example.description),
			...(Object.hasOwn(example, 'value') ? { value: example.value } : {}),
			externalValue: readOptionalString(example.externalValue),
			rawExample: example,
		};
	}

	private toParameterContentState(
		path: string,
		method: ApiOperationMethod,
		parameterName: string,
		location: ApiParameterLocation,
		mediaType: string,
		mediaTypeObject: OpenApiJsonObject,
	): ApiParameterContentState {
		const examples = readObject(mediaTypeObject.examples);
		return {
			path,
			method,
			parameterName,
			location,
			mediaType,
			schema: isJsonObject(mediaTypeObject.schema) ? mediaTypeObject.schema : null,
			inlineExampleSet: Object.hasOwn(mediaTypeObject, 'example'),
			...(Object.hasOwn(mediaTypeObject, 'example')
				? { inlineExample: mediaTypeObject.example }
				: {}),
			namedExampleCount: Object.keys(examples).length,
			rawMediaType: mediaTypeObject,
		};
	}

	private toRequestBodyState(value: OpenApiJsonValue | undefined): ApiRequestBodyState | null {
		if (!isJsonObject(value)) return null;
		const content = readObject(value.content);
		return {
			required: value.required === true,
			description: readOptionalString(value.description),
			contentMediaTypes: Object.keys(content).sort(),
			content: this.toContentStates(content),
			rawRequestBody: value,
		};
	}

	private toContentStates(content: OpenApiJsonObject): readonly ApiRequestContentState[] {
		return Object.entries(content)
			.filter((entry): entry is [string, OpenApiJsonObject] => isJsonObject(entry[1]))
			.map(([mediaType, mediaTypeObject]) => this.toContentState(mediaType, mediaTypeObject))
			.sort((left, right) => left.mediaType.localeCompare(right.mediaType));
	}

	private toContentState(
		mediaType: string,
		mediaTypeObject: OpenApiJsonObject,
	): ApiRequestContentState {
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
		mediaType: string,
		name: string,
		exampleValue: OpenApiJsonValue,
	): ApiRequestExampleState {
		const exampleObject = readObject(exampleValue);
		return {
			path,
			method,
			mediaType,
			name,
			summary: readOptionalString(exampleObject.summary),
			description: readOptionalString(exampleObject.description),
			value: Object.hasOwn(exampleObject, 'value') ? exampleObject.value : undefined,
			externalValue: readOptionalString(exampleObject.externalValue),
			rawExample: exampleObject,
		};
	}

	private toEncodingState(
		path: string,
		method: ApiOperationMethod,
		mediaType: string,
		propertyName: string,
		encoding: OpenApiJsonObject,
	): ApiRequestEncodingState {
		return {
			path,
			method,
			mediaType,
			propertyName,
			contentType: readOptionalString(encoding.contentType),
			headerNames: Object.keys(readObject(encoding.headers)).sort(),
			style: readOptionalString(encoding.style),
			explode: typeof encoding.explode === 'boolean' ? encoding.explode : null,
			allowReserved:
				typeof encoding.allowReserved === 'boolean' ? encoding.allowReserved : null,
			rawEncoding: encoding,
		};
	}

	private assertValidParameterIdentity(name: string, location: ApiParameterLocation): void {
		if (name.trim().length === 0) {
			throw new ApplicationError('VALIDATION_FAILED', 'Parameter name cannot be empty.');
		}
		if (location === 'path' && name.includes('/')) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Path parameter name cannot contain a slash.',
				{
					details: { name, location },
				},
			);
		}
	}

	private assertValidMediaType(mediaType: string): void {
		if (!mediaType.includes('/') || mediaType.trim() !== mediaType) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Request body media type must be a valid media type string.',
				{ details: { mediaType } },
			);
		}
	}

	private assertValidExampleName(name: string): void {
		if (name.trim().length === 0) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Request body example name cannot be empty.',
			);
		}
	}

	private assertValidEncodingPropertyName(propertyName: string): void {
		if (propertyName.trim().length === 0) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Request body encoding property name cannot be empty.',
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

function readArray(value: OpenApiJsonValue | undefined): readonly OpenApiJsonValue[] {
	return Array.isArray(value) ? value : [];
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

function isParameterLocation(value: string): value is ApiParameterLocation {
	return value === 'query' || value === 'header' || value === 'path' || value === 'cookie';
}

function normalizeMediaType(value: string | null | undefined): string {
	const trimmed = value?.trim();
	if (trimmed === undefined || trimmed.length === 0) return 'application/json';
	if (!trimmed.includes('/')) {
		throw new ApplicationError(
			'VALIDATION_FAILED',
			'Request body media type must be a valid media type string.',
			{
				details: { mediaType: value },
			},
		);
	}
	return trimmed;
}
