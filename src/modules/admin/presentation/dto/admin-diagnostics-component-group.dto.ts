import { ApiProperty } from '@nestjs/swagger';

import type { OpenApiComponentSectionName } from '@/modules/openapi-core/domain/types/openapi-document-metrics.interface';

const componentKinds = [
	'schemas',
	'responses',
	'parameters',
	'examples',
	'requestBodies',
	'headers',
	'securitySchemes',
	'links',
	'callbacks',
	'pathItems',
] as const;

/** Aggregated count for one OpenAPI reusable component section. */
export class AdminDiagnosticsComponentGroupDto {
	@ApiProperty({ enum: componentKinds })
	readonly kind!: OpenApiComponentSectionName;

	@ApiProperty()
	readonly count!: number;
}
