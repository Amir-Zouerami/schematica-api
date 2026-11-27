import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiComponentObjectKind } from './api-component-object-kind.type';

/** Shape-preserving write input for one reusable OpenAPI component object. */
export interface ApiComponentObjectWriteInput {
	readonly kind: ApiComponentObjectKind;
	readonly name: string;
	readonly rawComponent: OpenApiJsonObject;
}
