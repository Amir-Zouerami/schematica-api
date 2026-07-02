import { ApiProperty } from '@nestjs/swagger';

import type { OpenApiImportChangeType } from '@/modules/imports/domain/types/openapi-import-change-type.type';

/** Diff entry for any reusable OpenAPI component section, not only schemas. */
export class OpenApiImportChangedComponentDto {
	@ApiProperty({ example: 'securitySchemes' })
	readonly kind!: string;

	@ApiProperty({ example: 'BearerAuth' })
	readonly name!: string;

	@ApiProperty({ enum: ['added', 'changed', 'removed', 'unchanged'] })
	readonly changeType!: OpenApiImportChangeType;
}
