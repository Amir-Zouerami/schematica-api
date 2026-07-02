import { ApiProperty } from '@nestjs/swagger';

import type { OpenApiImportChangeType } from '@/modules/imports/domain/types/openapi-import-change-type.type';

const importChangeTypes = ['added', 'changed', 'removed', 'unchanged'] as const;

/** One changed reusable component schema in an import diff. */
export class OpenApiImportChangedSchemaDto {
	@ApiProperty({ example: 'User' })
	readonly name!: string;

	@ApiProperty({ enum: importChangeTypes })
	readonly changeType!: OpenApiImportChangeType;
}
