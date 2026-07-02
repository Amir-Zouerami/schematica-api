import type {
	ApplicationErrorCode,
	ApplicationErrorSeverity,
} from './types/application-error.type';

interface ApplicationErrorOptions {
	readonly severity?: ApplicationErrorSeverity;
	readonly details?: Record<string, unknown>;
	readonly cause?: unknown;
}

/**
 * Transport-neutral error emitted by application use-cases. Controllers and filters translate it to
 * HTTP without forcing use-cases to know about Nest, Express, or status codes.
 */
export class ApplicationError extends Error {
	public readonly severity: ApplicationErrorSeverity;
	public readonly details: Record<string, unknown> | undefined;
	public override readonly cause: unknown;

	constructor(
		public readonly code: ApplicationErrorCode,
		message: string,
		options: ApplicationErrorOptions = {},
	) {
		super(message, options.cause === undefined ? undefined : { cause: options.cause });
		this.name = 'ApplicationError';
		this.severity = options.severity ?? 'warn';
		this.details = options.details;
		this.cause = options.cause;
	}
}
