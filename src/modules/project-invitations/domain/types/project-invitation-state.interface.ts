import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { ProjectInvitationInviterState } from './project-invitation-inviter-state.interface';
import type { ProjectInvitationStatus } from './project-invitation-status.type';

export interface ProjectInvitationState {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly email: string;
	readonly role: ProjectRole;
	readonly status: ProjectInvitationStatus;
	readonly inviter: ProjectInvitationInviterState;
	readonly acceptedByUserId: EntityId | null;
	readonly expiresAt: Date;
	readonly createdAt: Date;
	readonly updatedAt: Date;
	readonly acceptedAt: Date | null;
	readonly revokedAt: Date | null;
}
