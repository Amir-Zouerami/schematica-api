import type { ImportSourceFormat } from '@/modules/imports/domain/types/import-source-format.type';

import type { ImporterPreviewInput } from './importer-preview.input';
import type { ImporterPreviewResult } from './importer-preview.result';

/**
 * Import plugin contract. Plugins convert external input formats into the normalized OpenAPI core
 * result, but they do not persist anything or know about projects.
 */
export interface Importer {
	readonly sourceFormat: ImportSourceFormat;
	preview(input: ImporterPreviewInput): Promise<ImporterPreviewResult>;
}
