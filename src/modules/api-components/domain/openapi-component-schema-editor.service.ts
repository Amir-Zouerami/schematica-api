import { Injectable } from '@nestjs/common';

import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import { ApplicationError } from '@/shared/application/application-error';

import type { ApiComponentSchemaPropertyState } from './types/api-component-schema-property-state.interface';
import type { ApiComponentSchemaPropertyWriteInput } from './types/api-component-schema-property-write.input';
import type { ApiComponentSchemaState } from './types/api-component-schema-state.interface';
import type { ApiComponentSchemaWriteInput } from './types/api-component-schema-write.input';

type MutableOpenApiJsonObject = { [key: string]: OpenApiJsonValue };

const componentSchemaNamePattern = /^[a-zA-Z0-9._-]+$/u;

/**
 * Pure editor for reusable OpenAPI component schemas. It owns the shape-preserving mutation rules for
 * `components.schemas` so use-cases never manipulate deeply nested OpenAPI JSON directly.
 */
@Injectable()
export class OpenApiComponentSchemaEditor {
	listSchemas(document: OpenApiJsonObject): readonly ApiComponentSchemaState[] {
		const schemas = this.readSchemas(document);
		return Object.entries(schemas)
			.filter((entry): entry is [string, OpenApiJsonObject] => isJsonObject(entry[1]))
			.map(([name, schema]) => this.toSchemaState(name, schema))
			.sort((left, right) => left.name.localeCompare(right.name));
	}

	getSchema(document: OpenApiJsonObject, name: string): ApiComponentSchemaState | null {
		this.assertValidSchemaName(name);
		const schema = this.readSchemas(document)[name];
		return isJsonObject(schema) ? this.toSchemaState(name, schema) : null;
	}

	upsertSchema(
		document: OpenApiJsonObject,
		input: ApiComponentSchemaWriteInput,
	): OpenApiJsonObject {
		this.assertValidSchemaName(input.name);
		const schema = this.buildSchema(input);
		const components = toMutableObject(document.components);
		const schemas = toMutableObject(components.schemas);

		return {
			...document,
			components: {
				...components,
				schemas: {
					...schemas,
					[input.name]: schema,
				},
			},
		};
	}

