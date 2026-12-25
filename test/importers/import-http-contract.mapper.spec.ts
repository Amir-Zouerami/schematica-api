import { describe, expect, it } from 'vitest';

import type { ApplyImportResult } from '@/modules/imports/application/types/apply-import.result';
import type { ImportPreviewResult } from '@/modules/imports/application/types/import-preview.result';
import type { OpenApiImportDiffState } from '@/modules/imports/domain/types/openapi-import-diff-state.interface';
import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';

import { toOpenApiImportDiffDto } from '@/modules/imports/presentation/mappers/import-diff.mapper';
import {
	toApplyImportResponseDto,
	toImportPreviewResponseDto,
} from '@/modules/imports/presentation/mappers/import-response.mapper';
import { parseEntityId } from '@/shared/domain/entity-id';

const projectId = parseEntityId('11111111-1111-4111-8111-111111111111');
const importJobId = parseEntityId('22222222-2222-4222-8222-222222222222');

/** Import HTTP DTOs must tell the frontend exactly which ETag to send next. */
describe('import HTTP contract mappers', () => {
	it('exposes the exact first-import If-Match value in preview/diff DTOs', () => {
		const preview = toImportPreviewResponseDto({
			importJobId,
			projectId,
			sourceFormat: 'openapi-json',
			document: documentState,
			warnings: [],
			diff: diffState(null),
			environments: [],
		} satisfies ImportPreviewResult);

		expect(preview.diff.summary.currentRevision).toBeNull();
		expect(preview.diff.summary.applyPreconditionEtag).toBe('W/"api-document-revision-0"');
	});

	it('exposes the active revision If-Match value in recomputed diff DTOs', () => {
		const diff = toOpenApiImportDiffDto(diffState(12));

		expect(diff.summary.currentRevision).toBe(12);
		expect(diff.summary.applyPreconditionEtag).toBe('W/"api-document-revision-12"');
	});

	it('returns the new active document ETag after import apply', () => {
		const applied = toApplyImportResponseDto({
			projectId,
			importJobId,
			importedAt: '2026-07-01T00:00:00.000Z',
			mode: 'merge',
			deleteMissing: false,
			selection: {
				selected: true,
				includeMetadata: true,
				pathCount: 1,
				operationCount: 1,
				schemaCount: 0,
				componentCount: 0,
				webhookCount: 0,
			},
			revision: 13,
			document: documentState,
			diff: diffState(12),
			environments: { created: [], skipped: [] },
		} satisfies ApplyImportResult);

		expect(applied.revision).toBe(13);
		expect(applied.etag).toBe('W/"api-document-revision-13"');
		expect(applied.diff.summary.applyPreconditionEtag).toBe('W/"api-document-revision-12"');
	});
});

const documentState: OpenApiDocumentState = {
	title: 'Contract API',
	version: '1.0.0',
	openapiVersion: '3.1',
	pathCount: 1,
	operationCount: 1,
	schemaCount: 0,
	document: {
		openapi: '3.1.0',
		info: { title: 'Contract API', version: '1.0.0' },
		paths: { '/pets': { get: { responses: { '200': { description: 'OK' } } } } },
	},
};

function diffState(currentRevision: number | null): OpenApiImportDiffState {
	return {
		summary: {
			hasCurrentDocument: currentRevision !== null,
			currentRevision,
			metadataChanged: false,
			pathChanges: zeroCounts,
			operationChanges: zeroCounts,
			schemaChanges: zeroCounts,
			componentChanges: zeroCounts,
			webhookChanges: zeroCounts,
		},
		paths: [],
		operations: [],
		schemas: [],
		components: [],
		webhooks: [],
	};
}

const zeroCounts = {
	added: 0,
	changed: 0,
	removed: 0,
	unchanged: 0,
} as const;
