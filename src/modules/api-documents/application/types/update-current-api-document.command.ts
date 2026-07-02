import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/**
 * Manual active-document replacement command. The expected revision comes from HTTP If-Match so the
 * application layer can reject stale editor saves independently of Express/Nest.
 */
export interface UpdateCurrentApiDocumentCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly sourceFormat: 'json' | 'yaml';
	readonly content: string;
}
