import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import type { CollaborationResourceKind } from '@/modules/collaboration/domain/types/collaboration-resource-kind.type';

const resourceKinds = [
	'api_document',
	'api_operation',
	'api_response',
	'api_component_schema',
	'api_metadata',
	'api_environment',
	'project',
] as const;

/** HTTP DTO for identifying a collaborative resource. */
export class CollaborationResourceDto {
	@ApiProperty({ enum: resourceKinds })
	@IsIn(resourceKinds)
	readonly kind!: CollaborationResourceKind;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(200)
	readonly label?: string | null;

	@ApiPropertyOptional({ nullable: true, example: '/users/{id}' })
	@IsOptional()
	@IsString()
	@MaxLength(500)
	readonly path?: string | null;

	@ApiPropertyOptional({ nullable: true, example: 'GET' })
	@IsOptional()
	@IsString()
	@MaxLength(20)
	readonly method?: string | null;

	@ApiPropertyOptional({ nullable: true, example: '200' })
	@IsOptional()
	@IsString()
	@MaxLength(20)
	readonly statusCode?: string | null;

	@ApiPropertyOptional({ nullable: true, example: 'application/json' })
	@IsOptional()
	@IsString()
	@MaxLength(200)
	readonly mediaType?: string | null;

	@ApiPropertyOptional({ nullable: true, example: 'User' })
	@IsOptional()
	@IsString()
	@MaxLength(200)
	readonly name?: string | null;
}
