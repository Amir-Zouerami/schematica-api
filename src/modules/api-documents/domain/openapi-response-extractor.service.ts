import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { openApiMethods } from '@/modules/openapi-core/domain/types/openapi-method.type';

import type { ApiOperationResponseGroupState } from './types/api-operation-response-group-state.interface';
import type { ApiOperationResponseState } from './types/api-operation-response-state.interface';
import type { ApiResponseExampleState } from './types/api-response-example-state.interface';
import type { ApiResponseMediaTypeState } from './types/api-response-media-type-state.interface';

const methodNames = new Set<string>(openApiMethods);

/**
 * Extracts operation response read models directly from normalized OpenAPI JSON. It keeps the
 * OpenAPI shape authoritative while presenting responses in the editor shape Schematica actually
 * needs: one status code with many named examples under each media type.
 */
export class OpenApiResponseExtractor {
	extract(document: OpenApiJsonObject): readonly ApiOperationResponseGroupState[] {
		const paths = this.asRecord(document.paths);
		if (paths === null) return [];

		const groups: ApiOperationResponseGroupState[] = [];

		for (const [path, pathItem] of Object.entries(paths)) {
			const pathItemRecord = this.asRecord(pathItem);
			if (pathItemRecord === null) continue;

			for (const [method, operation] of Object.entries(pathItemRecord)) {
				if (!methodNames.has(method.toLowerCase())) continue;

				const operationRecord = this.asRecord(operation);
				if (operationRecord === null) continue;

				groups.push({
					path,
					method: method.toUpperCase(),
					...this.optionalStringProperty(operationRecord, 'operationId', 'operationId'),
					...this.optionalStringProperty(operationRecord, 'summary', 'summary'),
					responses: this.extractResponses(operationRecord.responses),
				});
			}
		}

		return groups;
	}

	private extractResponses(value: unknown): readonly ApiOperationResponseState[] {
		const responses = this.asRecord(value);
		if (responses === null) return [];

		return Object.entries(responses).map(([statusCode, response]) => {
			const responseRecord = this.asRecord(response);

			return {
				statusCode,
				description: this.stringProperty(responseRecord, 'description'),
				headerNames: this.extractHeaderNames(responseRecord?.headers),
				mediaTypes: this.extractMediaTypes(responseRecord?.content),
			};
		});
	}

	private extractHeaderNames(value: unknown): readonly string[] {
		const headers = this.asRecord(value);
		return headers === null ? [] : Object.keys(headers);
	}

	private extractMediaTypes(value: unknown): readonly ApiResponseMediaTypeState[] {
		const content = this.asRecord(value);
		if (content === null) return [];

		return Object.entries(content).map(([mediaType, mediaTypeValue]) => {
			const mediaTypeRecord = this.asRecord(mediaTypeValue);

			return {
				mediaType,
				hasSchema: mediaTypeRecord?.schema !== undefined,
				examples: this.extractExamples(mediaTypeRecord),
			};
		});
	}

	private extractExamples(
		mediaTypeRecord: Record<string, unknown> | null,
	): readonly ApiResponseExampleState[] {
		if (mediaTypeRecord === null) return [];

		const namedExamples = this.asRecord(mediaTypeRecord.examples);
		if (namedExamples !== null) {
			return Object.entries(namedExamples).map(([name, example]) =>
				this.extractNamedExample(name, example),
			);
		}

		if (Object.hasOwn(mediaTypeRecord, 'example')) {
			return [{ name: 'default', value: mediaTypeRecord.example }];
		}

		return [];
	}

	private extractNamedExample(name: string, value: unknown): ApiResponseExampleState {
		const record = this.asRecord(value);

		if (record === null) {
			return { name, value };
		}

		return {
			name,
			...this.optionalStringProperty(record, 'summary', 'summary'),
			...this.optionalStringProperty(record, 'description', 'description'),
			...(Object.hasOwn(record, 'value') ? { value: record.value } : {}),
			...this.optionalStringProperty(record, 'externalValue', 'externalValue'),
		};
	}

	private stringProperty(
		record: Record<string, unknown> | null | undefined,
		key: string,
	): string {
		const value = record?.[key];
		return typeof value === 'string' ? value : '';
	}

	private optionalStringProperty<TProperty extends string>(
		record: Record<string, unknown>,
		key: string,
		property: TProperty,
	): { readonly [K in TProperty]?: string } {
		const value = record[key];
		return typeof value === 'string'
			? ({ [property]: value } as { readonly [K in TProperty]?: string })
			: {};
	}

	private asRecord(value: unknown): Record<string, unknown> | null {
		if (
			value === null ||
			value === undefined ||
			Array.isArray(value) ||
			typeof value !== 'object'
		) {
			return null;
		}

		return value as Record<string, unknown>;
	}
}
