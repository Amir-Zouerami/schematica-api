import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

/** Query DTO for addressing one root-level OpenAPI server by URL. */
export class ApiServerQueryDto {
	@ApiProperty({ example: 'https://api.example.com/v1' })
	@IsString()
	@MinLength(1)
	readonly url!: string;
}
