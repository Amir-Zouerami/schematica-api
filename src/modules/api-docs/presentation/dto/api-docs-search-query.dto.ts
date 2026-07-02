import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';

/** Query string accepted by the docs viewer search endpoint. */
export class ApiDocsSearchQueryDto {
	@ApiProperty({ example: 'کاربر' })
	@IsString()
	@MinLength(1)
	query!: string;

	@ApiPropertyOptional({ example: 20, minimum: 1, maximum: 50 })
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(50)
	limit?: number;
}
