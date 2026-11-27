import type { ImportSourceFormat } from '@/modules/imports/domain/types/import-source-format.type';
import type { ParseOpenApiDocumentResult } from '@/modules/openapi-core/application/types/parse-openapi-document.result';

import type { ImporterPreviewInput } from './importer-preview.input';

/**
 * Import plugin contract. Plugins convert external input formats into the normalized OpenAPI core
 * result, but they do not persist anything or know about projects.
 */
export interface Importer {
	readonly sourceFormat: ImportSourceFormat;
	preview(input: ImporterPreviewInput): Promise<ParseOpenApiDocumentResult>;
}
