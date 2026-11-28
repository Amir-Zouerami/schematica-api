import { describe, expect, it } from 'vitest';

import type { ProjectMembershipRepository } from '@/modules/access-control/application/types/project-membership-repository.interface';
import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';
import type { RecordAuditEventUseCase } from '@/modules/audit-log/application/use-cases/record-audit-event.use-case';
import type { ProjectInvitationRepository } from '@/modules/project-invitations/application/types/project-invitation-repository.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionContext } from '@/shared/application/types/transaction-context.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ProjectMembership } from '@/modules/access-control/domain/project-membership.entity';
import { AcceptProjectInvitationUseCase } from '@/modules/project-invitations/application/use-cases/accept-project-invitation.use-case';
import { ProjectInvitation } from '@/modules/project-invitations/domain/project-invitation.entity';
import { createEntityId } from '@/shared/domain/entity-id';

import { provenAddress } from '../fixtures/proven-address.fixture';

const projectId = createEntityId();
const invitedUserId = createEntityId();

/** Accepting invitations is the critical bridge between email-bound onboarding and membership state. */
describe('AcceptProjectInvitationUseCase', () => {
	it('creates membership and marks invitation accepted for matching email', async () => {
		const invitation = invitationFor('member@example.com', 'editor');
		const invitations = new RecordingInvitationRepository([invitation]);
		const memberships = new RecordingMembershipRepository([]);
		const useCase = new AcceptProjectInvitationUseCase(
			invitations,
			memberships,
			new StaticClock(new Date('2026-06-27T10:00:00.000Z')),
			new InlineTransactionManager(),
			new RecordingAuditUseCase() as unknown as RecordAuditEventUseCase,
			provenAddress('MEMBER@example.com'),
		);

		const accepted = await useCase.execute({
			invitationId: invitation.id,
			actor: {
				userId: invitedUserId,
				displayName: 'دعوت‌شده',
				email: 'MEMBER@example.com',
				systemRole: 'member',
				source: 'local-session',
			},
		});

		expect(accepted.status).toBe('accepted');
		expect(memberships.saved.map((membership) => membership.toState().role)).toEqual([
			'editor',
		]);
		expect(invitations.saved.at(-1)?.toState().acceptedByUserId).toBe(invitedUserId);
	});

	it('does not downgrade an existing owner who accepts a weaker invitation', async () => {
		const invitation = invitationFor('owner@example.com', 'viewer');
		const memberships = new RecordingMembershipRepository([membership(invitedUserId, 'owner')]);
		const useCase = new AcceptProjectInvitationUseCase(
			new RecordingInvitationRepository([invitation]),
			memberships,
			new StaticClock(new Date('2026-06-27T10:00:00.000Z')),
			new InlineTransactionManager(),
			new RecordingAuditUseCase() as unknown as RecordAuditEventUseCase,
			provenAddress('owner@example.com'),
		);

		await useCase.execute({
			invitationId: invitation.id,
			actor: {
				userId: invitedUserId,
				displayName: 'Owner',
				email: 'owner@example.com',
				systemRole: 'member',
				source: 'local-session',
			},
		});

		expect(memberships.saved.at(-1)?.toState().role).toBe('owner');
	});
});

class StaticClock implements Clock {
	constructor(private readonly currentDate: Date) {}

	now(): Date {
		return this.currentDate;
	}
}

class InlineTransactionManager implements TransactionManager {
	async withTransaction<TResult>(
		operation: (context: TransactionContext) => Promise<TResult>,
	): Promise<TResult> {
		return operation({ id: 'test-transaction', provider: 'sqlite' });
	}
}

class RecordingAuditUseCase {
	async execute(): Promise<void> {}
}

class RecordingInvitationRepository implements ProjectInvitationRepository {
	readonly saved: ProjectInvitation[] = [];

	constructor(private readonly invitations: readonly ProjectInvitation[]) {}

	async findById(invitationId: EntityId): Promise<ProjectInvitation | null> {
		return this.invitations.find((invitation) => invitation.id === invitationId) ?? null;
	}

	async findPendingByProjectAndEmail(): Promise<ProjectInvitation | null> {
		return null;
	}

	async listByProject(): Promise<readonly ProjectInvitation[]> {
		return this.invitations;
	}

	async listPendingByEmail(): Promise<readonly ProjectInvitation[]> {
		return this.invitations;
	}

	async save(invitation: ProjectInvitation): Promise<void> {
		this.saved.push(invitation);
	}

	async deleteByProject(): Promise<void> {}
}

class RecordingMembershipRepository implements ProjectMembershipRepository {
	readonly saved: ProjectMembership[] = [];

	constructor(private readonly memberships: readonly ProjectMembership[]) {}

	async save(membership: ProjectMembership): Promise<void> {
		this.saved.push(membership);
	}

	async findByProjectAndUser(
		selectedProjectId: EntityId,
		userId: EntityId,
	): Promise<ProjectMembership | null> {
		return (
			this.memberships.find(
				(candidate) =>
					candidate.projectId === selectedProjectId && candidate.userId === userId,
			) ?? null
		);
	}

	async listByProjectId(selectedProjectId: EntityId): Promise<readonly ProjectMembership[]> {
		return this.memberships.filter((membership) => membership.projectId === selectedProjectId);
	}

	async listProjectIdsByUser(userId: EntityId): Promise<readonly EntityId[]> {
		return this.memberships
			.filter((membership) => membership.userId === userId)
			.map((membership) => membership.projectId);
	}

	async deleteByProjectAndUser(): Promise<void> {}

	async deleteByProjectId(): Promise<void> {}
}

function invitationFor(email: string, role: ProjectRole): ProjectInvitation {
	return ProjectInvitation.create({
		id: createEntityId(),
		projectId,
		email,
		role,
		inviter: {
			userId: createEntityId(),
			displayName: 'Owner',
			email: 'owner@example.com',
		},
		createdAt: new Date('2026-06-26T10:00:00.000Z'),
		expiresAt: new Date('2026-07-10T10:00:00.000Z'),
	});
}

function membership(userId: EntityId, role: ProjectRole): ProjectMembership {
	return ProjectMembership.create({
		projectId,
		userId,
		role,
		createdAt: new Date('2026-06-26T09:00:00.000Z'),
	});
}
