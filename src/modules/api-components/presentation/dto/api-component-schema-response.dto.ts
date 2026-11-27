import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { ApiComponentSchemaPropertyResponseDto } from './api-component-schema-property-response.dto';

/** Component schema DTO returned by schema editor endpoints. */
export class ApiComponentSchemaResponseDto {
	@ApiProperty({ example: 'User' })
	readonly name!: string;

	@ApiPropertyOptional({ example: 'object', nullable: true })
	readonly type!: string | null;

	@ApiPropertyOptional({ example: 'User', nullable: true })
	readonly title!: string | null;

	@ApiPropertyOptional({ example: 'User account payload.', nullable: true })
	readonly description!: string | null;

	@ApiProperty({ type: [String] })
	readonly propertyNames!: string[];

	@ApiProperty({ type: [String] })
	readonly requiredPropertyNames!: string[];

	@ApiProperty({ type: [ApiComponentSchemaPropertyResponseDto] })
	readonly properties!: ApiComponentSchemaPropertyResponseDto[];

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawSchema!: OpenApiJsonObject;
}
