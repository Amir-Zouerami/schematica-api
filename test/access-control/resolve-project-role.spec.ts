import { describe, expect, it } from 'vitest';

import {
	type ProjectRoleSources,
	resolveProjectRole,
} from '@/modules/access-control/domain/resolve-project-role';

const nobody: ProjectRoleSources = {
	isAdmin: false,
	denied: false,
	directRole: null,
	teamRoles: [],
	namespaceRoles: [],
};

describe('resolving a role on a project', () => {
	it('gives no access without a grant anywhere', () => {
		expect(resolveProjectRole(nobody)).toBeNull();
	});

	it('inherits the strongest role the namespace gives', () => {
		expect(resolveProjectRole({ ...nobody, namespaceRoles: ['viewer', 'editor'] })).toBe(
			'editor',
		);
	});

	it('lets a role on the project replace a stronger one from the namespace', () => {
		expect(
			resolveProjectRole({ ...nobody, directRole: 'viewer', namespaceRoles: ['owner'] }),
		).toBe('viewer');
		expect(
			resolveProjectRole({ ...nobody, teamRoles: ['viewer'], namespaceRoles: ['editor'] }),
		).toBe('viewer');
	});

	it('lets a role on the project raise a weaker one from the namespace', () => {
		expect(
			resolveProjectRole({ ...nobody, directRole: 'owner', namespaceRoles: ['viewer'] }),
		).toBe('owner');
	});

	it('takes the strongest role within the project itself', () => {
		expect(resolveProjectRole({ ...nobody, directRole: 'viewer', teamRoles: ['editor'] })).toBe(
			'editor',
		);
	});

	it('lets a denial beat every grant', () => {
		expect(
			resolveProjectRole({
				...nobody,
				denied: true,
				directRole: 'owner',
				namespaceRoles: ['owner'],
			}),
		).toBeNull();
	});

	it('gives administrators everything', () => {
		expect(resolveProjectRole({ ...nobody, isAdmin: true, denied: true })).toBe('owner');
	});
});
