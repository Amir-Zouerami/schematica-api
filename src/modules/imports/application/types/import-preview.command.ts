import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ImportSourceFormat } from '@/modules/imports/domain/types/import-source-format.type';

/** Raw import preview command. Preview is authorized but does not mutate active project state. */
export interface ImportPreviewCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly sourceFormat: ImportSourceFormat;
	readonly content: string;
}
