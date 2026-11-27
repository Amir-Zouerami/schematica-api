import { describe, expect, it } from 'vitest';

import type { CurrentApiDocumentState } from '@/modules/api-documents/domain/types/current-api-document-state.interface';
import type { Exporter } from '@/modules/exports/application/types/exporter.interface';
import type { ExportOptionsState } from '@/modules/exports/domain/types/export-options-state.interface';
import type { ExportedArtifactState } from '@/modules/exports/domain/types/exported-artifact-state.interface';

import { DefaultExporterRegistry } from '@/modules/exports/application/registries/default-exporter-registry.service';
import { ApplicationError } from '@/shared/application/application-error';

function exporter(format: Exporter['format']): Exporter {
	return {
		format,
		exportDocument(
			document: CurrentApiDocumentState,
			options: ExportOptionsState,
		): ExportedArtifactState {
			void document;
			void options;
			throw new Error('Exporter stub should not generate during registry tests.');
		},
	};
}

/**
 * Exporter registry tests keep format selection in the plugin registry. This matters for the binary
 * and frontend rewrite because both should consume the same export orchestration path.
 */
describe('DefaultExporterRegistry', () => {
	it('resolves registered exporters by format', () => {
		const postmanExporter = exporter('postman-collection');
		const registry = new DefaultExporterRegistry([exporter('openapi-json'), postmanExporter]);

		expect(registry.getExporter('postman-collection')).toBe(postmanExporter);
		expect(registry.listFormats()).toEqual(['openapi-json', 'postman-collection']);
	});

	it('rejects duplicate format bindings', () => {
		expect(
			() => new DefaultExporterRegistry([exporter('openapi-yaml'), exporter('openapi-yaml')]),
		).toThrow('Duplicate exporter registered for openapi-yaml.');
	});

	it('throws an application error for unsupported export formats', () => {
		const registry = new DefaultExporterRegistry([exporter('openapi-json')]);

		expect(() => registry.getExporter('insomnia-collection')).toThrow(ApplicationError);
	});
});
