import { ApiProperty } from '@nestjs/swagger';

import type { OpenApiImportChangeType } from '@/modules/imports/domain/types/openapi-import-change-type.type';

const importChangeTypes = ['added', 'changed', 'removed', 'unchanged'] as const;

/** One changed operation in an import diff. */
export class OpenApiImportChangedOperationDto {
	@ApiProperty({ example: '/users/{id}' })
	readonly path!: string;

	@ApiProperty({ example: 'get' })
	readonly method!: string;

	@ApiProperty({ enum: importChangeTypes })
	readonly changeType!: OpenApiImportChangeType;
}
