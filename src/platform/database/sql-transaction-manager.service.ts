import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import type { TransactionContext } from '@/shared/application/types/transaction-context.interface';
import type {
	TransactionManager,
	TransactionOptions,
} from '@/shared/application/types/transaction-manager.interface';

import { EnvService } from '@/platform/config/env.service';

import type { SqlDatabase } from './sql/sql-database.port';

import { SQL_DATABASE } from './sql/sql-database.token';

/**
 * Application transaction boundary backed by a real database transaction. Every repository call made
 * while the operation runs joins it automatically, so a use case that writes through several
 * repositories either commits all of them or none. Read-only operations skip the transaction.
 */
@Injectable()
export class SqlTransactionManager implements TransactionManager {
	constructor(
		@Inject(SQL_DATABASE) private readonly database: SqlDatabase,
		private readonly env: EnvService,
	) {}

	withTransaction<TResult>(
		operation: (context: TransactionContext) => Promise<TResult>,
		options: TransactionOptions = {},
	): Promise<TResult> {
		const context: TransactionContext = {
			id: randomUUID(),
			provider: this.env.databaseProvider,
		};

		if (options.readOnly === true) return operation(context);
		return this.database.transaction(() => operation(context));
	}
}
