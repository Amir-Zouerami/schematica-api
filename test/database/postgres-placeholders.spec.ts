import { describe, expect, it } from 'vitest';

import { toNumberedPlaceholders } from '@/platform/database/sql/postgres-placeholders';

describe('toNumberedPlaceholders', () => {
	it('numbers placeholders in order', () => {
		expect(toNumberedPlaceholders('SELECT * FROM t WHERE a = ? AND b = ?')).toBe(
			'SELECT * FROM t WHERE a = $1 AND b = $2',
		);
	});

	it('leaves question marks inside quoted text alone', () => {
		expect(toNumberedPlaceholders('SELECT \'?\' AS q, "a?b" FROM t WHERE x = ?')).toBe(
			'SELECT \'?\' AS q, "a?b" FROM t WHERE x = $1',
		);
	});

	it('returns statements without placeholders unchanged', () => {
		expect(toNumberedPlaceholders('SELECT 1')).toBe('SELECT 1');
	});
});