	upsertProperty(
		document: OpenApiJsonObject,
		input: ApiComponentSchemaPropertyWriteInput,
	): OpenApiJsonObject {
		this.assertValidSchemaName(input.schemaName);
		this.assertValidPropertyName(input.propertyName);
		const components = toMutableObject(document.components);
		const schemas = toMutableObject(components.schemas);
		const schema = toMutableObject(schemas[input.schemaName]);
		if (!isJsonObject(schemas[input.schemaName])) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Component schema was not found.', {
				details: { name: input.schemaName },
			});
		}

		const properties = toMutableObject(schema.properties);
		const nextSchema: MutableOpenApiJsonObject = {
			...schema,
			properties: {
				...properties,
				[input.propertyName]: input.rawSchema,
			},
		};
		if (!isPresentString(nextSchema.type)) nextSchema.type = 'object';
		this.applyRequiredProperty(nextSchema, input.propertyName, input.required);

		return {
			...document,
			components: {
				...components,
				schemas: {
					...schemas,
					[input.schemaName]: nextSchema,
				},
			},
		};
	}

	deleteProperty(
		document: OpenApiJsonObject,
		schemaName: string,
		propertyName: string,
	): OpenApiJsonObject {
		this.assertValidSchemaName(schemaName);
		this.assertValidPropertyName(propertyName);
		const components = toMutableObject(document.components);
		const schemas = toMutableObject(components.schemas);
		const schema = toMutableObject(schemas[schemaName]);
		if (!isJsonObject(schemas[schemaName])) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Component schema was not found.', {
				details: { name: schemaName },
			});
		}

		const properties = toMutableObject(schema.properties);
		if (!isJsonObject(properties[propertyName])) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Component schema property was not found.',
				{
					details: { schemaName, propertyName },
				},
			);
		}

		const nextProperties: MutableOpenApiJsonObject = { ...properties };
		delete nextProperties[propertyName];
		const nextSchema: MutableOpenApiJsonObject = { ...schema };
		if (Object.keys(nextProperties).length === 0) {
			delete nextSchema.properties;
		} else {
			nextSchema.properties = nextProperties;
		}
		this.applyRequiredProperty(nextSchema, propertyName, false);

		return {
			...document,
			components: {
				...components,
				schemas: {
					...schemas,
					[schemaName]: nextSchema,
				},
			},
		};
	}

	deleteSchema(document: OpenApiJsonObject, name: string): OpenApiJsonObject {
		this.assertValidSchemaName(name);
		const components = toMutableObject(document.components);
		const schemas = toMutableObject(components.schemas);

		if (!isJsonObject(schemas[name])) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Component schema was not found.', {
				details: { name },
			});
		}

		const nextSchemas: MutableOpenApiJsonObject = { ...schemas };
		delete nextSchemas[name];

		const nextComponents: MutableOpenApiJsonObject = { ...components };
		if (Object.keys(nextSchemas).length === 0) {
			delete nextComponents.schemas;
		} else {
			nextComponents.schemas = nextSchemas;
		}

		return {
			...document,
			components: nextComponents,
		};
	}

	private readSchemas(document: OpenApiJsonObject): OpenApiJsonObject {
		const components = readObject(document.components);
		return readObject(components.schemas);
	}

	private buildSchema(input: ApiComponentSchemaWriteInput): OpenApiJsonObject {
		if (input.rawSchema !== undefined) return input.rawSchema;

		const schema: MutableOpenApiJsonObject = {};
		applyNullableString(schema, 'type', input.type);
		applyNullableString(schema, 'title', input.title);
		applyNullableString(schema, 'description', input.description);
		if (input.properties !== undefined) schema.properties = input.properties;
		if (input.requiredPropertyNames !== undefined && input.requiredPropertyNames !== null) {
			schema.required = input.requiredPropertyNames
				.map((propertyName) => propertyName.trim())
				.filter(Boolean);
		}

		if (Object.keys(schema).length === 0) {
			return { type: 'object' };
		}

		return schema;
	}

	private toSchemaState(name: string, schema: OpenApiJsonObject): ApiComponentSchemaState {
		const properties = readObject(schema.properties);
		const required = Array.isArray(schema.required)
			? schema.required.filter(
					(propertyName): propertyName is string => typeof propertyName === 'string',
				)
			: [];

		return {
			name,
			type: readOptionalString(schema.type),
			title: readOptionalString(schema.title),
			description: readOptionalString(schema.description),
			propertyNames: Object.keys(properties).sort(),
			requiredPropertyNames: [...required].sort(),
			properties: this.toPropertyStates(properties, required),
			rawSchema: schema,
		};
	}

	private toPropertyStates(
		properties: OpenApiJsonObject,
		required: readonly string[],
	): readonly ApiComponentSchemaPropertyState[] {
		const requiredNames = new Set(required);
		return Object.entries(properties)
			.filter((entry): entry is [string, OpenApiJsonObject] => isJsonObject(entry[1]))
			.map(([name, schema]) => ({
				name,
				type: readOptionalString(schema.type),
				description: readOptionalString(schema.description),
				required: requiredNames.has(name),
				rawSchema: schema,
			}))
			.sort((left, right) => left.name.localeCompare(right.name));
	}

	private applyRequiredProperty(
		schema: MutableOpenApiJsonObject,
		propertyName: string,
		required: boolean | null | undefined,
	): void {
		if (required === undefined || required === null) return;
		const currentRequired = Array.isArray(schema.required)
			? schema.required.filter((item): item is string => typeof item === 'string')
			: [];
		const nextRequired = required
			? [...new Set([...currentRequired, propertyName])]
			: currentRequired.filter((item) => item !== propertyName);

		if (nextRequired.length === 0) {
			delete schema.required;
			return;
		}

		schema.required = nextRequired.sort();
	}

	private assertValidSchemaName(name: string): void {
		if (name.trim().length === 0) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Component schema name cannot be empty.',
			);
		}

		if (!componentSchemaNamePattern.test(name)) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Component schema name must match the OpenAPI component key pattern.',
				{
					details: { name, expectedPattern: componentSchemaNamePattern.source },
				},
			);
		}
	}

	private assertValidPropertyName(name: string): void {
		if (name.trim().length === 0) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Component schema property name cannot be empty.',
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

function isPresentString(value: OpenApiJsonValue | undefined): boolean {
	return typeof value === 'string' && value.trim().length > 0;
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
