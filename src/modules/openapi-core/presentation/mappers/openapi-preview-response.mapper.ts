import type { ParseOpenApiDocumentResult } from '@/modules/openapi-core/application/types/parse-openapi-document.result';

import type { OpenApiParsePreviewResponseDto } from '../dto/openapi-parse-preview-response.dto';

/**
 * Keeps presentation shaping outside the use-case. The application layer returns domain/application
 * data, while this mapper decides the compact HTTP preview contract.
 */
export function toOpenApiParsePreviewResponse(
	result: ParseOpenApiDocumentResult,
): OpenApiParsePreviewResponseDto {
	return {
		title: result.document.title,
		version: result.document.version,
		openapiVersion: result.document.openapiVersion,
		pathCount: result.document.pathCount,
		operationCount: result.document.operationCount,
		warnings: result.warnings.map((warning) => ({ ...warning })),
	};
}
