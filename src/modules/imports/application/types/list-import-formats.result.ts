import type { ImportSourceFormat } from '@/modules/imports/domain/types/import-source-format.type';

/** Backend capability response for importer plugins registered at runtime. */
export interface ListImportFormatsResult {
	readonly formats: readonly ImportSourceFormat[];
}
