import { describe, expect, it } from 'vitest';

import type { AuditEventState } from '@/modules/audit-log/domain/types/audit-event-state.interface';

import { AuthorshipTrail } from '@/modules/activity/domain/operation-authorship';

function event(
	action: AuditEventState['action'],
	displayName: string,
	metadata: AuditEventState['metadata'],
): AuditEventState {
	return {
		id: '00000000-0000-4000-8000-000000000001' as AuditEventState['id'],
		projectId: null,
		action,
		actor: { type: 'user', displayName },
		subject: { type: 'api_operation' },
		summary: action,
		metadata,
		occurredAt: new Date('2026-01-01T00:00:00.000Z'),
	};
}

const read = (events: readonly AuditEventState[]) => {
	const trail = new AuthorshipTrail({ method: 'get', path: '/new' });
	for (const entry of events) trail.read(entry);
	return trail.result;
};

describe('AuthorshipTrail', () => {
	it('follows a move back to whoever created the request at its first address', () => {
		const result = read([
			event('api_operation.updated', 'Last', { method: 'get', path: '/new' }),
			event('api_operation.moved', 'Mover', {
				method: 'get',
				path: '/new',
				previousMethod: 'get',
				previousPath: '/old',
			}),
			event('api_operation.updated', 'Elsewhere', { method: 'get', path: '/other' }),
			event('api_operation.created', 'First', { method: 'get', path: '/old' }),
		]);

		expect(result.createdBy?.displayName).toBe('First');
		expect(result.updatedBy?.displayName).toBe('Last');
	});

	it('stops at a deletion, which ended an earlier request at the same address', () => {
		const result = read([
			event('api_operation.updated', 'Last', { method: 'get', path: '/new' }),
			event('api_operation.deleted', 'Remover', { method: 'get', path: '/new' }),
			event('api_operation.created', 'Predecessor', { method: 'get', path: '/new' }),
		]);

		expect(result.createdBy).toBeNull();
		expect(result.updatedBy?.displayName).toBe('Last');
	});
});
