import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

/** Query string used for reusable component detail lookup. */
export class ApiDocsComponentNameQueryDto {
	@ApiProperty({ example: 'BearerAuth' })
	@IsString()
	@MinLength(1)
	name!: string;
}
