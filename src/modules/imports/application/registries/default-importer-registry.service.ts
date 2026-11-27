import { Inject, Injectable } from '@nestjs/common';

import type { ImportSourceFormat } from '@/modules/imports/domain/types/import-source-format.type';

import { ApplicationError } from '@/shared/application/application-error';

import type { ImporterRegistry } from '../types/importer-registry.interface';
import type { Importer } from '../types/importer.interface';

import { REGISTERED_IMPORTERS } from '../tokens/imports.tokens';

/**
 * Runtime import plugin registry. Duplicate registrations fail at startup because silent last-write
 * wins behavior would make import previews depend on provider order instead of explicit design.
 */
@Injectable()
export class DefaultImporterRegistry implements ImporterRegistry {
	private readonly importersByFormat: ReadonlyMap<ImportSourceFormat, Importer>;
	private readonly sourceFormats: readonly ImportSourceFormat[];

	constructor(@Inject(REGISTERED_IMPORTERS) importers: readonly Importer[]) {
		this.importersByFormat = buildImporterMap(importers);
		this.sourceFormats = Array.from(this.importersByFormat.keys());
	}

	getImporter(sourceFormat: ImportSourceFormat): Importer {
		const importer = this.importersByFormat.get(sourceFormat);

		if (importer === undefined) {
			throw new ApplicationError(
				'UNPROCESSABLE_OPERATION',
				'Unsupported import source format.',
				{
					details: { sourceFormat },
				},
			);
		}

		return importer;
	}

	listSourceFormats(): readonly ImportSourceFormat[] {
		return this.sourceFormats;
	}
}

function buildImporterMap(
	importers: readonly Importer[],
): ReadonlyMap<ImportSourceFormat, Importer> {
	const importersByFormat = new Map<ImportSourceFormat, Importer>();

	for (const importer of importers) {
		if (importersByFormat.has(importer.sourceFormat)) {
			throw new Error(`Duplicate importer registered for ${importer.sourceFormat}.`);
		}

		importersByFormat.set(importer.sourceFormat, importer);
	}

	return importersByFormat;
}
