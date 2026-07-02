import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { EnvService } from '@/platform/config/env.service';
import type { TransactionContext } from '@/shared/application/types/transaction-context.interface';
import type {
	TransactionManager,
	TransactionOptions,
} from '@/shared/application/types/transaction-manager.interface';

/**
 * Application transaction boundary. Repository adapters persist through SQL-backed collection
 * tables; this boundary still serializes multi-repository write use-cases in-process so existing
 * use-case orchestration stays deterministic until repository-specific SQL transactions are added.
 */
@Injectable()
export class LocalTransactionManager implements TransactionManager {
	private writeQueue: Promise<unknown> = Promise.resolve();

	constructor(private readonly env: EnvService) {}

	async withTransaction<TResult>(
		operation: (context: TransactionContext) => Promise<TResult>,
		options: TransactionOptions = {},
	): Promise<TResult> {
		const context: TransactionContext = {
			id: randomUUID(),
			provider: this.env.databaseProvider,
		};

		if (options.readOnly === true) {
			return operation(context);
		}

		const run = this.writeQueue.then(
			() => operation(context),
			() => operation(context),
		);
		this.writeQueue = run.catch(() => undefined);
		return run;
	}
}
