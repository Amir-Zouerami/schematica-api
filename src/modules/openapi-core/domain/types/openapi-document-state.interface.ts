import type { OpenApiJsonObject } from './openapi-json.type';
import type { SupportedOpenApiVersion } from './openapi-version.type';

/**
 * Domain state extracted from a parsed OpenAPI document. The original normalized JSON is preserved
 * so editor features can evolve without losing vendor extensions or fields the UI does not edit yet.
 */
export interface OpenApiDocumentState {
	readonly title: string;
	readonly version: string;
	readonly openapiVersion: SupportedOpenApiVersion;
	readonly pathCount: number;
	readonly operationCount: number;
	readonly schemaCount: number;
	readonly document: OpenApiJsonObject;
}
