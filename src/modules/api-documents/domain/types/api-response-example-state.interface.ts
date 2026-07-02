/**
 * Example metadata extracted from an OpenAPI response media type. The value is intentionally kept as
 * unknown so examples can represent any legal JSON payload without being coerced into strings.
 */
export interface ApiResponseExampleState {
	readonly name: string;
	readonly summary?: string;
	readonly description?: string;
	readonly value?: unknown;
	readonly externalValue?: string;
}
