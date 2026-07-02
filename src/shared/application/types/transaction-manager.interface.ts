import type { TransactionContext } from './transaction-context.interface';

export interface TransactionOptions {
	readonly label?: string;
	readonly readOnly?: boolean;
}

/**
 * Application-facing transaction boundary. Real database adapters will bind this to SQLite or
 * PostgreSQL transactions without exposing ORM clients to use-cases.
 */
export interface TransactionManager {
	withTransaction<TResult>(
		operation: (context: TransactionContext) => Promise<TResult>,
		options?: TransactionOptions,
	): Promise<TResult>;
}
