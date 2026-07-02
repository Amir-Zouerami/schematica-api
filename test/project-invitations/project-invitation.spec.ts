import { describe, expect, it } from 'vitest';

import { ProjectInvitation } from '@/modules/project-invitations/domain/project-invitation.entity';
import { createEntityId } from '@/shared/domain/entity-id';

/** Invitation domain tests guard email binding and Persian-safe identity snapshots. */
describe('ProjectInvitation', () => {
	it('normalizes invited email and preserves inviter Persian display name', () => {
		const invitation = ProjectInvitation.create({
			id: createEntityId(),
			projectId: createEntityId(),
			email: ' USER@Example.COM ',
			role: 'editor',
			inviter: {
				userId: createEntityId(),
				displayName: 'مدیر محصول',
				email: 'owner@example.com',
			},
			createdAt: new Date('2026-06-26T10:00:00.000Z'),
			expiresAt: new Date('2026-07-10T10:00:00.000Z'),
		});

		const state = invitation.toState();
		expect(state.email).toBe('user@example.com');
		expect(state.inviter.displayName).toBe('مدیر محصول');
		expect(state.status).toBe('pending');
	});

	it('accepts only matching email while preserving accepted user id', () => {
		const invitation = ProjectInvitation.create({
			id: createEntityId(),
			projectId: createEntityId(),
			email: 'member@example.com',
			role: 'viewer',
			inviter: {
				userId: createEntityId(),
				displayName: 'Owner',
				email: 'owner@example.com',
			},
			createdAt: new Date('2026-06-26T10:00:00.000Z'),
			expiresAt: new Date('2026-07-10T10:00:00.000Z'),
		});
		const acceptedBy = createEntityId();

		const accepted = invitation.accept({
			userId: acceptedBy,
			actorEmail: 'MEMBER@example.com',
			acceptedAt: new Date('2026-06-27T10:00:00.000Z'),
		});

		expect(accepted.toState().status).toBe('accepted');
		expect(accepted.toState().acceptedByUserId).toBe(acceptedBy);
	});
});
