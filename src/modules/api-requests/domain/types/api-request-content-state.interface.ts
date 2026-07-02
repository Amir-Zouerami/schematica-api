import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Media-type content summary for an OpenAPI requestBody object. */
export interface ApiRequestContentState {
	readonly mediaType: string;
	readonly schema: OpenApiJsonObject | null;
	readonly inlineExampleSet: boolean;
	readonly inlineExample?: OpenApiJsonValue;
	readonly namedExampleCount: number;
	readonly encodingNames: readonly string[];
	readonly rawMediaType: OpenApiJsonObject;
}
