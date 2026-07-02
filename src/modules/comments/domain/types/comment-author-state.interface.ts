import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Stable author snapshot kept with comments so history survives user profile changes. */
export interface CommentAuthorState {
	readonly userId: EntityId;
	readonly displayName: string;
	readonly email: string | null;
}
