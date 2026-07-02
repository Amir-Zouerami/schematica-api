import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

/** Query DTO for OpenAPI security scheme names. */
export class SecuritySchemeNameQueryDto {
	@ApiProperty({ example: 'BearerAuth', pattern: '^[a-zA-Z0-9._-]+$' })
	@IsString()
	@Matches(/^[a-zA-Z0-9._-]+$/u)
	readonly name!: string;
}
