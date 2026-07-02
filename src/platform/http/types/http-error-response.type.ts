/**
 * Stable error response shape for HTTP clients. It keeps machine-readable error codes separate from
 * human-facing messages and always includes request context for support/debugging.
 */
export interface HttpErrorResponseBody {
	readonly statusCode: number;
	readonly errorCode: string;
	readonly message: string;
	readonly requestId: string;
	readonly timestamp: string;
	readonly details?: unknown;
}
