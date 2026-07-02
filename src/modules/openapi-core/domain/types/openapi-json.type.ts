/**
 * JSON-compatible value accepted by OpenAPI documents. Keeping this explicit prevents parser and
 * normalizer code from silently accepting executable values, class instances, or transport objects.
 */
export type OpenApiJsonValue =
	| string
	| number
	| boolean
	| null
	| readonly OpenApiJsonValue[]
	| { readonly [key: string]: OpenApiJsonValue };

/**
 * Root JSON object for an OpenAPI document. The core keeps this permissive because OpenAPI allows
 * vendor extensions and version-specific shapes that should not be erased during round-trips.
 */
export type OpenApiJsonObject = { readonly [key: string]: OpenApiJsonValue };
