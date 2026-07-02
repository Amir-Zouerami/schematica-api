import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Reusable component example response DTO. */
export class ApiComponentExampleResponseDto {
	@ApiProperty({ example: 'UserCreated' })
	readonly name!: string;

	@ApiPropertyOptional({ example: 'Created user example' })
	readonly summary?: string | null;

	@ApiPropertyOptional({ example: 'A reusable example payload.' })
	readonly description?: string | null;

	@ApiPropertyOptional({ description: 'JSON example value.' })
	readonly value?: OpenApiJsonValue;

	@ApiPropertyOptional({ example: 'https://example.com/user-created.json' })
	readonly externalValue?: string | null;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawExample!: OpenApiJsonObject;
}
