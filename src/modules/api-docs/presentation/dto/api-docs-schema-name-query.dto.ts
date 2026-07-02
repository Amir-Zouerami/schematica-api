import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

/** Query string used for reusable schema detail lookup. */
export class ApiDocsSchemaNameQueryDto {
	@ApiProperty({ example: 'User' })
	@IsString()
	@Matches(/^[A-Za-z0-9._-]+$/u)
	name!: string;
}
