import { describe, expect, it } from 'vitest';

import { Project } from '@/modules/projects/domain/project.entity';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { createEntityId } from '@/shared/domain/entity-id';

/** Project validation settings protect import behavior from being a hidden process-wide toggle. */
describe('Project validation settings', () => {
	it('defaults lint policy to warn for tolerant imports', () => {
		const project = Project.create({
			id: createEntityId(),
			namespaceId: defaultNamespaceId,
			name: 'Payments',
			createdAt: new Date('2026-06-26T00:00:00.000Z'),
		});

		expect(project.validation).toEqual({ lintPolicy: 'warn' });
	});

	it('updates lint policy without changing project metadata', () => {
		const project = Project.create({
			id: createEntityId(),
			namespaceId: defaultNamespaceId,
			name: 'Payments',
			description: 'Stable docs',
			createdAt: new Date('2026-06-26T00:00:00.000Z'),
		});

		project.update(
			{ validation: { lintPolicy: 'strict' } },
			new Date('2026-06-26T01:00:00.000Z'),
		);

		expect(project.name).toBe('Payments');
		expect(project.description).toBe('Stable docs');
		expect(project.validation).toEqual({ lintPolicy: 'strict' });
	});
});
