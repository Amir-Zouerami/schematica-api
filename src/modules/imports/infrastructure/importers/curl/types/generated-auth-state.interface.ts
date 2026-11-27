import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { CurlParseWarning } from './curl-command-state.interface';

export interface GeneratedAuthState {
	readonly securitySchemes: OpenApiJsonObject;
	readonly operationSecurity: readonly OpenApiJsonObject[];
	readonly warnings: readonly CurlParseWarning[];
}
