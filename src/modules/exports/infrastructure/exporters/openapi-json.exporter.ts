import { Injectable } from '@nestjs/common';

import type { CurrentApiDocumentState } from '@/modules/api-documents/domain/types/current-api-document-state.interface';
import type { Exporter } from '@/modules/exports/application/types/exporter.interface';
import type { ExportFormat } from '@/modules/exports/domain/types/export-format.type';
import type { ExportOptionsState } from '@/modules/exports/domain/types/export-options-state.interface';
import type { ExportedArtifactState } from '@/modules/exports/domain/types/exported-artifact-state.interface';

import { formatApiDocumentEtag } from '@/modules/api-documents/application/support/api-document-etag';
import { ExportedArtifact } from '@/modules/exports/domain/exported-artifact.entity';

import {
	buildOpenApiExportFileBaseName,
	buildOpenApiExportPayload,
	countExportedOpenApiOperations,
} from './support/openapi-export-document.helpers';

/**
 * OpenAPI JSON exporter. It preserves the normalized source document by default and only removes
 * response examples when users explicitly disable them for a cleaner public contract export.
 */
@Injectable()
export class OpenApiJsonExporter implements Exporter {
	readonly format: ExportFormat = 'openapi-json';

	exportDocument(
		document: CurrentApiDocumentState,
		options: ExportOptionsState,
	): ExportedArtifactState {
		const payload = buildOpenApiExportPayload(document, options);
		const operationCount = countExportedOpenApiOperations(document, options);
		const artifact = ExportedArtifact.create({
			format: this.format,
			fileName: `${buildOpenApiExportFileBaseName(document.document.title)}.openapi.json`,
			contentType: 'application/json',
			content: JSON.stringify(payload, null, '\t'),
			warnings: [],
			metadata: {
				title: document.document.title,
				version: document.document.version,
				operationCount,
				generatedAt: new Date(0).toISOString(),
				sourceDocumentRevision: document.revision,
				sourceDocumentEtag: formatApiDocumentEtag(document.revision),
			},
		});

		return artifact.toState();
	}
}
