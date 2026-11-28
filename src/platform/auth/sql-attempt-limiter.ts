import { Inject, Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';

import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type {
	AttemptBudget,
	AttemptLimiter,
} from '@/shared/application/types/attempt-limiter.interface';
import type { Clock } from '@/shared/application/types/clock.interface';

import { RowReader } from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { upsertRow } from '@/platform/database/sql/upsert';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';

/**
 * Fixed windows counted in the database, so limits hold across restarts and across every server of
 * an installation. Keys are hashed: they are made of addresses and email addresses.
 */
@Injectable()
export class SqlAttemptLimiter implements AttemptLimiter {
	constructor(
		@Inject(SQL_DATABASE) private readonly database: SqlDatabase,
		@Inject(CLOCK) private readonly clock: Clock,
	) {}

	take(budgets: readonly AttemptBudget[]): Promise<void> {
		return this.database.transaction(async () => {
			const now = this.clock.now();
			await this.database.run('DELETE FROM auth_attempts WHERE expires_at <= ?', [
				now.toISOString(),
			]);
			for (const budget of budgets) {
				const key = hashKey(budget.key);
				const [row] = await this.database.all(
					'SELECT attempts, expires_at FROM auth_attempts WHERE bucket = ?',
					[key],
				);
				const reader = row === undefined ? null : new RowReader(row);
				const attempts = reader?.integer('attempts') ?? 0;
				const expiresAt =
					reader?.date('expires_at') ??
					new Date(now.getTime() + budget.windowSeconds * 1000);
				// Thrown inside the transaction, so a refused attempt counts against nothing.
				if (attempts >= budget.limit) throw refusal(expiresAt, now);
				await upsertRow(
					this.database,
					{ table: 'auth_attempts', key: ['bucket'] },
					{ bucket: key, attempts: attempts + 1, expires_at: expiresAt.toISOString() },
				);
			}
		});
	}

	giveBack(budgets: readonly AttemptBudget[]): Promise<void> {
		return this.database.transaction(async () => {
			for (const budget of budgets) {
				await this.database.run(
					'UPDATE auth_attempts SET attempts = attempts - 1 WHERE bucket = ? AND attempts > 0',
					[hashKey(budget.key)],
				);
			}
		});
	}
}

function hashKey(key: string): string {
	return createHash('sha256').update(key).digest('hex');
}

function refusal(expiresAt: Date, now: Date): ApplicationError {
	const retryAfterSeconds = Math.max(1, Math.ceil((expiresAt.getTime() - now.getTime()) / 1000));
	const minutes = Math.ceil(retryAfterSeconds / 60);
	return new ApplicationError(
		'TOO_MANY_REQUESTS',
		`Too many attempts. Try again in ${String(minutes)} minute${minutes === 1 ? '' : 's'}.`,
		{ details: { retryAfterSeconds } },
	);
}
