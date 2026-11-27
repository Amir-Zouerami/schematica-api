import type { ImportPreviewCommand } from '@/modules/imports/application/types/import-preview.command';
import type { ImportPreviewResult } from '@/modules/imports/application/types/import-preview.result';

/** Reads a document that is about to be imported and reports what would change. */
export interface ImportPreviewer {
	execute(command: ImportPreviewCommand): Promise<ImportPreviewResult>;
}
