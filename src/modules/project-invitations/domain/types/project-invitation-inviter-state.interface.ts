import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Stable inviter snapshot kept with invitations so audit and inbox history survive profile edits. */
export interface ProjectInvitationInviterState {
	readonly userId: EntityId;
	readonly displayName: string;
	readonly email: string | null;
}
