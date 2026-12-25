import type { ImportedEnvironment } from '@/modules/imports/domain/types/imported-environment.interface';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/**
 * Format-neutral HTTP operation extracted from a collection file. Importers normalize Postman,
 * Insomnia, and future collection formats to this shape before generating OpenAPI.
 */
export interface ImportedHttpOperation {
	readonly name: string;
	/** What the format says about the operation, in Markdown. */
	readonly description?: string;
	readonly method: string;
	readonly path: string;
	readonly pathParameters: readonly ImportedParameter[];
	readonly queryParameters: readonly ImportedParameter[];
	readonly headerParameters: readonly ImportedParameter[];
	readonly cookieParameters: readonly ImportedParameter[];
	readonly requestBody: ImportedRequestBody | null;
	readonly responseExamples: readonly ImportedResponseExample[];
	readonly securitySchemes: readonly ImportedSecurityScheme[];
	readonly securityRequirements: readonly OpenApiJsonObject[];
	/** Where the format grouped the request, such as the folders it was in. */
	readonly tags?: readonly string[];
}

export interface ImportedParameter {
	readonly name: string;
	readonly example: string;
	readonly rawExample?: string;
	readonly valueOmitted?: boolean;
	readonly description?: string;
}

export interface ImportedRequestBody {
	readonly mediaType: string;
	readonly raw: string;
	readonly example: OpenApiJsonValue;
	readonly schema?: OpenApiJsonObject;
	readonly encoding?: Record<string, OpenApiJsonObject>;
}

export interface ImportedResponseExample {
	readonly statusCode: string;
	readonly name: string;
	readonly mediaType: string;
	readonly body: OpenApiJsonValue;
}

export interface ImportedSecurityScheme {
	readonly name: string;
	readonly scheme: OpenApiJsonObject;
}

export interface CollectionImportWarning {
	readonly code: string;
	readonly message: string;
	readonly path: string;
}

export interface ParsedCollectionImport {
	readonly title: string;
	readonly operations: readonly ImportedHttpOperation[];
	readonly warnings: readonly CollectionImportWarning[];
	/** What the format says about the whole collection, in Markdown. */
	readonly description?: string;
	/** What the format says about a tag, by the tag's name. */
	readonly tagDescriptions?: Readonly<Record<string, string>>;
	/** Addresses the requests were sent to, when the format says. */
	readonly servers?: readonly string[];
	readonly environments?: readonly ImportedEnvironment[];
}
