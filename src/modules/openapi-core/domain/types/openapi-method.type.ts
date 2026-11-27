/**
 * Every key of a path item that holds an operation. `query` was added by OpenAPI 3.2 for the safe,
 * body-carrying HTTP method. This list is the single source for validation, editing and exports.
 */
export const openApiMethods = [
	'get',
	'put',
	'post',
	'delete',
	'options',
	'head',
	'patch',
	'trace',
	'query',
] as const;

export type OpenApiMethod = (typeof openApiMethods)[number];

const openApiMethodSet: ReadonlySet<string> = new Set(openApiMethods);

export function isOpenApiMethod(value: string): value is OpenApiMethod {
	return openApiMethodSet.has(value);
}
