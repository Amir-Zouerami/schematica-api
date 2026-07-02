import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Property DTO returned inside component schema responses. */
export class ApiComponentSchemaPropertyResponseDto {
	@ApiProperty({ example: 'email' })
	readonly name!: string;

	@ApiPropertyOptional({ example: 'string', nullable: true })
	readonly type!: string | null;

	@ApiPropertyOptional({ example: 'User email address.', nullable: true })
	readonly description!: string | null;

	@ApiProperty({ example: true })
	readonly required!: boolean;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawSchema!: OpenApiJsonObject;
}
