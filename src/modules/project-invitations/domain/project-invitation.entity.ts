import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ApplicationError } from '@/shared/application/application-error';

import type { ProjectInvitationInviterState } from './types/project-invitation-inviter-state.interface';
import type { ProjectInvitationState } from './types/project-invitation-state.interface';

interface CreateProjectInvitationInput {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly email: string;
	readonly role: ProjectRole;
	readonly inviter: ProjectInvitationInviterState;
	readonly createdAt: Date;
	readonly expiresAt: Date;
}

/**
 * Project invitation aggregate. Invitation acceptance is deliberately email-bound: project members
 * can invite an address, but only a signed-in user with that normalized address can claim the seat.
 */
export class ProjectInvitation {
	private constructor(private readonly state: ProjectInvitationState) {}

	static create(input: CreateProjectInvitationInput): ProjectInvitation {
		return new ProjectInvitation({
			id: input.id,
			projectId: input.projectId,
			email: normalizeInvitationEmail(input.email),
			role: input.role,
			status: 'pending',
			inviter: { ...input.inviter },
			acceptedByUserId: null,
			expiresAt: input.expiresAt,
			createdAt: input.createdAt,
			updatedAt: input.createdAt,
			acceptedAt: null,
			revokedAt: null,
		});
	}

	static rehydrate(state: ProjectInvitationState): ProjectInvitation {
		return new ProjectInvitation({ ...state, inviter: { ...state.inviter } });
	}

	get id(): EntityId {
		return this.state.id;
	}

	get projectId(): EntityId {
		return this.state.projectId;
	}

	get email(): string {
		return this.state.email;
	}

	get role(): ProjectRole {
		return this.state.role;
	}

	get status(): ProjectInvitationState['status'] {
		return this.state.status;
	}

	isPending(now: Date): boolean {
		return this.state.status === 'pending' && this.state.expiresAt > now;
	}

	accept(input: {
		readonly userId: EntityId;
		readonly actorEmail: string;
		readonly acceptedAt: Date;
	}): ProjectInvitation {
		if (!this.isPending(input.acceptedAt)) {
			throw new ApplicationError('RESOURCE_CONFLICT', 'Invitation is no longer pending.');
		}

		const actorEmail = normalizeInvitationEmail(input.actorEmail);
		if (actorEmail !== this.state.email) {
			throw new ApplicationError(
				'FORBIDDEN',
				'Invitation belongs to a different email address.',
			);
		}

		return new ProjectInvitation({
			...this.state,
			status: 'accepted',
			acceptedByUserId: input.userId,
			acceptedAt: input.acceptedAt,
			updatedAt: input.acceptedAt,
		});
	}

	revoke(revokedAt: Date): ProjectInvitation {
		if (this.state.status !== 'pending') return this;

		return new ProjectInvitation({
			...this.state,
			status: 'revoked',
			revokedAt,
			updatedAt: revokedAt,
		});
	}

	markExpired(expiredAt: Date): ProjectInvitation {
		if (this.state.status !== 'pending' || this.state.expiresAt > expiredAt) return this;

		return new ProjectInvitation({
			...this.state,
			status: 'expired',
			updatedAt: expiredAt,
		});
	}

	toState(): ProjectInvitationState {
		return { ...this.state, inviter: { ...this.state.inviter } };
	}
}

export function normalizeInvitationEmail(email: string): string {
	const normalized = email.trim().toLowerCase();
	if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized)) {
		throw new ApplicationError('VALIDATION_FAILED', 'Invitation email address is invalid.');
	}
	return normalized;
}
