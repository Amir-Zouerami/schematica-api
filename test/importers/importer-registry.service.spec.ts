import { describe, expect, it } from 'vitest';

import type { Importer } from '@/modules/imports/application/types/importer.interface';
import type { ParseOpenApiDocumentResult } from '@/modules/openapi-core/application/types/parse-openapi-document.result';

import { DefaultImporterRegistry } from '@/modules/imports/application/registries/default-importer-registry.service';
import { ApplicationError } from '@/shared/application/application-error';

function importer(sourceFormat: Importer['sourceFormat']): Importer {
	return {
		sourceFormat,
		async preview(): Promise<ParseOpenApiDocumentResult> {
			throw new Error('Importer stub should not parse during registry tests.');
		},
	};
}

/**
 * Importer registry tests protect the plugin architecture from sliding back to switch statements in
 * preview orchestration whenever a new external source format is added.
 */
describe('DefaultImporterRegistry', () => {
	it('resolves registered importers by source format', () => {
		const curlImporter = importer('curl');
		const registry = new DefaultImporterRegistry([importer('openapi-json'), curlImporter]);

		expect(registry.getImporter('curl')).toBe(curlImporter);
		expect(registry.listSourceFormats()).toEqual(['openapi-json', 'curl']);
	});

	it('rejects duplicate source format bindings', () => {
		expect(() => new DefaultImporterRegistry([importer('curl'), importer('curl')])).toThrow(
			'Duplicate importer registered for curl.',
		);
	});

	it('throws an application error for unsupported source formats', () => {
		const registry = new DefaultImporterRegistry([importer('openapi-json')]);

		expect(() => registry.getImporter('curl')).toThrow(ApplicationError);
	});
});
