import type { OpenApiJsonValue } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Mock response resolved from an active OpenAPI operation. */
export interface MockResponseState {
	readonly matched: boolean;
	readonly pathTemplate: string | null;
	readonly method: string;
	readonly statusCode: number;
	readonly mediaType: string;
	readonly headers: Readonly<Record<string, string>>;
	readonly body: OpenApiJsonValue | string | null;
	readonly exampleName: string | null;
	readonly generatedFromSchema: boolean;
}
