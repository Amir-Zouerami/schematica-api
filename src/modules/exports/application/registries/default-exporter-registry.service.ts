import { Inject, Injectable } from '@nestjs/common';

import type { ExportFormat } from '@/modules/exports/domain/types/export-format.type';

import { ApplicationError } from '@/shared/application/application-error';

import type { ExporterRegistry } from '../types/exporter-registry.interface';
import type { Exporter } from '../types/exporter.interface';

import { REGISTERED_EXPORTERS } from '../tokens/exports.tokens';

/**
 * Runtime export plugin registry. The registry rejects duplicate format bindings so future Postman,
 * Insomnia, CLI, and binary exporters cannot accidentally shadow each other.
 */
@Injectable()
export class DefaultExporterRegistry implements ExporterRegistry {
	private readonly exportersByFormat: ReadonlyMap<ExportFormat, Exporter>;
	private readonly formats: readonly ExportFormat[];

	constructor(@Inject(REGISTERED_EXPORTERS) exporters: readonly Exporter[]) {
		this.exportersByFormat = buildExporterMap(exporters);
		this.formats = Array.from(this.exportersByFormat.keys());
	}

	getExporter(format: ExportFormat): Exporter {
		const exporter = this.exportersByFormat.get(format);

		if (exporter === undefined) {
			throw new ApplicationError('VALIDATION_FAILED', `Unsupported export format: ${format}`);
		}

		return exporter;
	}

	listFormats(): readonly ExportFormat[] {
		return this.formats;
	}
}

function buildExporterMap(exporters: readonly Exporter[]): ReadonlyMap<ExportFormat, Exporter> {
	const exportersByFormat = new Map<ExportFormat, Exporter>();

	for (const exporter of exporters) {
		if (exportersByFormat.has(exporter.format)) {
			throw new Error(`Duplicate exporter registered for ${exporter.format}.`);
		}

		exportersByFormat.set(exporter.format, exporter);
	}

	return exportersByFormat;
}
