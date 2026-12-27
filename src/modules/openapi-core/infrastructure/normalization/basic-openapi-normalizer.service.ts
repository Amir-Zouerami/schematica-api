import { Injectable } from '@nestjs/common';

import type { OpenApiNormalizer } from '@/modules/openapi-core/application/types/openapi-normalizer.interface';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

type MutableOpenApiJsonObject = Record<string, OpenApiJsonValue>;

/**
 * Minimal normalizer for safe defaults only. It preserves unknown fields and vendor extensions so
 * early imports can round-trip documents even before the editor supports every OpenAPI feature.
 */
@Injectable()
export class BasicOpenApiNormalizerService implements OpenApiNormalizer {
	normalize(document: OpenApiJsonObject): OpenApiJsonObject {
		const cloned = cloneJsonObject(document);

		if (!isJsonObject(cloned.info)) {
			cloned.info = {};
		}

		if (!isJsonObject(cloned.paths)) {
			cloned.paths = {};
		}

		// QUERY is an OpenAPI 3.2 operation. A document that has one, whether a file said so or an
		// editor just added it, is a 3.2 document, whatever version it was labelled with.
		if (usesOlderVersion(cloned.openapi) && hasQueryOperation(cloned)) {
			cloned.openapi = '3.2.0';
		}

		return cloned;
	}
}

function usesOlderVersion(version: OpenApiJsonValue | undefined): boolean {
	return (
		typeof version === 'string' && (version.startsWith('3.0.') || version.startsWith('3.1.'))
	);
}

function hasQueryOperation(document: OpenApiJsonObject): boolean {
	return ['paths', 'webhooks'].some((section) => {
		const items = document[section];
		return (
			isJsonObject(items) &&
			Object.values(items).some((item) => isJsonObject(item) && item.query !== undefined)
		);
	});
}

function cloneJsonObject(value: OpenApiJsonObject): MutableOpenApiJsonObject {
	return structuredClone(value);
}

function isJsonObject(value: OpenApiJsonValue | undefined): value is OpenApiJsonObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}
