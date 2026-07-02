import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Response example DTO. Values are intentionally untyped JSON because examples may represent any
 * response body and should not be coerced by the transport layer.
 */
export class ApiResponseExampleDto {
	@ApiProperty({ example: 'validation-error' })
	readonly name!: string;

	@ApiPropertyOptional({ example: 'Validation failed' })
	readonly summary?: string;

	@ApiPropertyOptional({ example: 'Returned when request input is invalid.' })
	readonly description?: string;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	readonly value?: unknown;

	@ApiPropertyOptional({ example: 'https://example.com/error-example.json' })
	readonly externalValue?: string;
}
