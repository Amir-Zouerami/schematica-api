import type { CurrentApiDocumentState } from '@/modules/api-documents/domain/types/current-api-document-state.interface';
import type { ExportFormat } from '@/modules/exports/domain/types/export-format.type';
import type { ExportOptionsState } from '@/modules/exports/domain/types/export-options-state.interface';
import type { ExportedArtifactState } from '@/modules/exports/domain/types/exported-artifact-state.interface';

/**
 * Plugin contract for all export formats. Exporters are pure adapters: they receive already-loaded
 * project document state and normalized options, then produce an artifact without touching storage.
 */
export interface Exporter {
	readonly format: ExportFormat;
	exportDocument(
		document: CurrentApiDocumentState,
		options: ExportOptionsState,
	): ExportedArtifactState;
}
