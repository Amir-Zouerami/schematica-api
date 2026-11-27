import type { ExportFormat } from './export-format.type';
import type { ExportWarning } from './export-warning.interface';

/**
 * Export result produced by a plugin. The content stays as a string so HTTP, CLI, and future binary
 * release surfaces can decide whether to download it, print it, or write it to disk.
 */
export interface ExportedArtifactState {
	readonly format: ExportFormat;
	readonly fileName: string;
	readonly contentType: string;
	readonly content: string;
	readonly warnings: readonly ExportWarning[];
	readonly metadata: {
		readonly title: string;
		readonly version: string;
		readonly operationCount: number;
		readonly generatedAt: string;
		readonly sourceDocumentRevision: number;
		readonly sourceDocumentEtag: string;
		/** Set when environment variables went into the file, which not everyone may read. */
		readonly containsEnvironment?: boolean;
	};
}
