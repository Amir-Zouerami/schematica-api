import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, Matches } from 'class-validator';

function parseQueryBoolean(value: unknown): unknown {
	if (value === 'true') return true;
	if (value === 'false') return false;
	return value;
}

/** Query DTO for deleting an OpenAPI security scheme by name. */
export class DeleteSecuritySchemeQueryDto {
	@ApiProperty({ example: 'BearerAuth', pattern: '^[a-zA-Z0-9._-]+$' })
	@IsString()
	@Matches(/^[a-zA-Z0-9._-]+$/u)
	readonly name!: string;

	@ApiPropertyOptional({ example: false, default: false })
	@IsOptional()
	@Transform(({ value }: { value: unknown }) => parseQueryBoolean(value))
	@IsBoolean()
	readonly deleteReferences?: boolean;
}
