import { Injectable } from '@nestjs/common';

import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import { ApplicationError } from '@/shared/application/application-error';

import type { ApiComponentExampleState } from './types/api-component-example-state.interface';
import type { ApiComponentExampleWriteInput } from './types/api-component-example-write.input';

type MutableOpenApiJsonObject = { [key: string]: OpenApiJsonValue };

const componentExampleNamePattern = /^[a-zA-Z0-9._-]+$/u;

/** Shape-preserving editor for reusable OpenAPI `components.examples` entries. */
@Injectable()
export class OpenApiComponentExampleEditor {
	listExamples(document: OpenApiJsonObject): readonly ApiComponentExampleState[] {
		return Object.entries(this.readExamples(document))
			.filter((entry): entry is [string, OpenApiJsonObject] => isJsonObject(entry[1]))
			.map(([name, example]) => this.toExampleState(name, example))
			.sort((left, right) => left.name.localeCompare(right.name));
	}

	getExample(document: OpenApiJsonObject, name: string): ApiComponentExampleState | null {
		this.assertValidExampleName(name);
		const example = this.readExamples(document)[name];
		return isJsonObject(example) ? this.toExampleState(name, example) : null;
	}

	upsertExample(
		document: OpenApiJsonObject,
		input: ApiComponentExampleWriteInput,
	): OpenApiJsonObject {
		this.assertValidExampleName(input.name);
		const components = toMutableObject(document.components);
		const examples = toMutableObject(components.examples);

		return {
			...document,
			components: {
				...components,
				examples: {
					...examples,
					[input.name]: this.buildExample(input),
				},
			},
		};
	}

	deleteExample(document: OpenApiJsonObject, name: string): OpenApiJsonObject {
		this.assertValidExampleName(name);
		const components = toMutableObject(document.components);
		const examples = toMutableObject(components.examples);
		if (!isJsonObject(examples[name])) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Component example was not found.', {
				details: { name },
			});
		}

		const nextExamples: MutableOpenApiJsonObject = { ...examples };
		delete nextExamples[name];
		const nextComponents: MutableOpenApiJsonObject = { ...components };
		if (Object.keys(nextExamples).length === 0) {
			delete nextComponents.examples;
		} else {
			nextComponents.examples = nextExamples;
		}

		return {
			...document,
			components: nextComponents,
		};
	}

	private readExamples(document: OpenApiJsonObject): OpenApiJsonObject {
		const components = readObject(document.components);
		return readObject(components.examples);
	}

	private buildExample(input: ApiComponentExampleWriteInput): OpenApiJsonObject {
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

	private toExampleState(name: string, example: OpenApiJsonObject): ApiComponentExampleState {
		return {
			name,
			summary: readOptionalString(example.summary),
			description: readOptionalString(example.description),
			value: Object.hasOwn(example, 'value') ? example.value : undefined,
			externalValue: readOptionalString(example.externalValue),
			rawExample: example,
		};
	}

	private assertValidExampleName(name: string): void {
		if (!componentExampleNamePattern.test(name)) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Component example name must use letters, numbers, dots, underscores, or hyphens.',
				{ details: { name } },
			);
		}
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
