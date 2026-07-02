import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';
import type { ProjectInvitationInviterState } from '@/modules/project-invitations/domain/types/project-invitation-inviter-state.interface';
import type { ProjectInvitationStatus } from '@/modules/project-invitations/domain/types/project-invitation-status.type';

export interface ProjectInvitationReadModel {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly email: string;
	readonly role: ProjectRole;
	readonly status: ProjectInvitationStatus;
	readonly inviter: ProjectInvitationInviterState;
	readonly acceptedByUserId: EntityId | null;
	readonly expiresAt: string;
	readonly createdAt: string;
	readonly updatedAt: string;
	readonly acceptedAt: string | null;
	readonly revokedAt: string | null;
}
