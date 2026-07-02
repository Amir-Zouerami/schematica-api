/**
 * HTTP methods that OpenAPI treats as operations under a path item. The values are lowercase because
 * OpenAPI path-item keys are lowercase even when HTTP clients display uppercase methods.
 */
export type ApiOperationMethod =
	| 'get'
	| 'put'
	| 'post'
	| 'delete'
	| 'options'
	| 'head'
	| 'patch'
	| 'trace';

export const apiOperationMethods = [
	'get',
	'put',
	'post',
	'delete',
	'options',
	'head',
	'patch',
	'trace',
] as const satisfies readonly ApiOperationMethod[];

const apiOperationMethodSet = new Set<string>(apiOperationMethods);

/**
 * Parses method values from HTTP routes and DTOs into OpenAPI path-item keys. Unsupported methods are
 * rejected before they can create arbitrary keys inside a customer document.
 */
export function parseApiOperationMethod(value: string): ApiOperationMethod | null {
	const normalized = value.trim().toLowerCase();
	return apiOperationMethodSet.has(normalized) ? (normalized as ApiOperationMethod) : null;
}
