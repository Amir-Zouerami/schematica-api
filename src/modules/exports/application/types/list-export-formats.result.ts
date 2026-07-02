import type { ExportFormat } from '@/modules/exports/domain/types/export-format.type';

/** Backend capability response for exporter plugins registered at runtime. */
export interface ListExportFormatsResult {
	readonly formats: readonly ExportFormat[];
}
