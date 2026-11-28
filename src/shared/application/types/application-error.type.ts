/**
 * Application error codes are transport-neutral, but they map cleanly to HTTP responses at the API
 * edge. They represent use-case failures rather than low-level implementation exceptions.
 */
export type ApplicationErrorCode =
	| 'VALIDATION_FAILED'
	| 'RESOURCE_NOT_FOUND'
	| 'RESOURCE_CONFLICT'
	| 'PRECONDITION_REQUIRED'
	| 'PRECONDITION_FAILED'
	| 'UNAUTHORIZED'
	| 'FORBIDDEN'
	| 'TOO_MANY_REQUESTS'
	| 'UNPROCESSABLE_OPERATION'
	| 'INTERNAL_APPLICATION_ERROR';

/**
 * Minimal severity used by logging and diagnostics. It lets use-cases distinguish expected business
 * failures from events that should be investigated operationally.
 */
export type ApplicationErrorSeverity = 'info' | 'warn' | 'error';
