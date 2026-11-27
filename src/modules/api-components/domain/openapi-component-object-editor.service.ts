import { Injectable } from '@nestjs/common';

import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import { ApplicationError } from '@/shared/application/application-error';

import type {
	ApiComponentObjectKind,
	ApiComponentObjectKindDefinition,
} from './types/api-component-object-kind.type';
import type { ApiComponentObjectState } from './types/api-component-object-state.interface';
import type { ApiComponentObjectWriteInput } from './types/api-component-object-write.input';

type MutableOpenApiJsonObject = { [key: string]: OpenApiJsonValue };

const componentObjectNamePattern = /^[a-zA-Z0-9._-]+$/u;

const kindDefinitions: Readonly<Record<ApiComponentObjectKind, ApiComponentObjectKindDefinition>> =
	{
		parameters: { kind: 'parameters', sectionKey: 'parameters', label: 'component parameter' },
		headers: { kind: 'headers', sectionKey: 'headers', label: 'component header' },
		'request-bodies': {
			kind: 'request-bodies',
			sectionKey: 'requestBodies',
			label: 'component request body',
		},
		responses: { kind: 'responses', sectionKey: 'responses', label: 'component response' },
		links: { kind: 'links', sectionKey: 'links', label: 'component link' },
		callbacks: { kind: 'callbacks', sectionKey: 'callbacks', label: 'component callback' },
		'path-items': { kind: 'path-items', sectionKey: 'pathItems', label: 'component path item' },
	};

/** Shape-preserving editor for reusable OpenAPI components beyond schemas/examples/security. */
@Injectable()
export class OpenApiComponentObjectEditor {
	listComponentObjects(
		document: OpenApiJsonObject,
		kind: ApiComponentObjectKind,
	): readonly ApiComponentObjectState[] {
		const definition = this.getKindDefinition(kind);
		return Object.entries(this.readSection(document, definition))
			.filter((entry): entry is [string, OpenApiJsonObject] => isJsonObject(entry[1]))
			.map(([name, component]) => this.toComponentState(definition, name, component))
			.sort((left, right) => left.name.localeCompare(right.name));
	}

	getComponentObject(
		document: OpenApiJsonObject,
		kind: ApiComponentObjectKind,
		name: string,
	): ApiComponentObjectState | null {
		const definition = this.getKindDefinition(kind);
		this.assertValidComponentObjectName(name, definition.label);
		const component = this.readSection(document, definition)[name];
		return isJsonObject(component) ? this.toComponentState(definition, name, component) : null;
	}

	upsertComponentObject(
		document: OpenApiJsonObject,
		input: ApiComponentObjectWriteInput,
	): OpenApiJsonObject {
		const definition = this.getKindDefinition(input.kind);
		this.assertValidComponentObjectName(input.name, definition.label);
		const components = toMutableObject(document.components);
		const section = toMutableObject(components[definition.sectionKey]);

		return {
			...document,
			components: {
				...components,
				[definition.sectionKey]: {
					...section,
					[input.name]: { ...input.rawComponent },
				},
			},
		};
	}

	deleteComponentObject(
		document: OpenApiJsonObject,
		kind: ApiComponentObjectKind,
		name: string,
	): OpenApiJsonObject {
		const definition = this.getKindDefinition(kind);
		this.assertValidComponentObjectName(name, definition.label);
		const components = toMutableObject(document.components);
		const section = toMutableObject(components[definition.sectionKey]);
		if (!isJsonObject(section[name])) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Reusable component object was not found.',
				{
					details: { kind, name },
				},
			);
		}

		const nextSection: MutableOpenApiJsonObject = { ...section };
		delete nextSection[name];
		const nextComponents: MutableOpenApiJsonObject = { ...components };
		if (Object.keys(nextSection).length === 0) {
			delete nextComponents[definition.sectionKey];
		} else {
			nextComponents[definition.sectionKey] = nextSection;
		}

		return {
			...document,
			components: nextComponents,
		};
	}

	getKindDefinition(kind: ApiComponentObjectKind): ApiComponentObjectKindDefinition {
		const definition = kindDefinitions[kind];
		if (definition === undefined) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Unsupported reusable component object kind.',
				{
					details: { kind },
				},
			);
		}
		return definition;
	}

	private readSection(
		document: OpenApiJsonObject,
		definition: ApiComponentObjectKindDefinition,
	): OpenApiJsonObject {
		const components = readObject(document.components);
		return readObject(components[definition.sectionKey]);
	}

	private toComponentState(
		definition: ApiComponentObjectKindDefinition,
		name: string,
		component: OpenApiJsonObject,
	): ApiComponentObjectState {
		return {
			kind: definition.kind,
			sectionKey: definition.sectionKey,
			name,
			description: readOptionalString(component.description),
			required: typeof component.required === 'boolean' ? component.required : null,
			rawComponent: component,
		};
	}

	private assertValidComponentObjectName(name: string, label: string): void {
		if (name.trim().length === 0) {
			throw new ApplicationError('VALIDATION_FAILED', `${label} name cannot be empty.`);
		}

		if (!componentObjectNamePattern.test(name)) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				`${label} name must match the OpenAPI component key pattern.`,
				{ details: { name, expectedPattern: componentObjectNamePattern.source } },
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
