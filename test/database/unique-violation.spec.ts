import { describe, expect, it } from 'vitest';

import { isUniqueViolation } from '@/platform/database/sql/unique-violation';

const constraint = { sqlite: 'projects.name_key', postgres: 'projects_namespace_name_idx' };

describe('recognising a unique violation', () => {
	it('knows SQLite by its message', () => {
		const error = new Error(
			'UNIQUE constraint failed: projects.namespace_id, projects.name_key',
		);
		expect(isUniqueViolation(error, constraint)).toBe(true);
	});

	it('knows PostgreSQL by its code and the index it names', () => {
		expect(
			isUniqueViolation(
				Object.assign(new Error('duplicate'), {
					code: '23505',
					constraint: 'projects_namespace_name_idx',
				}),
				constraint,
			),
		).toBe(true);
	});

	it('leaves other unique violations and other failures alone', () => {
		expect(
			isUniqueViolation(new Error('UNIQUE constraint failed: projects.id'), constraint),
		).toBe(false);
		expect(
			isUniqueViolation(
				Object.assign(new Error('duplicate'), {
					code: '23505',
					constraint: 'projects_pkey',
				}),
				constraint,
			),
		).toBe(false);
		expect(isUniqueViolation(new Error('connection lost'), constraint)).toBe(false);
		expect(isUniqueViolation('UNIQUE constraint failed: projects.name_key', constraint)).toBe(
			false,
		);
		expect(isUniqueViolation(null, constraint)).toBe(false);
	});
});
