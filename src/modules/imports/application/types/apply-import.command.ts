import type { ImportApplyMode } from '@/modules/imports/domain/types/import-apply-mode.type';
import type { ImportApplySelection } from '@/modules/imports/domain/types/import-apply-selection.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/**
 * Applies a previously previewed import. Apply never reparses raw content; it uses the staged
 * normalized document to keep the preview/apply contract deterministic.
 */
export interface ApplyImportCommand {
	readonly projectId: EntityId;
	readonly importJobId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly mode: ImportApplyMode;
	readonly deleteMissing: boolean;
	readonly expectedRevision: number;
	readonly selection?: ImportApplySelection;
}
