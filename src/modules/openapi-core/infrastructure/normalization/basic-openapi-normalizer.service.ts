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

		return cloned;
	}
}

function cloneJsonObject(value: OpenApiJsonObject): MutableOpenApiJsonObject {
	return JSON.parse(JSON.stringify(value)) as MutableOpenApiJsonObject;
}

function isJsonObject(value: OpenApiJsonValue | undefined): value is OpenApiJsonObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}
