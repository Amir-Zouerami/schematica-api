import type { OpenApiImportDiffState } from '@/modules/imports/domain/types/openapi-import-diff-state.interface';

import { formatApiDocumentApplyPreconditionEtag } from '@/modules/api-documents/application/support/api-document-etag';

import type { OpenApiImportDiffDto } from '../dto/openapi-import-diff.dto';

/** Maps OpenAPI import diff state into its public HTTP response contract. */
export function toOpenApiImportDiffDto(diff: OpenApiImportDiffState): OpenApiImportDiffDto {
	return {
		summary: {
			hasCurrentDocument: diff.summary.hasCurrentDocument,
			currentRevision: diff.summary.currentRevision,
			applyPreconditionEtag: formatApiDocumentApplyPreconditionEtag(
				diff.summary.currentRevision,
			),
			metadataChanged: diff.summary.metadataChanged,
			pathChanges: { ...diff.summary.pathChanges },
			operationChanges: { ...diff.summary.operationChanges },
			schemaChanges: { ...diff.summary.schemaChanges },
			componentChanges: { ...diff.summary.componentChanges },
			webhookChanges: { ...diff.summary.webhookChanges },
		},
		paths: diff.paths.map((path) => ({ ...path })),
		operations: diff.operations.map((operation) => ({ ...operation })),
		schemas: diff.schemas.map((schema) => ({ ...schema })),
		components: diff.components.map((component) => ({ ...component })),
		webhooks: diff.webhooks.map((webhook) => ({ ...webhook })),
	};
}
