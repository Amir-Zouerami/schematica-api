import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Input for replacing the document-level OpenAPI info object. */
export interface ApiInfoWriteInput {
	readonly title: string;
	readonly version: string;
	readonly description?: string | null;
	readonly termsOfService?: string | null;
	readonly contact?: OpenApiJsonObject | null;
	readonly license?: OpenApiJsonObject | null;
	readonly rawInfo?: OpenApiJsonObject;
}

/** Input for one server in a full document server-list replacement. */
export interface ApiServerWriteInput {
	readonly url: string;
	readonly description?: string | null;
	readonly variables?: OpenApiJsonObject | null;
	readonly rawServer?: OpenApiJsonObject;
}

/** Input for one tag in a full document tag-list replacement. */
export interface ApiTagWriteInput {
	readonly name: string;
	readonly description?: string | null;
	readonly externalDocs?: OpenApiJsonObject | null;
	readonly rawTag?: OpenApiJsonObject;
}

/** Input for one named reusable OpenAPI security scheme. */
export interface ApiSecuritySchemeWriteInput {
	readonly name: string;
	readonly type?: string | null;
	readonly description?: string | null;
	readonly rawScheme: OpenApiJsonObject;
}

/** Input for one root-level OpenAPI Security Requirement Object. */
export interface ApiSecurityRequirementWriteInput {
	readonly index?: number | null;
	readonly rawRequirement: OpenApiJsonObject;
}
