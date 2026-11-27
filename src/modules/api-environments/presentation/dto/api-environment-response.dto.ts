import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { ApiEnvironmentVariableResponseDto } from './api-environment-variable-response.dto';

/** API environment response. */
export class ApiEnvironmentResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly id!: string;

	@ApiProperty({ format: 'uuid' })
	readonly projectId!: string;

	@ApiProperty()
	readonly name!: string;

	@ApiPropertyOptional({ nullable: true })
	readonly description!: string | null;

	@ApiProperty({ type: [ApiEnvironmentVariableResponseDto] })
	readonly variables!: readonly ApiEnvironmentVariableResponseDto[];

	@ApiProperty({ format: 'date-time' })
	readonly createdAt!: string;

	@ApiProperty({ format: 'date-time' })
	readonly updatedAt!: string;

	@ApiProperty({ description: 'Sent back as If-Match when updating.' })
	readonly etag!: string;
}
