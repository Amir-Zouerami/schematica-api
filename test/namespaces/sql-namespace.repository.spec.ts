import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';

import { Namespace } from '@/modules/namespaces/domain/namespace.entity';
import { SqlNamespaceRepository } from '@/modules/namespaces/infrastructure/repositories/sql-namespace.repository';

import { createMigratedDatabase, databaseEngines } from '../database/engines';

describe.each(databaseEngines)('namespace repository on $name', (engine) => {
	let database: SqlDatabase;
	let namespaces: SqlNamespaceRepository;

	beforeEach(async () => {
		database = await createMigratedDatabase(engine);
		namespaces = new SqlNamespaceRepository(database);
	});

	afterEach(() => database.close());

	const made = (name: string) => Namespace.create({ name, now: new Date() });

	it('round-trips a namespace with its roles', async () => {
		const saved = Namespace.create({
			name: 'Payments',
			description: 'Money',
			openCreation: true,
			members: [{ userId: made('x').id, role: 'editor' }],
			now: new Date('2026-06-01T00:00:00.000Z'),
		});
		await namespaces.save(saved);

		expect((await namespaces.findById(saved.id))?.toState()).toEqual(saved.toState());
	});

	it('tells the person which name is taken when two namespaces share one', async () => {
		await namespaces.save(made('Payments'));

		await expect(namespaces.save(made('payments'))).rejects.toThrow(
			'A namespace named "payments" already exists',
		);
	});

	it('counts the projects a namespace holds', async () => {
		const saved = made('Empty');
		await namespaces.save(saved);

		expect(await namespaces.countProjects(saved.id)).toBe(0);
	});
});
