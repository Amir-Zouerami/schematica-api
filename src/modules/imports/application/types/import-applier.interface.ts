import type { ApplyImportCommand } from '@/modules/imports/application/types/apply-import.command';
import type { ApplyImportResult } from '@/modules/imports/application/types/apply-import.result';

/** Applies a previewed import to a project. */
export interface ImportApplier {
	execute(command: ApplyImportCommand): Promise<ApplyImportResult>;
}
