import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiSecurityRequirementState } from './api-security-requirement-state.interface';

/** Editor-facing snapshot of document-level OpenAPI metadata. */
export interface ApiMetadataState {
	readonly info: ApiInfoMetadataState;
	readonly servers: readonly ApiServerState[];
	readonly tags: readonly ApiTagState[];
	readonly securitySchemes: readonly ApiSecuritySchemeState[];
	readonly globalSecurity: readonly OpenApiJsonObject[];
	readonly globalSecurityRequirements: readonly ApiSecurityRequirementState[];
}

/** OpenAPI info object metadata with raw preservation for future fields/vendor extensions. */
export interface ApiInfoMetadataState {
	readonly title: string;
	readonly version: string;
	readonly description: string | null;
	readonly termsOfService: string | null;
	readonly contact: OpenApiJsonObject | null;
	readonly license: OpenApiJsonObject | null;
	readonly rawInfo: OpenApiJsonObject;
}

/** OpenAPI server object metadata. */
export interface ApiServerState {
	readonly url: string;
	readonly description: string | null;
	readonly variables: OpenApiJsonObject | null;
	readonly rawServer: OpenApiJsonObject;
}

/** OpenAPI tag metadata. */
export interface ApiTagState {
	readonly name: string;
	readonly description: string | null;
	readonly externalDocs: OpenApiJsonObject | null;
	readonly rawTag: OpenApiJsonObject;
}

/** OpenAPI security scheme metadata. */
export interface ApiSecuritySchemeState {
	readonly name: string;
	readonly type: string | null;
	readonly description: string | null;
	readonly rawScheme: OpenApiJsonObject;
}
