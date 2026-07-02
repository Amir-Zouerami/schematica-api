import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

/** Query DTO for component schema name. Kept as a query value to avoid route-encoding edge cases. */
export class ApiComponentSchemaNameQueryDto {
	@ApiProperty({ example: 'User', pattern: '^[a-zA-Z0-9._-]+$' })
	@IsString()
	@Matches(/^[a-zA-Z0-9._-]+$/u)
	readonly name!: string;
}
