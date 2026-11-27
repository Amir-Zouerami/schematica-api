import type { ImportSourceFormat } from '@/modules/imports/domain/types/import-source-format.type';

import type { Importer } from './importer.interface';

/**
 * Registry contract for import plugins. Use-cases resolve plugins through this boundary so adding a
 * new source format changes module composition only, not pipeline orchestration code.
 */
export interface ImporterRegistry {
	getImporter(sourceFormat: ImportSourceFormat): Importer;
	listSourceFormats(): readonly ImportSourceFormat[];
}
