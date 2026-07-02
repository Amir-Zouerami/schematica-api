import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { CollaborationResourceKind } from '@/modules/collaboration/domain/types/collaboration-resource-kind.type';

/** Resource identity returned in collaboration snapshots. */
export class CollaborationResourceResponseDto {
	@ApiProperty({
		enum: [
			'api_document',
			'api_operation',
			'api_response',
			'api_component_schema',
			'api_metadata',
			'api_environment',
			'project',
		],
	})
	readonly kind!: CollaborationResourceKind;

	@ApiProperty()
	readonly key!: string;

	@ApiPropertyOptional({ nullable: true })
	readonly label!: string | null;

	@ApiPropertyOptional({ nullable: true })
	readonly path!: string | null;

	@ApiPropertyOptional({ nullable: true })
	readonly method!: string | null;

	@ApiPropertyOptional({ nullable: true })
	readonly statusCode!: string | null;

	@ApiPropertyOptional({ nullable: true })
	readonly mediaType!: string | null;

	@ApiPropertyOptional({ nullable: true })
	readonly name!: string | null;
}
