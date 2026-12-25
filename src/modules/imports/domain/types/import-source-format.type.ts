export const importSourceFormats = [
	'openapi-json',
	'openapi-yaml',
	'curl',
	'postman-collection',
	'insomnia-collection',
	'tapa-archive',
] as const;

/**
 * Public import formats supported by the plugin layer. Each format must be implemented as an
 * importer adapter that produces the same normalized OpenAPI preview contract before persistence.
 */
export type ImportSourceFormat = (typeof importSourceFormats)[number];
