import { describe, expect, it } from 'vitest';

import type { EnvService } from '@/platform/config/env.service';
import { LocalTransactionManager } from '@/platform/database/local-transaction-manager.service';

/**
 * Covers the temporary local transaction boundary. JSON persistence has no rollback, so the key
 * business guarantee here is write serialization until SQL transactions replace this adapter.
 */
describe('LocalTransactionManager', () => {
	it('serializes write transactions in submission order', async () => {
		const transactions = new LocalTransactionManager(createEnvFixture());
		const events: string[] = [];
		let releaseFirstTransaction!: () => void;
		const firstTransactionGate = new Promise<void>((resolve) => {
			releaseFirstTransaction = resolve;
		});

		const first = transactions.withTransaction(async () => {
			events.push('first:start');
			await firstTransactionGate;
			events.push('first:end');
		});
		const second = transactions.withTransaction(async () => {
			events.push('second:start');
			events.push('second:end');
		});

		await Promise.resolve();
		expect(events).toEqual(['first:start']);

		releaseFirstTransaction();
		await Promise.all([first, second]);

		expect(events).toEqual(['first:start', 'first:end', 'second:start', 'second:end']);
	});

	it('does not serialize explicitly read-only work', async () => {
		const transactions = new LocalTransactionManager(createEnvFixture());
		const providers = await Promise.all([
			transactions.withTransaction(async (context) => context.provider, { readOnly: true }),
			transactions.withTransaction(async (context) => context.provider, { readOnly: true }),
		]);

		expect(providers).toEqual(['sqlite', 'sqlite']);
	});
});
function createEnvFixture(): EnvService {
	return { databaseProvider: 'sqlite' } as unknown as EnvService;
}
