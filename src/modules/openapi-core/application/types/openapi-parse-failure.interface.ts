/**
 * Parser failure is deliberately small and serializable because import previews should be able to
 * display syntax errors without leaking parser implementation details.
 */
export interface OpenApiParseFailure {
	readonly code: 'OPENAPI_PARSE_FAILED';
	readonly message: string;
	readonly line?: number;
	readonly column?: number;
}
