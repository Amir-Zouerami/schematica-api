import type { ImportedEnvironment } from '@/modules/imports/domain/types/imported-environment.interface';
import type { ParseOpenApiDocumentResult } from '@/modules/openapi-core/application/types/parse-openapi-document.result';

/** What an importer found: the document, and the environments the source carried along. */
export interface ImporterPreviewResult extends ParseOpenApiDocumentResult {
	readonly environments?: readonly ImportedEnvironment[];
}
