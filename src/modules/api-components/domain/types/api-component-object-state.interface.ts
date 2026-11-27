import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type {
	ApiComponentObjectKind,
	ApiComponentObjectSectionKey,
} from './api-component-object-kind.type';

/** Reusable non-schema OpenAPI component object state returned to editors. */
export interface ApiComponentObjectState {
	readonly kind: ApiComponentObjectKind;
	readonly sectionKey: ApiComponentObjectSectionKey;
	readonly name: string;
	readonly description: string | null;
	readonly required: boolean | null;
	readonly rawComponent: OpenApiJsonObject;
}
