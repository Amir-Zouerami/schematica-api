import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, MinLength } from 'class-validator';

import type { ImportComponentSectionName } from '@/modules/imports/domain/types/import-component-section-name.type';

export const importComponentSectionNames = [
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

/** One reusable OpenAPI component selected from an import diff. */
export class ImportApplyComponentSelectionDto {
	@ApiProperty({ enum: importComponentSectionNames, example: 'securitySchemes' })
	@IsIn(importComponentSectionNames)
	readonly kind!: ImportComponentSectionName;

	@ApiProperty({ example: 'BearerAuth' })
	@IsString()
	@MinLength(1)
	readonly name!: string;
}
