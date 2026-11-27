import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, MinLength } from 'class-validator';

import { openApiMethods } from '@/modules/openapi-core/domain/types/openapi-method.type';

const openApiOperationMethods = openApiMethods;

/** One operation selected from an import diff. */
export class ImportApplyOperationSelectionDto {
	@ApiProperty({ example: '/users/{id}' })
	@IsString()
	@MinLength(1)
	readonly path!: string;

	@ApiProperty({ enum: openApiOperationMethods, example: 'get' })
	@IsIn(openApiOperationMethods)
	readonly method!: string;
}
