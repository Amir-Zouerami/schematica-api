import type { ParseOpenApiDocumentCommand } from '@/modules/openapi-core/application/types/parse-openapi-document.command';
import type { ParseOpenApiDocumentResult } from '@/modules/openapi-core/application/types/parse-openapi-document.result';

/** Parses and validates an OpenAPI document without saving it. */
export interface OpenApiDocumentParser {
	execute(command: ParseOpenApiDocumentCommand): Promise<ParseOpenApiDocumentResult>;
}
