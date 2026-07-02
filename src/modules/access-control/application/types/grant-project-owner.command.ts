import type { EntityId } from '@/shared/domain/types/entity-id.type';

/**
 * Command used when project creation establishes the initial ownership membership atomically with
 * the project shell in future durable repositories.
 */
export interface GrantProjectOwnerCommand {
	readonly projectId: EntityId;
	readonly ownerUserId: EntityId;
}
