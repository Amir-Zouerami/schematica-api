import { ApiProperty } from '@nestjs/swagger';

import type { OpenApiImportChangeType } from '@/modules/imports/domain/types/openapi-import-change-type.type';

const importChangeTypes = ['added', 'changed', 'removed', 'unchanged'] as const;

/** One changed path in an import diff. */
export class OpenApiImportChangedPathDto {
	@ApiProperty({ example: '/کاربران/{id}' })
	readonly path!: string;

	@ApiProperty({ enum: importChangeTypes })
	readonly changeType!: OpenApiImportChangeType;
}
