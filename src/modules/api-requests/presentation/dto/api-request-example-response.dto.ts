import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Named requestBody example response DTO. */
export class ApiRequestExampleResponseDto {
	@ApiProperty({ example: '/users' })
	readonly path!: string;

	@ApiProperty({ example: 'post' })
	readonly method!: string;

	@ApiProperty({ example: 'application/json' })
	readonly mediaType!: string;

	@ApiProperty({ example: 'create-user' })
	readonly name!: string;

	@ApiPropertyOptional({ example: 'Create user request' })
	readonly summary?: string | null;

	@ApiPropertyOptional({ example: 'A realistic request payload.' })
	readonly description?: string | null;

	@ApiPropertyOptional({ description: 'JSON example value.' })
	readonly value?: OpenApiJsonValue;

	@ApiPropertyOptional({ example: 'https://example.com/create-user.json' })
	readonly externalValue?: string | null;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawExample!: OpenApiJsonObject;
}
