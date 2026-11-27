import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';

/** Runs the operation directly, for tests whose repositories are in memory. */
export const passthroughTransactions: TransactionManager = {
	withTransaction: (operation) => operation({ id: 'test', provider: 'sqlite' }),
};
