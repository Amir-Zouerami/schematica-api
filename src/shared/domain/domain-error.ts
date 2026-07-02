import type { DomainErrorCode } from './types/domain-error.type';

/**
 * Error raised by pure domain logic when an invariant is violated. It deliberately contains no HTTP
 * status or database detail because domain code must remain transport-agnostic.
 */
export class DomainError extends Error {
	constructor(
		public readonly code: DomainErrorCode,
		message: string,
		public readonly details?: Record<string, unknown>,
	) {
		super(message);
		this.name = 'DomainError';
	}
}
