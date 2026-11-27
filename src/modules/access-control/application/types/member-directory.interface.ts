import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface MemberProfile {
	readonly displayName: string;
	readonly email: string;
}

/** Looks up who the members of a project are, so membership screens can show people, not ids. */
export interface MemberDirectory {
	/** Ids without an account are absent from the result. */
	findProfiles(userIds: readonly EntityId[]): Promise<ReadonlyMap<EntityId, MemberProfile>>;
}
