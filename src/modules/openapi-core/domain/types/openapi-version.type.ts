/**
 * Schematica reads OpenAPI 3.x. Swagger 2.0 can be added later as an importer plugin that upgrades
 * the document into this internal version family.
 */
export const supportedOpenApiVersions = ['3.0', '3.1', '3.2'] as const;

export type SupportedOpenApiVersion = (typeof supportedOpenApiVersions)[number];
