/**
 * Opaque transaction context passed between repository implementations. Application use-cases may
 * receive it from the transaction manager, but must never inspect adapter-specific internals.
 */
export interface TransactionContext {
	readonly id: string;
	readonly provider: 'local-json' | 'sqlite' | 'postgresql';
}
