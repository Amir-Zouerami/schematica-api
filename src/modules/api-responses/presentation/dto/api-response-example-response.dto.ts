import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Named response example response DTO. */
export class ApiResponseExampleResponseDto {
	@ApiProperty({ example: '/users/{userId}' })
	readonly path!: string;

	@ApiProperty({ example: 'get' })
	readonly method!: string;

	@ApiProperty({ example: '404' })
	readonly statusCode!: string;

	@ApiProperty({ example: 'application/json' })
	readonly mediaType!: string;

	@ApiProperty({ example: 'not-found' })
	readonly name!: string;

	@ApiPropertyOptional({ example: 'User not found' })
	readonly summary?: string | null;

	@ApiPropertyOptional({ example: 'Returned when userId does not exist.' })
	readonly description?: string | null;

	@ApiPropertyOptional({ description: 'JSON example value.' })
	readonly value?: OpenApiJsonValue;

	@ApiPropertyOptional({ example: 'https://example.com/not-found.json' })
	readonly externalValue?: string | null;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawExample!: OpenApiJsonObject;
}
