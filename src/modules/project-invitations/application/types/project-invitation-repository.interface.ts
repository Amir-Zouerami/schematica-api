import type { ProjectInvitation } from '@/modules/project-invitations/domain/project-invitation.entity';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface ProjectInvitationRepository {
	findById(invitationId: EntityId): Promise<ProjectInvitation | null>;
	findPendingByProjectAndEmail(
		projectId: EntityId,
		email: string,
		now: Date,
	): Promise<ProjectInvitation | null>;
	listByProject(projectId: EntityId): Promise<readonly ProjectInvitation[]>;
	listPendingByEmail(email: string, now: Date): Promise<readonly ProjectInvitation[]>;
	save(invitation: ProjectInvitation): Promise<void>;
	deleteByProject(projectId: EntityId): Promise<void>;
}
