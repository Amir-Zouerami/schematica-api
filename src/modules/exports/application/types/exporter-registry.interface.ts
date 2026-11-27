import type { ExportFormat } from '@/modules/exports/domain/types/export-format.type';

import type { Exporter } from './exporter.interface';

/**
 * Registry contract for export plugins. Export orchestration stays stable while module composition
 * decides which output formats are available in the current runtime.
 */
export interface ExporterRegistry {
	getExporter(format: ExportFormat): Exporter;
	listFormats(): readonly ExportFormat[];
}
