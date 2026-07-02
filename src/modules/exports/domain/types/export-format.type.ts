export const exportFormats = [
	'openapi-json',
	'openapi-yaml',
	'postman-collection',
	'insomnia-collection',
] as const;

/**
 * Export formats supported by the backend plugin registry. These values are intentionally transport
 * friendly because the frontend will expose them directly in export option dialogs.
 */
export type ExportFormat = (typeof exportFormats)[number];
